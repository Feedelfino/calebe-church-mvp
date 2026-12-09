# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e este projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [2.0.0-alpha.1] - 2026-12-08 — Sprint 1 (Identidade, Segurança e RBAC)
### Adicionado
- **Fluxo de Primeiro Acesso (`RegisterFirstAccessUseCase`):** Cadastro público com validação de senha forte (mínimo 8 caracteres, maiúscula, número e caractere especial), exigência de Cargo e/ou Unção e status inicial `PENDING`.
- **Painel Master & Aprovação (`ApproveUserUseCase`):** Fluxo restrito ao perfil `MASTER` para ativação de usuários (`ACTIVE`), atribuição de nível RBAC, geração automática de código interno sequencial (`CCB-001`, `CCB-002`...) e registro de auditoria (`AuditLog`).
- **Autenticação Blindada (`AuthenticateUserUseCase`):** Validação anti-bot via contrato `ICaptchaVerifier`, comparação segura de hash (`IHashComparer`), normalização de e-mail e bloqueio preventivo de contas `PENDING` ou `BLOCKED`.
- **Camada de Apresentação HTTP (`server-core/src/presentation/http/`):** Endpoints públicos (`/api/auth/first-access`, `/api/auth/login`, `/api/auth/logout`) e rota protegida (`/api/master/users/:id/approve`).
- **Suíte de Testes Automatizados (TDD):** 6 suítes e 21 testes aprovados no Jest (5 suítes unitárias cobrindo Domínio/Aplicação/Segurança + 1 suíte de integração HTTP ponta a ponta com `supertest`).

### Segurança
- Implementação de `BcryptHasher` (criptografia irreversível de senhas) e `JwtTokenProvider` com payload mínimo (`userId`, `internalCode`, `fullName`, `role`).
- Sessão gerenciada via Cookie `HttpOnly`, `Secure` e `SameSite=Strict` (`calebe_session`), inacessível via JavaScript / DevTools do navegador.
- Middlewares `ensureAuthenticated` e `ensureRole` garantindo bloqueio no servidor (HTTP 401 e HTTP 403 Forbidden) contra manipulação de interface no navegador.

## [2.0.0-alpha] - 2026-12-05 — Sprint 0 (Fundação e Arquitetura)
### Planejado & Documentado
- Criação da branch `refactor/v2-clean-architecture` e reestruturação do repositório em arquitetura híbrida (`client/` React/TS, `server-core/` Node.js/TS em Clean Architecture, `server-analytics/` Python/FastAPI e PostgreSQL)[cite: 1, 2].
- Documentação oficial de engenharia criada em `docs/` (`01-PROPOSTA-E-ESCOPO.md`, `02-PLANEJAMENTO-E-HISTORICO.md` e `03-ARQUITETURA-E-DER.md`)[cite: 2].
- Definição da matriz de cargos RBAC (Master, Administração, Secretariado, Oficiais, Louvor e Financeiro) e modelagem relacional do banco de dados (DER / Prisma)[cite: 2].

## [1.0.0] - 2026-11-20
### Lançado (MVP Acadêmico)
- Estrutura inicial monolítica em Python 3.12 + Flask (padrão MVC)[cite: 2].
- Cadastro básico de membros, agenda simples e lançamento manual de doações[cite: 2].
- Suíte inicial de testes com Pytest e CI via GitHub Actions[cite: 2].
## [v2.0.0-alpha.2] - Sprint 2: Persistência Real (Prisma) & Agenda Unificada
### Adicionado
- **Infraestrutura Prisma ORM:** Schema relacional PostgreSQL (`User`, `AuditLog`, `ScheduleEvent`, `Transaction`, `PastoralNote`, `Sermon`), cliente Singleton (`prismaClient.ts`) e repositórios reais (`PrismaUserRepository`, `PrismaAuditLogRepository`, `PrismaScheduleRepository`).
- **Bootstrap da API:** Ponto de entrada `server-core/src/server.ts` com injeção de dependências de produção.
- **Módulo de Agenda Unificada (TDD):** Entidade `ScheduleEvent`, `RequestScheduleUseCase` (bloqueio de choque com eventos `APPROVED`), `ApproveScheduleUseCase` (moderação restrita a `SECRETARIADO`/`ADMIN`/`MASTER` com `AuditLog`), `ScheduleController`, rotas `/api/schedules` e testes unitários/integração (9 suítes, 31 testes).

