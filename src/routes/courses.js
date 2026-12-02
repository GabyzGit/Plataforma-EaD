const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middlewares/auth');

const router = express.Router();

async function cursoPertenceAoProfessor(req, res, cursoId) {
  const atual = await pool.query('SELECT * FROM cursos WHERE id = $1', [cursoId]);
  if (!atual.rows.length) {
    res.status(404).json({ error: 'Curso não encontrado.' });
    return null;
  }
  if (req.user.papel !== 'ADMIN' && atual.rows[0].professor_id !== req.user.id) {
    res.status(403).json({ error: 'Você não pode alterar este curso.' });
    return null;
  }
  return atual.rows[0];
}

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
  if (!curso.rows[0].publicado) return res.status(404).json({ error: 'Curso não publicado.' });

  const modulos = await pool.query(
    `SELECT m.*, COALESCE(json_agg(
       json_build_object('id', a.id, 'titulo', a.titulo, 'descricao', a.descricao,
                         'duracao_segundos', a.duracao_segundos, 'video_url', COALESCE(a.video_url, a.video_hls_url),
                         'material_url', COALESCE(a.material_url, a.material_pdf_url), 'ordem', a.ordem)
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
  const curso = await cursoPertenceAoProfessor(req, res, req.params.id);
  if (!curso) return;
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
  const curso = await cursoPertenceAoProfessor(req, res, req.params.id);
  if (!curso) return;
  const { titulo, descricao = '', duracao_segundos = 0, ordem, video_url = null, material_url = null } = req.body;
  if (!titulo?.trim() || !Number.isInteger(Number(ordem))) {
    return res.status(400).json({ error: 'Título e ordem são obrigatórios.' });
  }
  const modulo = await pool.query(
    'SELECT id FROM modulos WHERE id = $1 AND curso_id = $2',
    [req.params.moduloId, req.params.id]
  );
  if (!modulo.rows.length) return res.status(404).json({ error: 'Módulo não encontrado neste curso.' });
  const result = await pool.query(
    `INSERT INTO aulas (modulo_id, titulo, descricao, duracao_segundos, ordem, video_url, material_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [req.params.moduloId, titulo.trim(), descricao, Number(duracao_segundos), Number(ordem),
     video_url, material_url]
  );
  res.status(201).json({ aula: result.rows[0] });
});

router.put('/:id/modulos/:moduloId', authenticate, authorize('PROFESSOR', 'ADMIN'), async (req, res) => {
  if (!(await cursoPertenceAoProfessor(req, res, req.params.id))) return;
  const { titulo, ordem } = req.body;
  const modulo = await pool.query(
    `UPDATE modulos SET
       titulo = COALESCE($1, titulo),
       ordem = COALESCE($2, ordem)
     WHERE id = $3 AND curso_id = $4 RETURNING *`,
    [titulo?.trim(), ordem === undefined ? null : Number(ordem), req.params.moduloId, req.params.id]
  );
  if (!modulo.rows.length) return res.status(404).json({ error: 'Módulo não encontrado neste curso.' });
  res.json({ modulo: modulo.rows[0] });
});

router.delete('/:id/modulos/:moduloId', authenticate, authorize('PROFESSOR', 'ADMIN'), async (req, res) => {
  if (!(await cursoPertenceAoProfessor(req, res, req.params.id))) return;
  const removido = await pool.query(
    'DELETE FROM modulos WHERE id = $1 AND curso_id = $2 RETURNING id',
    [req.params.moduloId, req.params.id]
  );
  if (!removido.rows.length) return res.status(404).json({ error: 'Módulo não encontrado neste curso.' });
  res.status(204).send();
});

router.put('/:id/modulos/:moduloId/aulas/:aulaId', authenticate, authorize('PROFESSOR', 'ADMIN'), async (req, res) => {
  if (!(await cursoPertenceAoProfessor(req, res, req.params.id))) return;
  const { titulo, descricao, duracao_segundos, ordem, video_url, material_url } = req.body;
  const aula = await pool.query(
    `UPDATE aulas SET
       titulo = COALESCE($1, titulo),
       descricao = COALESCE($2, descricao),
       duracao_segundos = COALESCE($3, duracao_segundos),
       ordem = COALESCE($4, ordem),
       video_url = COALESCE($5, video_url),
       material_url = COALESCE($6, material_url)
     WHERE id = $7 AND modulo_id = $8
       AND EXISTS (SELECT 1 FROM modulos m WHERE m.id = $8 AND m.curso_id = $9)
     RETURNING *`,
    [titulo?.trim(), descricao, duracao_segundos === undefined ? null : Number(duracao_segundos),
     ordem === undefined ? null : Number(ordem), video_url, material_url,
     req.params.aulaId, req.params.moduloId, req.params.id]
  );
  if (!aula.rows.length) return res.status(404).json({ error: 'Aula não encontrada neste módulo.' });
  res.json({ aula: aula.rows[0] });
});

router.delete('/:id/modulos/:moduloId/aulas/:aulaId', authenticate, authorize('PROFESSOR', 'ADMIN'), async (req, res) => {
  if (!(await cursoPertenceAoProfessor(req, res, req.params.id))) return;
  const removida = await pool.query(
    `DELETE FROM aulas a
     WHERE a.id = $1 AND a.modulo_id = $2
       AND EXISTS (SELECT 1 FROM modulos m WHERE m.id = $2 AND m.curso_id = $3)
     RETURNING a.id`,
    [req.params.aulaId, req.params.moduloId, req.params.id]
  );
  if (!removida.rows.length) return res.status(404).json({ error: 'Aula não encontrada neste módulo.' });
  res.status(204).send();
});

module.exports = router;
