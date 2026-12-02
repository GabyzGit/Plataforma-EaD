const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middlewares/auth');

const router = express.Router();

router.post('/aulas/:aulaId/concluir', authenticate, authorize('ALUNO'), async (req, res) => {
  const tempoEstudo = Math.max(0, Number(req.body.tempo_estudo_segundos || 0));
  const matricula = await pool.query(
    `SELECT m.id FROM matriculas m
     JOIN modulos mo ON mo.curso_id = m.curso_id
     JOIN aulas a ON a.modulo_id = mo.id
     WHERE m.usuario_id = $1 AND a.id = $2`,
    [req.user.id, req.params.aulaId]
  );
  if (!matricula.rows.length) return res.status(403).json({ error: 'Aluno não matriculado neste curso.' });

  const resultado = await pool.query(
    `INSERT INTO progresso_aula (usuario_id, aula_id, tempo_estudo_segundos)
     VALUES ($1, $2, $3)
     ON CONFLICT (usuario_id, aula_id) DO UPDATE SET
       tempo_estudo_segundos = progresso_aula.tempo_estudo_segundos + EXCLUDED.tempo_estudo_segundos
     RETURNING *`,
    [req.user.id, req.params.aulaId, tempoEstudo]
  );
  res.status(201).json({ progresso: resultado.rows[0] });
});

router.get('/me/:cursoId', authenticate, authorize('ALUNO'), async (req, res) => {
  const matricula = await pool.query(
    'SELECT id, status FROM matriculas WHERE usuario_id = $1 AND curso_id = $2',
    [req.user.id, req.params.cursoId]
  );
  if (!matricula.rows.length) return res.status(404).json({ error: 'Matrícula não encontrada.' });

  const aulas = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM aulas a JOIN modulos m ON m.id = a.modulo_id
     WHERE m.curso_id = $1`,
    [req.params.cursoId]
  );
  const concluidas = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM progresso_aula pa
     JOIN aulas a ON a.id = pa.aula_id
     JOIN modulos m ON m.id = a.modulo_id
     WHERE pa.usuario_id = $1 AND m.curso_id = $2`,
    [req.user.id, req.params.cursoId]
  );
  const total = aulas.rows[0].total;
  const quantidadeConcluida = concluidas.rows[0].total;
  res.json({
    matricula: matricula.rows[0],
    aulas_totais: total,
    aulas_concluidas: quantidadeConcluida,
    percentual: total ? Number(((quantidadeConcluida / total) * 100).toFixed(2)) : 0
  });
});

router.post('/certificados/:matriculaId', authenticate, async (req, res) => {
  const matricula = await pool.query(
    `SELECT m.*, c.titulo
     FROM matriculas m JOIN cursos c ON c.id = m.curso_id
     WHERE m.id = $1`,
    [req.params.matriculaId]
  );
  if (!matricula.rows.length) return res.status(404).json({ error: 'Matrícula não encontrada.' });
  if (req.user.papel !== 'ADMIN' && matricula.rows[0].usuario_id !== req.user.id) {
    return res.status(403).json({ error: 'Permissão insuficiente.' });
  }

  const progresso = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM aulas a JOIN modulos m ON m.id = a.modulo_id WHERE m.curso_id = $1) AS total,
       (SELECT COUNT(*) FROM progresso_aula pa JOIN aulas a ON a.id = pa.aula_id
        JOIN modulos m ON m.id = a.modulo_id
        WHERE m.curso_id = $1 AND pa.usuario_id = $2) AS concluidas`,
    [matricula.rows[0].curso_id, matricula.rows[0].usuario_id]
  );
  if (Number(progresso.rows[0].concluidas) < Number(progresso.rows[0].total) || progresso.rows[0].total === 0) {
    return res.status(409).json({ error: 'O curso ainda não foi concluído.' });
  }

  const atividadesPendentes = await pool.query(
    `SELECT atv.id
     FROM atividades atv
     JOIN aulas a ON a.id = atv.aula_id
     JOIN modulos m ON m.id = a.modulo_id
     WHERE m.curso_id = $1
       AND NOT EXISTS (
         SELECT 1 FROM progresso_atividade pa
         WHERE pa.usuario_id = $2
           AND pa.atividade_id = atv.id
           AND pa.nota >= atv.nota_minima
       )
     LIMIT 1`,
    [matricula.rows[0].curso_id, matricula.rows[0].usuario_id]
  );
  if (atividadesPendentes.rows.length) {
    return res.status(409).json({ error: 'Existem atividades ainda não aprovadas.' });
  }

  await pool.query(
    "UPDATE matriculas SET status = 'CONCLUIDA' WHERE id = $1",
    [req.params.matriculaId]
  );

  const codigo = `EAD-${Date.now().toString(36).toUpperCase()}-${req.params.matriculaId.slice(0, 8).toUpperCase()}`;
  try {
    const resultado = await pool.query(
      `INSERT INTO certificacoes (matricula_id, codigo_validacao)
       VALUES ($1, $2) RETURNING *`,
      [req.params.matriculaId, codigo]
    );
    res.status(201).json({ certificado: resultado.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      const existente = await pool.query(
        'SELECT * FROM certificacoes WHERE matricula_id = $1',
        [req.params.matriculaId]
      );
      return res.status(409).json({ error: 'Certificado já emitido.', certificado: existente.rows[0] });
    }
    res.status(500).json({ error: 'Erro ao emitir certificado.' });
  }
});

router.get('/certificados/validar/:codigo', async (req, res) => {
  const resultado = await pool.query(
    `SELECT ce.id, ce.codigo_validacao, ce.emitido_em,
            m.status AS status_matricula, c.titulo AS curso,
            u.nome AS aluno
     FROM certificacoes ce
     JOIN matriculas m ON m.id = ce.matricula_id
     JOIN cursos c ON c.id = m.curso_id
     JOIN usuarios u ON u.id = m.usuario_id
     WHERE ce.codigo_validacao = $1`,
    [req.params.codigo]
  );
  if (!resultado.rows.length) {
    return res.status(404).json({ valido: false, error: 'Certificado não encontrado.' });
  }
  res.json({ valido: resultado.rows[0].status_matricula === 'CONCLUIDA', certificado: resultado.rows[0] });
});

module.exports = router;
