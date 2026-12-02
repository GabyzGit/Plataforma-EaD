require('dotenv').config();

const readline = require('node:readline/promises');
const { stdin: input, stdout: output } = require('node:process');
const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    const nome = (await rl.question('Nome do administrador: ')).trim();
    const email = (await rl.question('E-mail do administrador: ')).trim().toLowerCase();
    const senha = await rl.question('Senha (mínimo 6 caracteres): ');

    if (!nome || !email || senha.length < 6) {
      throw new Error('Nome, e-mail válido e senha com pelo menos 6 caracteres são obrigatórios.');
    }
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL não configurada no arquivo .env.');
    }

    const administradorExistente = await pool.query(
      "SELECT id FROM usuarios WHERE papel = 'ADMIN' LIMIT 1"
    );
    if (administradorExistente.rows.length) {
      throw new Error('Já existe um administrador cadastrado.');
    }

    const senhaHash = await bcrypt.hash(senha, 12);
    const resultado = await pool.query(
      `INSERT INTO usuarios (nome, email, senha_hash, papel)
       VALUES ($1, $2, $3, 'ADMIN')
       RETURNING id, nome, email, papel`,
      [nome, email, senhaHash]
    );
    console.log('Administrador criado:', resultado.rows[0].email);
  } finally {
    rl.close();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
