CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    papel VARCHAR(20) NOT NULL CHECK (papel IN ('ALUNO', 'PROFESSOR', 'ADMIN')),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cursos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    titulo VARCHAR(200) NOT NULL,
    descricao TEXT,
    preco DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    professor_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    publicado BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS modulos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    curso_id UUID NOT NULL REFERENCES cursos(id) ON DELETE CASCADE,
    titulo VARCHAR(200) NOT NULL,
    ordem INT NOT NULL,
    UNIQUE (curso_id, ordem)
);

CREATE TABLE IF NOT EXISTS aulas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    modulo_id UUID NOT NULL REFERENCES modulos(id) ON DELETE CASCADE,
    titulo VARCHAR(200) NOT NULL,
    descricao TEXT,
    video_hls_url VARCHAR(500),
    material_pdf_url VARCHAR(500),
    duracao_segundos INT DEFAULT 0,
    ordem INT NOT NULL,
    UNIQUE (modulo_id, ordem)
);

ALTER TABLE aulas ADD COLUMN IF NOT EXISTS video_url VARCHAR(500);
ALTER TABLE aulas ADD COLUMN IF NOT EXISTS material_url VARCHAR(500);

CREATE TABLE IF NOT EXISTS matriculas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    curso_id UUID NOT NULL REFERENCES cursos(id) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL DEFAULT 'ATIVA' CHECK (status IN ('PENDENTE', 'ATIVA', 'CONCLUIDA', 'CANCELADA')),
    data_matricula TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (usuario_id, curso_id)
);

CREATE TABLE IF NOT EXISTS pagamentos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    matricula_id UUID NOT NULL REFERENCES matriculas(id) ON DELETE RESTRICT,
    valor DECIMAL(10, 2) NOT NULL,
    metodo VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('PROCESSANDO', 'APROVADO', 'RECUSADO', 'REEMBOLSADO')),
    transacao_externa_id VARCHAR(120),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS atividades (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    aula_id UUID NOT NULL REFERENCES aulas(id) ON DELETE CASCADE,
    titulo VARCHAR(200) NOT NULL,
    descricao TEXT,
    nota_minima DECIMAL(5, 2) DEFAULT 7.00
);

ALTER TABLE atividades ADD COLUMN IF NOT EXISTS descricao TEXT;

CREATE TABLE IF NOT EXISTS questoes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    atividade_id UUID NOT NULL REFERENCES atividades(id) ON DELETE CASCADE,
    enunciado TEXT NOT NULL,
    ordem INT NOT NULL,
    UNIQUE (atividade_id, ordem)
);

CREATE TABLE IF NOT EXISTS alternativas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    questao_id UUID NOT NULL REFERENCES questoes(id) ON DELETE CASCADE,
    texto TEXT NOT NULL,
    correta BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS progresso_aula (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    aula_id UUID NOT NULL REFERENCES aulas(id) ON DELETE CASCADE,
    concluido_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    tempo_estudo_segundos INT NOT NULL DEFAULT 0 CHECK (tempo_estudo_segundos >= 0),
    UNIQUE (usuario_id, aula_id)
);

ALTER TABLE progresso_aula ADD COLUMN IF NOT EXISTS tempo_estudo_segundos INT NOT NULL DEFAULT 0;
ALTER TABLE progresso_aula DROP CONSTRAINT IF EXISTS progresso_aula_tempo_estudo_segundos_check;
ALTER TABLE progresso_aula ADD CONSTRAINT progresso_aula_tempo_estudo_segundos_check CHECK (tempo_estudo_segundos >= 0);

CREATE TABLE IF NOT EXISTS progresso_atividade (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    atividade_id UUID NOT NULL REFERENCES atividades(id) ON DELETE CASCADE,
    tentativa INT NOT NULL CHECK (tentativa > 0),
    nota DECIMAL(5, 2) NOT NULL CHECK (nota >= 0 AND nota <= 10),
    resultado VARCHAR(30) NOT NULL,
    respostas JSONB NOT NULL DEFAULT '[]'::jsonb,
    respondido_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (usuario_id, atividade_id, tentativa)
);

CREATE TABLE IF NOT EXISTS certificacoes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    matricula_id UUID UNIQUE NOT NULL REFERENCES matriculas(id) ON DELETE CASCADE,
    codigo_validacao VARCHAR(64) UNIQUE NOT NULL,
    emitido_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
