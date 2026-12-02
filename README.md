# Plataforma EaD

Projeto acadêmico de Plataforma de Ensino a Distância desenvolvido para o curso de Análise e Desenvolvimento de Sistemas da FATEC Taubaté.

**Autora:** Gabrielly Carvalho Tozetto Santos

**Repositório:** https://github.com/GabyzGit/Plataforma-EaD

## Objetivo

Permitir cadastro e autenticação de usuários, organização de cursos por módulos e aulas, matrículas, atividades avaliativas, acompanhamento do progresso e emissão de certificados.

## Tecnologias

- Node.js e Express
- JavaScript
- PostgreSQL
- JWT e bcryptjs
- HTML, CSS e JavaScript no frontend

## Execução local no Windows

### Requisitos

- Node.js 18 ou superior
- PostgreSQL 14 ou superior
- npm
- Visual Studio Code

### Instalação

```powershell
npm install
Copy-Item .env.example .env
```

Edite o `.env` e configure `DATABASE_URL` e `JWT_SECRET`. Exemplo:

```text
DATABASE_URL=postgresql://ead_admin:sua_senha@localhost:5432/plataforma_ead
JWT_SECRET=uma_chave_longa_e_secreta
PORT=3000
```

Crie o banco `plataforma_ead` no PostgreSQL e execute:

```powershell
psql -U ead_admin -d plataforma_ead -f database/init.sql
```

Caso `psql` não esteja no `PATH`, use o terminal do PostgreSQL ou execute o script pelo pgAdmin.

### Inicialização

```powershell
npm start
```

Abra `http://localhost:3000`.

Para reinicialização automática durante o desenvolvimento:

```powershell
npm run dev
```

## Funcionalidades implementadas

- Cadastro, login, logout e identificação do usuário autenticado
- Perfis ALUNO, PROFESSOR e ADMIN
- CRUD de cursos para professor ou administrador
- Organização de módulos e aulas
- Matrícula com impedimento de duplicidade
- Criação de atividades com questões e alternativas
- Respostas com cálculo de nota e registro de tentativas
- Conclusão de aulas e cálculo de percentual
- Emissão única de certificado para matrículas concluídas
- Interface HTML responsiva

## API principal

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/courses`
- `GET /api/courses/:id`
- `POST /api/courses`
- `PUT /api/courses/:id`
- `DELETE /api/courses/:id`
- `POST /api/courses/:id/modulos`
- `POST /api/courses/:id/modulos/:moduloId/aulas`
- `POST /api/enrollments`
- `GET /api/enrollments/me`
- `POST /api/activities/aulas/:aulaId`
- `POST /api/activities/:atividadeId/responder`
- `POST /api/progress/aulas/:aulaId/concluir`
- `GET /api/progress/me/:cursoId`
- `POST /api/progress/certificados/:matriculaId`

As rotas protegidas exigem `Authorization: Bearer <token>`.

## Estrutura

```text
src/
  config/db.js
  middlewares/auth.js
  routes/
  server.js
public/
  css/
  js/
database/init.sql
docs/
test/
.env.example
package.json
```

## Banco de dados

O script [database/init.sql](database/init.sql) cria usuários, cursos, módulos, aulas, matrículas, pagamentos, atividades, questões, alternativas, progresso de aulas, progresso de atividades e certificações.

## Arquitetura final

A entrega utiliza uma aplicação Express única em vez dos microsserviços distribuídos da proposta. Os diretórios antigos foram preservados como legado da arquitetura planejada, mas não são necessários para executar o sistema.

## Testes

```powershell
npm test
```

## Limitações

- Pagamentos, upload de vídeos, Redis, MongoDB e mensageria não fazem parte da execução simplificada.
- O frontend administrativo não cobre todos os formulários disponíveis na API.
- A emissão considera todas as aulas cadastradas como requisito do curso.

## Documentação

- [Arquitetura](docs/ARQUITETURA.md)
- [Relatório operacional](docs/RELATORIO_OPERACIONAL.md)
