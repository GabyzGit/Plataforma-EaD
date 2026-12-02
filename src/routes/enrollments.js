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

module.exports = router;
