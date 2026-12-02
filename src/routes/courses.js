const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middlewares/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  const result = await pool.query(
    `SELECT c.*, u.nome AS professor
     FROM cursos c JOIN usuarios u ON u.id = c.professor_id
     WHERE c.publicado = TRUE ORDER BY c.criado_em DESC`
  );
  res.json({ cursos: result.rows });
});

router.get('/:id', async (req, res) => {
  const curso = await pool.query(
    `SELECT c.*, u.nome AS professor
     FROM cursos c JOIN usuarios u ON u.id = c.professor_id
     WHERE c.id = $1`,
    [req.params.id]
  );
  if (!curso.rows.length) return res.status(404).json({ error: 'Curso não encontrado.' });

  const modulos = await pool.query(
    `SELECT m.*, COALESCE(json_agg(
       json_build_object('id', a.id, 'titulo', a.titulo, 'descricao', a.descricao,
                         'duracao_segundos', a.duracao_segundos, 'ordem', a.ordem)
       ORDER BY a.ordem) FILTER (WHERE a.id IS NOT NULL), '[]') AS aulas
     FROM modulos m LEFT JOIN aulas a ON a.modulo_id = m.id
     WHERE m.curso_id = $1 GROUP BY m.id ORDER BY m.ordem`,
    [req.params.id]
  );
  res.json({ curso: { ...curso.rows[0], modulos: modulos.rows } });
});

router.post('/', authenticate, authorize('PROFESSOR', 'ADMIN'), async (req, res) => {
  const { titulo, descricao = '', preco = 0, publicado = false } = req.body;
  if (!titulo?.trim()) return res.status(400).json({ error: 'Título é obrigatório.' });
  const result = await pool.query(
    `INSERT INTO cursos (titulo, descricao, preco, professor_id, publicado)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [titulo.trim(), descricao, Number(preco), req.user.id, publicado]
  );
  res.status(201).json({ curso: result.rows[0] });
});

router.put('/:id', authenticate, authorize('PROFESSOR', 'ADMIN'), async (req, res) => {
  const atual = await pool.query('SELECT * FROM cursos WHERE id = $1', [req.params.id]);
  if (!atual.rows.length) return res.status(404).json({ error: 'Curso não encontrado.' });
  if (req.user.papel !== 'ADMIN' && atual.rows[0].professor_id !== req.user.id) {
    return res.status(403).json({ error: 'Você não pode editar este curso.' });
  }
  const { titulo, descricao, preco, publicado } = req.body;
  const result = await pool.query(
    `UPDATE cursos SET
       titulo = COALESCE($1, titulo),
       descricao = COALESCE($2, descricao),
       preco = COALESCE($3, preco),
       publicado = COALESCE($4, publicado)
     WHERE id = $5 RETURNING *`,
    [titulo?.trim(), descricao, preco === undefined ? null : Number(preco),
     publicado === undefined ? null : publicado, req.params.id]
  );
  res.json({ curso: result.rows[0] });
});

router.delete('/:id', authenticate, authorize('PROFESSOR', 'ADMIN'), async (req, res) => {
  const atual = await pool.query('SELECT * FROM cursos WHERE id = $1', [req.params.id]);
  if (!atual.rows.length) return res.status(404).json({ error: 'Curso não encontrado.' });
  if (req.user.papel !== 'ADMIN' && atual.rows[0].professor_id !== req.user.id) {
    return res.status(403).json({ error: 'Você não pode excluir este curso.' });
  }
  await pool.query('DELETE FROM cursos WHERE id = $1', [req.params.id]);
  res.status(204).send();
});

router.post('/:id/modulos', authenticate, authorize('PROFESSOR', 'ADMIN'), async (req, res) => {
  const { titulo, ordem } = req.body;
  if (!titulo?.trim() || !Number.isInteger(Number(ordem))) {
    return res.status(400).json({ error: 'Título e ordem são obrigatórios.' });
  }
  const result = await pool.query(
    'INSERT INTO modulos (curso_id, titulo, ordem) VALUES ($1, $2, $3) RETURNING *',
    [req.params.id, titulo.trim(), Number(ordem)]
  );
  res.status(201).json({ modulo: result.rows[0] });
});

router.post('/:id/modulos/:moduloId/aulas', authenticate, authorize('PROFESSOR', 'ADMIN'), async (req, res) => {
  const { titulo, descricao = '', duracao_segundos = 0, ordem } = req.body;
  if (!titulo?.trim() || !Number.isInteger(Number(ordem))) {
    return res.status(400).json({ error: 'Título e ordem são obrigatórios.' });
  }
  const modulo = await pool.query(
    'SELECT id FROM modulos WHERE id = $1 AND curso_id = $2',
    [req.params.moduloId, req.params.id]
  );
  if (!modulo.rows.length) return res.status(404).json({ error: 'Módulo não encontrado neste curso.' });
  const result = await pool.query(
    `INSERT INTO aulas (modulo_id, titulo, descricao, duracao_segundos, ordem)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [req.params.moduloId, titulo.trim(), descricao, Number(duracao_segundos), Number(ordem)]
  );
  res.status(201).json({ aula: result.rows[0] });
});

module.exports = router;