## [2.0.0-alpha.3] - 2026-12-08 — Sprint 3 (Área Ministerial: Discipulado Sigiloso & Editor de Sermões)
### Adicionado
- **Criptografia Simétrica em Repouso (`Aes256Encryptor`):** Implementação nativa `aes-256-gcm` com IV aleatório de 12 bytes e `authTag` de integridade cumprindo o contrato `ISymmetricEncryptor`.
- **Aconselhamento & Discipulado Sigiloso:** Entidade `PastoralNote`, Casos de Uso `CreatePastoralRecordUseCase` e `ListPastoralRecordsUseCase` (descriptografando o resumo apenas para o líder autor ou perfil `MASTER`), `PrismaPastoralRepository`, `PastoralController` e rotas `/api/pastoral` protegidas por RBAC.
- **Editor de Sermões Estruturados:** Entidade `Sermon` (cabeçalho do evento, título, tópicos numerados ordenados em `contentJson`), `CreateSermonUseCase` com carimbo automático do `internalCode` do pregador, `PrismaSermonRepository`, `SermonController` e rotas `/api/sermons`.
- **Suíte de Testes Automatizados (TDD):** 14 suítes e 47 testes aprovados no Jest (incluindo testes de integração HTTP ponta a ponta em `MinisterialFlow.integration.spec.ts`).

## [2.0.0-alpha.4] - 2026-12-08 — Sprint 4 (Módulo Financeiro Blindado & Microserviço Analítico Python/FastAPI)
### Adicionado
- **Módulo Financeiro Blindado (`server-core/`):** Entidade `Transaction` (`ENTRADA`/`SAIDA`), `RecordTransactionUseCase` (suporte a lançamento manual e assistido por OCR com auditoria obrigatória em `AuditLog`), `GetFinancialSummaryUseCase` (cálculo monetário preciso e filtro por período), `PrismaTransactionRepository`, `HttpReceiptOcrGateway`, `FinanceController` e rotas `/api/finance` restritas a `FINANCEIRO`, `ADMIN` e `MASTER` (17 suítes e 57 testes aprovados no Jest).
- **Microserviço Analítico & Documentos (`server-analytics/`):** API interna em Python + FastAPI com extração OCR de comprovantes/PDFs (`POST /internal/ocr`) e geração de PDF oficial de sermões (`POST /internal/sermons/pdf`) com cabeçalho do evento, tópicos numerados e carimbo automático do `authorInternalCode` no canto inferior direito (3 testes aprovados no Pytest).

## [2.0.0-alpha.5] - 2026-12-08 — Sprint 5 (Front-end React/TS Mobile-First & RBAC)
### Adicionado
- **Arquitetura & Segurança no Front-end (`client/`):** Setup Vite + React + TypeScript + Tailwind CSS com proxy `/api` para `server-core`, cliente HTTP centralizado (`apiClient.ts`) com `credentials: 'include'` (zero JWT em `localStorage`) e `AuthContext`.
- **Fluxos de Acesso (`LoginPage` e `FirstAccessPage`):** Login com desafio CAPTCHA (`CaptchaBox`) e solicitação de Primeiro Acesso com validação em tempo real de senha forte e exigência de Cargo e/ou Unção.
- **Dashboard Mobile-First & RBAC (`DashboardLayout`):** Menu lateral retrátil (drawer responsivo no mobile), navegação filtrada por perfil RBAC (`RoleRoute`) e integração completa com os módulos Painel Master, Agenda Unificada, Área Pastoral Sigilosa, Editor de Sermões (com download de PDF), Tesouraria e tela institucional "Em Construção" para o Louvor.

## [2.0.0] - 2026-12-08 — Release Oficial (Sprint 6: Orquestração Docker, Seed Master & CI/CD)
### Adicionado
- **Orquestração Multi-Container (`docker-compose.yml`):** Dockerfiles multi-stage para `client` (Nginx), `server-core` (Node.js 20 + Prisma Migrate) e `server-analytics` (Python 3.12 + FastAPI) integrados ao PostgreSQL 16.
- **Seed Inicial & Ambiente:** `.env.example` documentado e script idempotente `seed.ts` (`npm run seed`) para criar o primeiro usuário `MASTER` (`CCB-001`).
- **Pipeline CI/CD (`.github/workflows/ci.yml`):** Execução automatizada de `tsc`, Jest (57 testes), Pytest (3 testes) e build de produção Vite.
