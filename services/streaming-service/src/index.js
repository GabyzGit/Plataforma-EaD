const express = require('express');
const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ service: 'streaming-service', status: 'UP' });
});

app.get('/', (req, res) => {
  res.json({ message: 'streaming-service inicializado' });
});

app.listen(3005, () => {
  console.log('streaming-service rodando na porta 3005');
});
