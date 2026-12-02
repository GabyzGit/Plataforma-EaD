# Arquitetura da Plataforma EaD

## Arquitetura planejada

A proposta original previa microsserviços, API Gateway, PostgreSQL, MongoDB, Redis, RabbitMQ e MinIO.

## Arquitetura final

A implementação final usa uma aplicação Node.js/Express única com módulos separados por responsabilidade:

- autenticação e usuários;
- cursos;
- módulos e aulas;
- matrículas;
- atividades;
- progresso;
- certificações.

## Persistência

PostgreSQL é o único banco necessário na execução local e concentra todas as entidades do domínio.

MongoDB, Redis, RabbitMQ e MinIO não são dependências da versão final simplificada.
