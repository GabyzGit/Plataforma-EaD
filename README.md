# Plataforma EaD

Projeto acadêmico de Plataforma de Ensino a Distância desenvolvido no curso de Análise e Desenvolvimento de Sistemas da FATEC Taubaté.

- **Autora:** Gabrielly Carvalho Tozetto Santos
- **Repositório:** https://github.com/GabyzGit/Plataforma-EaD

## Objetivo

Permitir cadastro e autenticação de usuários, organização de cursos, matrículas, aulas, atividades, acompanhamento do progresso e emissão de certificados por meio de uma aplicação local simples.

## Tecnologias utilizadas

- Node.js
- Express
- PostgreSQL
- bcryptjs
- JSON Web Token
- HTML
- CSS
- JavaScript

## Funcionalidades implementadas

- Cadastro de usuário como ALUNO e login com JWT.
- Perfis ALUNO, PROFESSOR e ADMIN.
- Logout no lado do cliente e identificação do usuário autenticado.
- Administração de usuários pelo perfil ADMIN.
- CRUD de cursos, módulos e aulas para PROFESSOR ou ADMIN.
- Organização por ordem dos módulos e aulas.
- Matrículas sem duplicidade e consulta dos cursos matriculados.
- Atividades com questões e alternativas; respostas corretas não são enviadas ao aluno antes da avaliação.
- Tentativas de atividades, notas e resultado aprovado/reprovado.
- Conclusão de aulas e percentual de progresso.
- Certificado por matrícula concluída, protegido contra duplicidade e consultável por código.
- Interface responsiva para páginas públicas, área do aluno, área do professor e área administrativa.

## Funcionalidades futuras ou parciais

- Interface administrativa completa para todas as operações do backend.
- Emissão visual do certificado em PDF.
- Upload real de vídeos e materiais.
- Pagamentos com gateway externo.
- Recuperação de senha por e-mail.

Não há pagamento fictício ou upload fictício nesta versão.

## Requisitos

- Windows
- Node.js 18 ou superior
- PostgreSQL 14 ou superior
- npm
- Visual Studio Code

## Instalação no Windows

1. Instale o Node.js pelo instalador oficial.
2. Instale o PostgreSQL diretamente no Windows.
3. Clone o projeto:

```powershell
git clone https://github.com/GabyzGit/Plataforma-EaD.git
cd Plataforma-EaD
```

4. Instale as dependências:

```powershell
npm install
```

5. Crie o banco `plataforma_ead` pelo pgAdmin ou pelo `psql`.
6. Execute o script do banco:

```powershell
psql -U postgres -d plataforma_ead -f database/init.sql
```

7. Copie o arquivo de configuração:

```powershell
Copy-Item .env.example .env
```

Configure o `.env`:

```text
NODE_ENV=development
PORT=3000
JWT_SECRET=uma_chave_longa_e_secreta
JWT_EXPIRES_IN=8h
DATABASE_URL=postgresql://postgres:sua_senha@localhost:5432/plataforma_ead
```

O `.env` real está protegido pelo `.gitignore`.

## Execução

```powershell
npm start
```

Acesse `http://localhost:3000`.

Para desenvolvimento com reinicialização automática:

```powershell
npm run dev
```

### Criar o primeiro administrador

Com o banco configurado e o arquivo `.env` preenchido:

```powershell
npm run create-admin
```

O cadastro público continuará criando somente usuários ALUNO. O script bloqueia a criação de um segundo administrador.

## Testes

```powershell
npm test
```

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

## API principal

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/users`
- `PATCH /api/users/:id/papel`
- `GET /api/courses`
- `GET /api/courses/:id`
- `POST /api/courses`
- `PUT /api/courses/:id`
- `DELETE /api/courses/:id`
- `POST /api/courses/:id/modulos`
- `PUT /api/courses/:id/modulos/:moduloId`
- `DELETE /api/courses/:id/modulos/:moduloId`
- `POST /api/courses/:id/modulos/:moduloId/aulas`
- `PUT /api/courses/:id/modulos/:moduloId/aulas/:aulaId`
- `DELETE /api/courses/:id/modulos/:moduloId/aulas/:aulaId`
- `POST /api/enrollments`
- `GET /api/enrollments/me`
- `GET /api/activities/:atividadeId`
- `POST /api/activities/aulas/:aulaId`
- `POST /api/activities/:atividadeId/responder`
- `POST /api/progress/aulas/:aulaId/concluir`
- `GET /api/progress/me/:cursoId`
- `POST /api/progress/certificados/:matriculaId`
- `GET /api/progress/certificados/validar/:codigo`

Rotas protegidas exigem `Authorization: Bearer <token>`.

## Banco de dados

O script [database/init.sql](database/init.sql) cria usuários, cursos, módulos, aulas, matrículas, pagamentos, atividades, questões, alternativas, progresso de aulas, progresso de atividades e certificações.

No modelo atual, atividades estão vinculadas às aulas. Esse vínculo foi escolhido por coerência com o fluxo acadêmico atual.

## Administração

O cadastro público cria somente ALUNO. Contas PROFESSOR e ADMIN devem ser criadas ou alteradas por um ADMIN já existente no banco.

## Arquitetura simplificada

A proposta original baseada em Docker, microsserviços, RabbitMQ, Redis, MongoDB e MinIO foi retirada da execução principal. Os componentes legados não são necessários para iniciar o projeto; a implementação atual usa Express modular e PostgreSQL diretamente no Windows.

Documentação complementar:

- [Arquitetura](docs/ARQUITETURA.md)
- [Relatório operacional](docs/RELATORIO_OPERACIONAL.md)
