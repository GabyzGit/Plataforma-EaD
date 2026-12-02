const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function authenticate(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autenticação não informado.' });
  }

  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ error: 'Configuração JWT_SECRET ausente.' });
    }
    const payload = jwt.verify(
      authorization.slice(7),
      process.env.JWT_SECRET
    );
    const result = await pool.query(
      'SELECT id, nome, email, papel FROM usuarios WHERE id = $1',
      [payload.sub]
    );
    if (!result.rows.length) {
      return res.status(401).json({ error: 'Usuário não encontrado.' });
    }
    req.user = result.rows[0];
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido ou expirado.' });
  }
}

function authorize(...papelPermitido) {
  return (req, res, next) => {
    if (!papelPermitido.includes(req.user.papel)) {
      return res.status(403).json({ error: 'Permissão insuficiente.' });
    }
    next();
  };
}

module.exports = { authenticate, authorize };
