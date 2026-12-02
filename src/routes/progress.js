const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middlewares/auth');

const router = express.Router();

router.post('/aulas/:aulaId/concluir', authenticate, authorize('ALUNO'), async (req, res) => {
  const matricula = await pool.query(
    `SELECT m.id FROM matriculas m
     JOIN modulos mo ON mo.curso_id = m.curso_id
     JOIN aulas a ON a.modulo_id = mo.id
     WHERE m.usuario_id = $1 AND a.id = $2`,
    [req.user.id, req.params.aulaId]
  );
  if (!matricula.rows.length) return res.status(403).json({ error: 'Aluno não matriculado neste curso.' });

  const resultado = await pool.query(
    `INSERT INTO progresso_aula (usuario_id, aula_id)
     VALUES ($1, $2)
     ON CONFLICT (usuario_id, aula_id) DO UPDATE SET concluido_em = progresso_aula.concluido_em
     RETURNING *`,
    [req.user.id, req.params.aulaId]
  );
  res.status(201).json({ progresso: resultado.rows[0] });
});

router.get('/me/:cursoId', authenticate, authorize('ALUNO'), async (req, res) => {
  const matricula = await pool.query(
    'SELECT id, status FROM matriculas WHERE usuario_id = $1 AND curso_id = $2',
    [req.user.id, req.params.cursoId]
  );
  if (!matricula.rows.length) return res.status(404).json({ error: 'Matrícula não encontrada.' });

  const aulas = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM aulas a JOIN modulos m ON m.id = a.modulo_id
     WHERE m.curso_id = $1`,
    [req.params.cursoId]
  );
  const concluidas = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM progresso_aula pa
     JOIN aulas a ON a.id = pa.aula_id
     JOIN modulos m ON m.id = a.modulo_id
     WHERE pa.usuario_id = $1 AND m.curso_id = $2`,
    [req.user.id, req.params.cursoId]
  );
  const total = aulas.rows[0].total;
  const quantidadeConcluida = concluidas.rows[0].total;
  res.json({
    matricula: matricula.rows[0],
    aulas_totais: total,
    aulas_concluidas: quantidadeConcluida,
    percentual: total ? Number(((quantidadeConcluida / total) * 100).toFixed(2)) : 0
  });
});

router.post('/certificados/:matriculaId', authenticate, async (req, res) => {
  const matricula = await pool.query(
    `SELECT m.*, c.titulo
     FROM matriculas m JOIN cursos c ON c.id = m.curso_id
     WHERE m.id = $1`,
    [req.params.matriculaId]
  );
  if (!matricula.rows.length) return res.status(404).json({ error: 'Matrícula não encontrada.' });
  if (req.user.papel !== 'ADMIN' && matricula.rows[0].usuario_id !== req.user.id) {
    return res.status(403).json({ error: 'Permissão insuficiente.' });
  }

  const progresso = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM aulas a JOIN modulos m ON m.id = a.modulo_id WHERE m.curso_id = $1) AS total,
       (SELECT COUNT(*) FROM progresso_aula pa JOIN aulas a ON a.id = pa.aula_id
        JOIN modulos m ON m.id = a.modulo_id
        WHERE m.curso_id = $1 AND pa.usuario_id = $2) AS concluidas`,
    [matricula.rows[0].curso_id, matricula.rows[0].usuario_id]
  );
  if (Number(progresso.rows[0].concluidas) < Number(progresso.rows[0].total) || progresso.rows[0].total === 0) {
    return res.status(409).json({ error: 'O curso ainda não foi concluído.' });
  }

  const codigo = `EAD-${Date.now().toString(36).toUpperCase()}-${req.params.matriculaId.slice(0, 8).toUpperCase()}`;
  try {
    const resultado = await pool.query(
      `INSERT INTO certificacoes (matricula_id, codigo_validacao)
       VALUES ($1, $2) RETURNING *`,
      [req.params.matriculaId, codigo]
    );
    res.status(201).json({ certificado: resultado.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      const existente = await pool.query(
        'SELECT * FROM certificacoes WHERE matricula_id = $1',
        [req.params.matriculaId]
      );
      return res.status(409).json({ error: 'Certificado já emitido.', certificado: existente.rows[0] });
    }
    res.status(500).json({ error: 'Erro ao emitir certificado.' });
  }
});

module.exports = router;
