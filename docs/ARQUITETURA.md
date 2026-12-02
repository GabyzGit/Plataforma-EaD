# Arquitetura da Plataforma EaD

## Arquitetura planejada

O projeto iniciou com uma proposta de microsserviços, API Gateway, PostgreSQL, MongoDB, Redis, RabbitMQ e MinIO.

Esses componentes pertenciam ao planejamento e não foram mantidos como dependências da execução acadêmica final.

## Arquitetura implementada

A entrega atual utiliza uma aplicação Node.js/Express única executada sem Docker.

### Frontend

- HTML em `public/index.html`
- CSS em `public/css`
- JavaScript em `public/js/app.js`
- Comunicação com a API por `fetch`

### Backend

- `src/server.js`: inicialização da aplicação
- `src/config/db.js`: pool de conexões PostgreSQL
- `src/middlewares/auth.js`: autenticação JWT e autorização por papel
- `src/routes/auth.js`: cadastro, login, logout e usuário atual
- `src/routes/users.js`: administração de usuários
- `src/routes/courses.js`: cursos, módulos e aulas
- `src/routes/enrollments.js`: matrículas
- `src/routes/activities.js`: atividades, questões, alternativas e respostas
- `src/routes/progress.js`: progresso e certificados

### Banco de dados

PostgreSQL é o único banco utilizado pela aplicação.

As entidades principais são conectadas por chaves estrangeiras e restrições de integridade. Matrículas são únicas por aluno e curso. Conclusões de aula são únicas por usuário e aula. Certificados são únicos por matrícula.

## Comunicação

Frontend e backend se comunicam por HTTP/JSON na mesma aplicação Express. Operações protegidas usam JWT no cabeçalho `Authorization`.

## Diferenças em relação ao planejamento

- O Gateway Nginx foi removido.
- Docker Compose foi removido.
- Microsserviços externos foram substituídos por módulos Express.
- MongoDB, Redis, RabbitMQ e MinIO não são exigidos.
- Streaming, pagamentos e mensageria permanecem fora da implementação básica.
