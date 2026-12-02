const express = require('express');
const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ service: 'progress-service', status: 'UP' });
});

app.get('/', (req, res) => {
  res.json({ message: 'progress-service inicializado' });
});

app.listen(3004, () => {
  console.log('progress-service rodando na porta 3004');
});
