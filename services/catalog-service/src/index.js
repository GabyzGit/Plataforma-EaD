const express = require('express');
const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ service: 'catalog-service', status: 'UP' });
});

app.get('/', (req, res) => {
  res.json({ message: 'catalog-service inicializado' });
});

app.listen(3002, () => {
  console.log('catalog-service rodando na porta 3002');
});
