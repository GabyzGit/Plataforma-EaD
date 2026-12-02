const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middlewares/auth');

const router = express.Router();

router.post('/aulas/:aulaId', authenticate, authorize('PROFESSOR', 'ADMIN'), async (req, res) => {
  const aula = await pool.query(
    `SELECT a.id, c.professor_id
     FROM aulas a
     JOIN modulos m ON m.id = a.modulo_id
     JOIN cursos c ON c.id = m.curso_id
     WHERE a.id = $1`,
    [req.params.aulaId]
  );
  if (!aula.rows.length) return res.status(404).json({ error: 'Aula não encontrada.' });
  if (req.user.papel !== 'ADMIN' && aula.rows[0].professor_id !== req.user.id) {
    return res.status(403).json({ error: 'Você não pode criar atividades nesta aula.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { titulo, descricao = '', nota_minima = 7, questoes = [] } = req.body;
    if (!titulo?.trim()) throw Object.assign(new Error('Título é obrigatório.'), { status: 400 });
    if (!Array.isArray(questoes) || !questoes.length) {
      throw Object.assign(new Error('Informe ao menos uma questão.'), { status: 400 });
    }

    const atividade = await client.query(
      'INSERT INTO atividades (aula_id, titulo, descricao, nota_minima) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.params.aulaId, titulo.trim(), descricao, Number(nota_minima)]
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

router.get('/:atividadeId', authenticate, authorize('ALUNO', 'PROFESSOR', 'ADMIN'), async (req, res) => {
  const atividade = await pool.query(
    `SELECT atv.id, atv.titulo, atv.descricao, atv.nota_minima,
            atv.aula_id
     FROM atividades atv WHERE atv.id = $1`,
    [req.params.atividadeId]
  );
  if (!atividade.rows.length) return res.status(404).json({ error: 'Atividade não encontrada.' });

  if (req.user.papel === 'ALUNO') {
    const matricula = await pool.query(
      `SELECT m.id
       FROM matriculas m
       JOIN modulos mo ON mo.curso_id = m.curso_id
       JOIN aulas a ON a.modulo_id = mo.id
       JOIN atividades atv ON atv.aula_id = a.id
       WHERE atv.id = $1 AND m.usuario_id = $2`,
      [req.params.atividadeId, req.user.id]
    );
    if (!matricula.rows.length) {
      return res.status(403).json({ error: 'Aluno não matriculado no curso desta atividade.' });
    }
  }

  const questoes = await pool.query(
    `SELECT q.id, q.enunciado, q.ordem,
            COALESCE(json_agg(json_build_object('id', al.id, 'texto', al.texto)
              ORDER BY al.id) FILTER (WHERE al.id IS NOT NULL), '[]') AS alternativas
     FROM questoes q
     LEFT JOIN alternativas al ON al.questao_id = q.id
     WHERE q.atividade_id = $1
     GROUP BY q.id
     ORDER BY q.ordem`,
    [req.params.atividadeId]
  );
  res.json({ atividade: { ...atividade.rows[0], questoes: questoes.rows } });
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
  const linhasPorQuestao = new Map();
  for (const linha of questoes.rows) {
    if (!linhasPorQuestao.has(linha.id)) linhasPorQuestao.set(linha.id, []);
    linhasPorQuestao.get(linha.id).push(linha);
  }
  const idsQuestoes = [...linhasPorQuestao.keys()];
  if (!idsQuestoes.length) return res.status(404).json({ error: 'Atividade sem questões cadastradas.' });

  for (const questaoId of [...linhasPorQuestao.keys()]) {
    const respostasDaQuestao = respostas.filter((resposta) => resposta.questao_id === questaoId);
    if (respostasDaQuestao.length !== 1) {
      return res.status(400).json({ error: 'Informe exatamente uma alternativa para cada questão.' });
    }
    const alternativaExiste = linhasPorQuestao.get(questaoId).some(
      (linha) => linha.alternativa_id === respostasDaQuestao[0].alternativa_id
    );
    if (!alternativaExiste) {
      return res.status(400).json({ error: 'Uma alternativa informada não pertence à questão.' });
    }
  }

  const corretas = new Set(questoes.rows.filter((linha) => linha.correta).map((linha) => linha.alternativa_id));
  let acertos = 0;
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
