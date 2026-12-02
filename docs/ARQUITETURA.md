# Arquitetura da Plataforma EaD

## Persistência
- PostgreSQL: usuários, cursos, módulos, aulas, matrículas, pagamentos e certificados.
- MongoDB: registros de progresso.
- Redis: cache e sessões.
- MinIO (S3): armazenamento de arquivos e vídeos.

## Mensageria
RabbitMQ com o exchange `ead_events` para comunicação assíncrona entre serviços.

## Gateway
Nginx expõe a API pela porta 8080 e encaminha as rotas para os microsserviços.
