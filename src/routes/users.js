const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middlewares/auth');

const router = express.Router();

router.get('/', authenticate, authorize('ADMIN'), async (req, res) => {
  const resultado = await pool.query(
    `SELECT id, nome, email, papel, criado_em
     FROM usuarios ORDER BY criado_em DESC`
  );
  res.json({ usuarios: resultado.rows });
});

router.patch('/:id/papel', authenticate, authorize('ADMIN'), async (req, res) => {
  const papel = String(req.body.papel || '').toUpperCase();
  if (!['ALUNO', 'PROFESSOR', 'ADMIN'].includes(papel)) {
    return res.status(400).json({ error: 'Papel inválido.' });
  }
  const resultado = await pool.query(
    `UPDATE usuarios SET papel = $1
     WHERE id = $2
     RETURNING id, nome, email, papel, criado_em`,
    [papel, req.params.id]
  );
  if (!resultado.rows.length) return res.status(404).json({ error: 'Usuário não encontrado.' });
  res.json({ usuario: resultado.rows[0] });
});

module.exports = router;
