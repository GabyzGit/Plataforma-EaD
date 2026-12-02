const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middlewares/auth');

const router = express.Router();

router.post('/', authenticate, authorize('ALUNO'), async (req, res) => {
  const cursoId = req.body.curso_id;
  if (!cursoId) return res.status(400).json({ error: 'curso_id é obrigatório.' });
  try {
    const resultado = await pool.query(
      `INSERT INTO matriculas (usuario_id, curso_id, status)
       VALUES ($1, $2, 'ATIVA') RETURNING *`,
      [req.user.id, cursoId]
    );
    res.status(201).json({ matricula: resultado.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Você já está matriculado neste curso.' });
    }
    if (error.code === '23503') {
      return res.status(404).json({ error: 'Curso não encontrado.' });
    }
    res.status(500).json({ error: 'Erro ao realizar matrícula.' });
  }
});

router.get('/me', authenticate, authorize('ALUNO'), async (req, res) => {
  const resultado = await pool.query(
    `SELECT m.*, c.titulo, c.descricao
     FROM matriculas m JOIN cursos c ON c.id = m.curso_id
     WHERE m.usuario_id = $1 ORDER BY m.data_matricula DESC`,
    [req.user.id]
  );
  res.json({ matriculas: resultado.rows });
});

router.patch('/:id/status', authenticate, authorize('ALUNO', 'ADMIN'), async (req, res) => {
  const statusPermitidos = ['PENDENTE', 'ATIVA', 'CONCLUIDA', 'CANCELADA'];
  if (!statusPermitidos.includes(req.body.status)) {
    return res.status(400).json({ error: 'Status de matrícula inválido.' });
  }
  const atual = await pool.query(
    'SELECT * FROM matriculas WHERE id = $1',
    [req.params.id]
  );
  if (!atual.rows.length) return res.status(404).json({ error: 'Matrícula não encontrada.' });
  if (req.user.papel !== 'ADMIN' && atual.rows[0].usuario_id !== req.user.id) {
    return res.status(403).json({ error: 'Permissão insuficiente.' });
  }
  if (req.user.papel === 'ALUNO' && req.body.status !== 'CANCELADA') {
    return res.status(403).json({ error: 'Alunos somente podem cancelar suas matrículas.' });
  }
  const resultado = await pool.query(
    'UPDATE matriculas SET status = $1 WHERE id = $2 RETURNING *',
    [req.body.status, req.params.id]
  );
  res.json({ matricula: resultado.rows[0] });
});

module.exports = router;
