# 🎓 Plataforma EaD — Arquitetura de Microsserviços

Projeto de Plataforma de Ensino a Distância (EaD) desenvolvido com arquitetura de microsserviços orientada a eventos, persistência políglota e streaming adaptativo de vídeo.

**Autora:** Gabrielly Carvalho Tozetto Santos — 1° AMS-ADS (FATEC Taubaté)  
**Repositório:** [https://github.com/GabyzGit/plataforma-ead](https://github.com/GabyzGit/plataforma-ead)

---

## 🏛️ Arquitetura e Microsserviços

O sistema é estruturado em **6 microsserviços independentes**, orquestrados via **API Gateway** e integrados por um **Barramento de Eventos**:

| Microsserviço | Tecnologia de Dados | Responsabilidades Principais |
| :--- | :--- | :--- |
| **Autenticação e Usuários** (`auth-service`) | PostgreSQL / Redis | Cadastro de alunos, professores e papéis, autenticação via JWT/OAuth2 e gerenciamento de sessões/tokens invalidados no Redis. |
| **Catálogo e Cursos** (`catalog-service`) | PostgreSQL / Redis | Gerenciamento de cursos, módulos, aulas, trilhas de aprendizagem e materiais em PDF, com cache das estruturas mais acessadas. |
| **Progresso e Engajamento** (`progress-service`) | MongoDB / DynamoDB | Rastreamento da evolução do aluno, tempo de visualização, aulas concluídas e atividades, sem gerar gargalos relacionais. |
| **Streaming e Mídia** (`streaming-service`) | AWS S3 / MediaConvert | Upload seguro via Pré-signed URLs, transcodificação adaptativa HLS/DASH (1080p, 720p, 480p, 360p) e entrega via CDN. |
| **Comunicação e Notificações** (`notification-service`) | Serverless (Lambda / SNS) | Processamento assíncrono de e-mails, alertas push e notificações reativas a eventos do sistema. |
| **Pagamentos e Assinaturas** (`payment-service`) | PostgreSQL | Garantia de consistência ACID no processamento de compras, assinaturas recorrentes, cupons e reembolsos. |

---

## 🔄 Comunicação Assíncrona (Event Bus)

* **`PagamentoAprovado`**: Publicado pelo Serviço de Pagamentos $\rightarrow$ Consumido pelo Serviço de Catálogo (libera matrícula) e Serviço de Notificações (envia confirmação).
* **`VideoEnviado`**: Publicado pelo Serviço de Mídia $\rightarrow$ Consumido por função Serverless que inicia a transcodificação HLS/DASH.
* **`AulaConcluida`**: Publicado pelo Serviço de Progresso $\rightarrow$ Atualiza estatísticas e aciona a emissão do certificado caso o aluno atinja 100%.

---

## 🗂️ Modelo Entidade-Relacionamento (MER)

A modelagem do banco de dados contempla as seguintes relações principais (definidas em `database/init.sql`):

* **Usuário ($1:N$) Matrícula ($N:1$) Curso**: Resolve o relacionamento $N:M$ entre alunos e cursos.
* **Curso ($1:N$) Módulo ($1:N$) Aula**: Estrutura hierárquica do conteúdo pedagógico.
* **Aula ($1:N$) Atividade ($1:N$) Questão ($1:N$) Alternativa**: Estrutura de exercícios e avaliações.
* **Usuário & Aula ($1:N$) Progresso_Aula** e **Usuário & Atividade ($1:N$) Progresso_Atividade**: Rastreamento de conclusão e notas.
* **Matrícula ($1:1$) Certificação**: Emissão única vinculada à matrícula concluída.

---

## 🚀 Como Executar Localmente (VS Code + Docker)

### Pré-requisitos
* [Docker](https://www.docker.com/) e Docker Compose instalados
* [Git](https://git-scm.com/) e [VS Code](https://code.visualstudio.com/)

### Passo a passo
```bash
# 1. Clone o repositório
git clone https://github.com/GabyzGit/plataforma-ead.git
cd plataforma-ead

# 2. Configure as variáveis de ambiente
cp .env.example .env

# 3. Suba todos os containers e microsserviços
docker-compose up --build -d

# 4. Verifique o status dos serviços
docker-compose ps
```

---

## 🔗 Endpoints Principais (API Gateway — `http://localhost:8080`)

* `POST /api/auth/register` — Cadastro de usuário (Aluno/Professor)
* `POST /api/auth/login` — Autenticação JWT
* `GET /api/catalog/courses` — Listagem de cursos (com cache Redis)
* `POST /api/catalog/courses` — Criação de curso
* `POST /api/payments/checkout` — Processamento de matrícula e pagamento
* `POST /api/streaming/upload-url` — Geração de Pré-signed URL para upload de vídeo
* `POST /api/progress/lessons/complete` — Registro de conclusão de aula e emissão de certificado
* `GET /api/progress/certificates/:matriculaId` — Consulta de certificado emitido

---

## 📄 Documentação Adicional

* [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) — Detalhamento técnico da arquitetura e fluxo de eventos.
* [`docs/RELATORIO_OPERACIONAL.md`](docs/RELATORIO_OPERACIONAL.md) — Relatório operacional da entrega final do sistema.
* [`database/init.sql`](database/init.sql) — Script DDL completo do banco de dados relacional.
