# Relatório Operacional — Plataforma EaD

## 1. Identificação do projeto

Nome: Plataforma EaD

## 2. Autora

Gabrielly Carvalho Tozetto Santos

## 3. Curso e turma

Curso: Análise e Desenvolvimento de Sistemas

Instituição: FATEC Taubaté

Turma: 1º AMS-ADS

## 4. Objetivo

Disponibilizar uma plataforma acadêmica local para organizar cursos, usuários, módulos, aulas, matrículas, atividades, progresso e certificados.

## 5. Descrição do sistema

O sistema contém uma aplicação Express com API REST e frontend em HTML, CSS e JavaScript. O PostgreSQL armazena os dados da plataforma.

## 6. Arquitetura

A aplicação final usa uma única aplicação Node.js/Express dividida em módulos de autenticação, usuários, cursos, módulos, aulas, matrículas, atividades, progresso e certificados.

A arquitetura original com Docker, API Gateway, microsserviços, MongoDB, Redis, RabbitMQ e MinIO foi simplificada. Esses componentes não são necessários para executar a versão acadêmica atual.

## 7. Tecnologias utilizadas

- Node.js
- Express
- PostgreSQL
- bcryptjs
- JSON Web Token
- HTML
- CSS
- JavaScript

## 8. Banco de dados

O script `database/init.sql` cria as tabelas de usuários, cursos, módulos, aulas, matrículas, pagamentos, atividades, questões, alternativas, progresso de aulas, progresso de atividades e certificações.

Progresso de aula relaciona usuário e aula. Progresso de atividade registra usuário, atividade, tentativa, nota e resultado. Certificações possuem relação única com matrículas.

## 9. Funcionalidades implementadas

- Cadastro público como ALUNO e login por e-mail e senha.
- Senhas armazenadas com hash bcrypt.
- JWT e middleware de controle por perfil.
- Consulta do usuário autenticado e logout no cliente.
- Administração de usuários por ADMIN.
- CRUD de cursos, módulos e aulas.
- Matrículas sem duplicidade.
- Atividades com questões e alternativas.
- Resposta de atividades sem expor alternativas corretas antes da avaliação.
- Registro de tentativas e notas.
- Conclusão de aulas e cálculo de percentual.
- Emissão única de certificado após concluir todas as aulas e atividades exigidas.
- Consulta pública de validade pelo código do certificado.
- Interface web responsiva conectada às APIs.

## 10. Requisitos de instalação

- Windows
- Node.js 18 ou superior
- PostgreSQL 14 ou superior
- npm
- Visual Studio Code

## 11. Procedimento de execução

1. Executar `npm install`.
2. Criar o banco `plataforma_ead`.
3. Executar `database/init.sql`.
4. Copiar `.env.example` para `.env`.
5. Configurar `DATABASE_URL` e `JWT_SECRET`.
6. Executar `npm start`.
7. Acessar `http://localhost:3000`.

O primeiro administrador pode ser criado com `npm run create-admin`.

## 12. Testes realizados

Os testes existentes usam o módulo `node:test` do Node.js.

No ambiente atual foram executados:

- Sintaxe JavaScript dos arquivos em `src` e `test`.
- Teste de entrega da página inicial.
- Teste de validação de cadastro incompleto.
- Inicialização do servidor HTTP.
- Teste opcional de conexão PostgreSQL, executado automaticamente apenas quando `DATABASE_URL` está configurada.

O teste PostgreSQL foi ignorado quando o banco configurado no ambiente não estava acessível.

## 13. Resultados dos testes

O teste de página inicial passou. A sintaxe dos arquivos JavaScript foi validada. O servidor foi iniciado localmente.

Uma conexão PostgreSQL real não pôde ser concluída nesta etapa porque não foi confirmado um banco ativo com credenciais válidas no ambiente. Portanto, cadastro, login, matrícula e certificado dependem da instalação e configuração manual descritas no README.

## 14. Limitações

- Não há upload real de arquivos ou vídeos.
- Não há integração real de pagamento.
- Certificados são identificadores registrados no banco, sem geração de arquivo PDF.
- A área administrativa da interface cobre parcialmente as operações disponíveis na API.
- Os testes atuais não substituem testes de integração com PostgreSQL.
- Os PDFs originais de arquitetura e MER não foram encontrados na pasta `docs` durante a nova análise.

## 15. Melhorias futuras

- Testes automatizados de integração com PostgreSQL.
- Interface administrativa e de professor completa.
- Geração de certificados em PDF.
- Upload controlado de aulas e materiais.
- Recuperação de senha.
- Integração opcional de pagamentos.

## 16. Link do GitHub

https://github.com/GabyzGit/Plataforma-EaD
