const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  const nome = req.body.nome?.trim();
  const email = req.body.email?.trim().toLowerCase();
  const senha = req.body.senha;
  const papel = (req.body.papel || 'ALUNO').toUpperCase();

  if (!nome || !email || !senha) {
    return res.status(400).json({ error: 'Nome, email e senha são obrigatórios.' });
  }
  if (senha.length < 6) {
    return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
  }
  if (!['ALUNO', 'PROFESSOR'].includes(papel)) {
    return res.status(400).json({ error: 'Papel inválido.' });
  }

  try {
    const senhaHash = await bcrypt.hash(senha, 12);
    const result = await pool.query(
      `INSERT INTO usuarios (nome, email, senha_hash, papel)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nome, email, papel`,
      [nome, email, senhaHash, papel]
    );
    res.status(201).json({ usuario: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Este email já está cadastrado.' });
    }
    res.status(500).json({ error: 'Erro ao cadastrar usuário.' });
  }
});

router.post('/login', async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const senha = req.body.senha;
  if (!email || !senha) {
    return res.status(400).json({ error: 'Email e senha são obrigatórios.' });
  }

  const result = await pool.query(
    'SELECT id, nome, email, senha_hash, papel FROM usuarios WHERE email = $1',
    [email]
  );
  const usuario = result.rows[0];
  if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
    return res.status(401).json({ error: 'Email ou senha inválidos.' });
  }

  const token = jwt.sign(
    { sub: usuario.id, papel: usuario.papel },
    process.env.JWT_SECRET || 'chave-local-temporaria',
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
  const { senha_hash, ...dadosUsuario } = usuario;
  res.json({ token, usuario: dadosUsuario });
});

router.post('/logout', authenticate, (req, res) => {
  res.json({ message: 'Logout realizado. Remova o token no cliente.' });
});

router.get('/me', authenticate, (req, res) => {
  res.json({ usuario: req.user });
});

module.exports = router;
