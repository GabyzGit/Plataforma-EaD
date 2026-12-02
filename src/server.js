require('dotenv').config();

const express = require('express');
const path = require('path');
const pool = require('./config/db');
const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const enrollmentRoutes = require('./routes/enrollments');
const activityRoutes = require('./routes/activities');
const progressRoutes = require('./routes/progress');
const userRoutes = require('./routes/users');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'UP', database: 'UP' });
  } catch (error) {
    res.status(503).json({ status: 'UP', database: 'DOWN' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/users', userRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

const port = Number(process.env.PORT || 3000);
if (require.main === module) {
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET não configurado. Copie .env.example para .env e defina uma chave.');
    process.exit(1);
  }
  app.listen(port, () => console.log(`Plataforma EaD rodando em http://localhost:${port}`));
}

module.exports = app;
