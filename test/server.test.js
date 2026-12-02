process.env.JWT_SECRET = process.env.JWT_SECRET || 'chave-de-teste-local';

const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/server');

test('a pagina inicial e servida', async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));

  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /Plataforma EaD/);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });

    test('cadastro incompleto retorna erro de validacao', async () => {
      const server = app.listen(0);
      await new Promise((resolve) => server.once('listening', resolve));

      try {
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({})
        });
        assert.equal(response.status, 400);
      } finally {
        await new Promise((resolve, reject) => {
          server.close((error) => error ? reject(error) : resolve());
        });
      }
    });
  }
});
