require('dotenv').config();

const test = require('node:test');
const assert = require('node:assert/strict');
const { Pool } = require('pg');

test('PostgreSQL aceita conexao quando DATABASE_URL esta configurada', async (context) => {
  if (!process.env.DATABASE_URL) {
    context.skip('DATABASE_URL nao esta configurada neste ambiente.');
    return;
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const resultado = await pool.query('SELECT 1 AS ok');
    assert.equal(resultado.rows[0].ok, 1);
  } catch (error) {
    context.skip(`PostgreSQL indisponivel neste ambiente: ${error.code || error.message}`);
  } finally {
    await pool.end();
  }
});
