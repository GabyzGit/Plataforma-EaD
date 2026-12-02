const express = require('express');
const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ service: 'payment-service', status: 'UP' });
});

app.get('/', (req, res) => {
  res.json({ message: 'payment-service inicializado' });
});

app.listen(3003, () => {
  console.log('payment-service rodando na porta 3003');
});
