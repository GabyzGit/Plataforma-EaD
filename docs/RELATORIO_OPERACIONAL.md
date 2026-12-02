# Relatório Operacional — Plataforma EaD

## 1. Identificação do projeto

Nome: Plataforma EaD

Autora: Gabrielly Carvalho Tozetto Santos

Curso: Análise e Desenvolvimento de Sistemas

Repositório: https://github.com/GabyzGit/Plataforma-EaD

## 2. Objetivo do sistema

Disponibilizar uma plataforma acadêmica simples para organizar cursos EaD, usuários, matrículas, aulas, atividades, progresso e certificados.

## 3. Descrição geral

O sistema oferece uma API REST em Express e uma interface web responsiva em HTML, CSS e JavaScript.

## 4. Arquitetura

A versão final utiliza uma aplicação Express única, executada na porta 3000 por padrão. Os módulos ficam separados em arquivos de rotas e middleware. PostgreSQL é o banco principal.

A estrutura anterior de microsserviços e Docker foi mantida no repositório como legado da proposta, mas não integra a execução acadêmica simplificada.

## 5. Tecnologias utilizadas

- Node.js
- Express
- PostgreSQL
- bcryptjs
- JSON Web Token
- HTML
- CSS
- JavaScript

## 6. Modelo de dados

O script `database/init.sql` define usuários, cursos, módulos, aulas, matrículas, pagamentos, atividades, questões, alternativas, progresso de aulas, progresso de atividades e certificações. Progresso de aula é único por usuário e aula. Progresso de atividade permite várias tentativas por usuário e atividade. Uma matrícula possui apenas um certificado.

## 7. Funcionalidades implementadas

- Cadastro e login com senha protegida por hash
- Perfis aluno, professor e administrador
- Consulta e manutenção de cursos
- Módulos e aulas
- Matrículas sem duplicidade
- Questões e alternativas
- Resposta de atividades e registro de tentativas
- Conclusão de aulas e percentual de progresso
- Emissão controlada de certificados

## 8. Requisitos para execução

- Node.js 18 ou superior
- PostgreSQL 14 ou superior
- npm
- Visual Studio Code

## 9. Procedimentos de instalação

1. Clonar o repositório.
2. Executar `npm install`.
3. Copiar `.env.example` para `.env`.
4. Criar o banco PostgreSQL `plataforma_ead`.
5. Executar `database/init.sql`.
6. Ajustar `DATABASE_URL` e `JWT_SECRET` no `.env`.

## 10. Procedimentos de execução

Executar `npm start` e acessar `http://localhost:3000`. Para reinicialização automática, executar `npm run dev`.

## 11. Testes realizados

Um teste automatizado verificará a entrega da página inicial pelo servidor Express.

Ainda não foi possível validar uma conexão real com PostgreSQL nesta etapa porque o executável `psql` não está disponível no `PATH` do ambiente.

## 12. Limitações conhecidas

- A interface não cobre todos os formulários administrativos da API.
- Não há integração real de pagamento.
- Não há upload real de vídeos.
- Certificados são gerados por código interno, sem PDF.
- Todas as aulas cadastradas são consideradas requisito para conclusão.

## 13. Melhorias futuras

- Testes de integração com PostgreSQL
- Área administrativa completa
- Emissão de certificado em PDF
- Upload e reprodução de materiais
- Recuperação de senha

## 14. Link do repositório

https://github.com/GabyzGit/Plataforma-EaD
