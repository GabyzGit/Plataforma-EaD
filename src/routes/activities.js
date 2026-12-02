const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middlewares/auth');

const router = express.Router();

router.post('/aulas/:aulaId', authenticate, authorize('PROFESSOR', 'ADMIN'), async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { titulo, nota_minima = 7, questoes = [] } = req.body;
    if (!titulo?.trim()) throw Object.assign(new Error('Título é obrigatório.'), { status: 400 });
    if (!Array.isArray(questoes) || !questoes.length) {
      throw Object.assign(new Error('Informe ao menos uma questão.'), { status: 400 });
    }

    const atividade = await client.query(
      'INSERT INTO atividades (aula_id, titulo, nota_minima) VALUES ($1, $2, $3) RETURNING *',
      [req.params.aulaId, titulo.trim(), Number(nota_minima)]
    );

    for (let i = 0; i < questoes.length; i += 1) {
      const questao = questoes[i];
      if (!questao.enunciado?.trim() || !Array.isArray(questao.alternativas) || questao.alternativas.length < 2) {
        throw Object.assign(new Error('Cada questão precisa de enunciado e pelo menos duas alternativas.'), { status: 400 });
      }
      const corretas = questao.alternativas.filter((alternativa) => alternativa.correta);
      if (corretas.length !== 1) {
        throw Object.assign(new Error('Cada questão deve ter exatamente uma alternativa correta.'), { status: 400 });
      }
      const questão = await client.query(
        'INSERT INTO questoes (atividade_id, enunciado, ordem) VALUES ($1, $2, $3) RETURNING id',
        [atividade.rows[0].id, questao.enunciado.trim(), i + 1]
      );
      for (const alternativa of questao.alternativas) {
        await client.query(
          'INSERT INTO alternativas (questao_id, texto, correta) VALUES ($1, $2, $3)',
          [questão.rows[0].id, alternativa.texto?.trim(), alternativa.correta === true]
        );
      }
    }
    await client.query('COMMIT');
    res.status(201).json({ atividade: atividade.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(error.status || 500).json({ error: error.status ? error.message : 'Erro ao criar atividade.' });
  } finally {
    client.release();
  }
});

router.post('/:atividadeId/responder', authenticate, authorize('ALUNO'), async (req, res) => {
  const respostas = req.body.respostas;
  if (!Array.isArray(respostas)) return res.status(400).json({ error: 'respostas deve ser uma lista.' });

  const matricula = await pool.query(
    `SELECT m.id
     FROM matriculas m
     JOIN atividades atv ON atv.aula_id IN (
       SELECT a.id FROM aulas a JOIN modulos m2 ON m2.id = a.modulo_id WHERE m2.curso_id = m.curso_id
     )
     WHERE atv.id = $1 AND m.usuario_id = $2`,
    [req.params.atividadeId, req.user.id]
  );
  if (!matricula.rows.length) return res.status(403).json({ error: 'Aluno não matriculado no curso desta atividade.' });

  const questoes = await pool.query(
    `SELECT q.id, al.id AS alternativa_id, al.correta
     FROM questoes q JOIN alternativas al ON al.questao_id = q.id
     WHERE q.atividade_id = $1`,
    [req.params.atividadeId]
  );
  const corretas = new Set(questoes.rows.filter((linha) => linha.correta).map((linha) => linha.alternativa_id));
  const respondidas = new Set(respostas.map((resposta) => resposta.alternativa_id));
  let acertos = 0;
  const idsQuestoes = [...new Set(questoes.rows.map((linha) => linha.id))];
  for (const questaoId of idsQuestoes) {
    const alternativa = respostas.find((resposta) => {
      const linha = questoes.rows.find((item) => item.id === questaoId && item.alternativa_id === resposta.alternativa_id);
      return linha && resposta.questao_id === questaoId;
    });
    if (alternativa && corretas.has(alternativa.alternativa_id)) acertos += 1;
  }
  const nota = idsQuestoes.length ? (acertos / idsQuestoes.length) * 10 : 0;

  const ultimaTentativa = await pool.query(
    `SELECT COALESCE(MAX(tentativa), 0) AS tentativa
     FROM progresso_atividade
     WHERE usuario_id = $1 AND atividade_id = $2`,
    [req.user.id, req.params.atividadeId]
  );
  const tentativa = await pool.query(
    `INSERT INTO progresso_atividade
       (usuario_id, atividade_id, tentativa, nota, resultado, respostas)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [req.user.id, req.params.atividadeId, Number(ultimaTentativa.rows[0].tentativa) + 1,
     Number(nota.toFixed(2)), nota >= 7 ? 'APROVADO' : 'REPROVADO', JSON.stringify(respostas)]
  );
  res.status(201).json({ resultado: tentativa.rows[0] });
});

module.exports = router;
