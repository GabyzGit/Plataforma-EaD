const express = require('express');
const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ service: 'auth-service', status: 'UP' });
});

app.get('/', (req, res) => {
  res.json({ message: 'auth-service inicializado' });
});

app.listen(3001, () => {
  console.log('auth-service rodando na porta 3001');
});
