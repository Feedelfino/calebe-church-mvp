# Arquitetura Técnica, Fluxo de Segurança e Modelagem de Dados (DER)

## 1. Fluxograma de Arquitetura e Segurança (Zero-Trust)

```plaintext
[ Navegador / Smartphone (React + TypeScript) ]
       │
       │  1. Login (E-mail + Senha + Token CAPTCHA)
       │  2. Todas as requisições levam Cookie HttpOnly automaticamente
       ▼
[ API Core (Node.js + TypeScript - Clean Architecture) ]
       │
       ├──► [ Middleware: ensureAuthenticated ] -> Valida JWT do Cookie HttpOnly
       ├──► [ Middleware: ensureRole (RBAC) ]   -> Bloqueia acesso não autorizado (HTTP 403)
       │
       ├──► [ PostgreSQL (Prisma ORM) ]         -> Persistência relacional e auditoria
       │
       └──► [ Rede Interna Privada ] ──► [ Microserviço Analytics (Python + FastAPI) ]
                                                ├── OCR de Notas/Comprovantes (Data, Valor, Tipo)
                                                ├── Geração de Extrato Financeiro (PDF/XLSX)
                                                └── Geração de PDF de Sermão (Padrão Editorial)
```

### Garantias de Blindagem

- **Invisibilidade no DevTools:** O token de sessão trafega apenas via Cookie `HttpOnly; Secure; SameSite=Strict`. Scripts no navegador não conseguem lê-lo.
- **Proteção contra Alteração de DOM:** O Front-end apenas oculta botões visualmente; a permissão real é validada em cada rota no `server-core`.
- **Isolamento de Chaves:** Chaves de banco, segredos JWT e chaves de APIs externas residem exclusivamente no `.env` do servidor.

## 2. Modelagem do Banco de Dados (DER — PostgreSQL)

Abaixo está o relacionamento das entidades principais do sistema:

- **`User` (Usuários & Onboarding):** Guarda dados de acesso, senha em hash, status (`PENDING`, `ACTIVE`, `BLOCKED`), **Código Interno Único** (gerado na aprovação), **Cargo** e/ou **Unção** (regra de negócio: pelo menos um preenchido) e nível de permissão RBAC (`MASTER`, `ADMIN`, `SECRETARIADO`, `OFICIAIS`, `LOUVOR`, `FINANCEIRO`).

- **`ScheduleEvent` (Agenda Unificada):** Controla eventos, cultos e reuniões com status de fluxo (`REQUESTED`, `APPROVED`, `REJECTED`), vinculando quem solicitou (`requesterId`) e quem aprovou (`approverId`).

- **`Transaction` (Financeiro & OCR):** Registra entradas e saídas, vinculando o comprovante PDF original (`receiptFileUrl`), os dados extraídos automaticamente pelo Python (`extractedDate`, `extractedAmount`, `type`) e quem validou o lançamento.

- **`PastoralNote` (Aconselhamento & Discipulado):** Tabela restrita com conteúdo criptografado para resumos ministeriais.

- **`Sermon` (Esboços de Pregação):** Armazena título, culto/evento, conteúdo estruturado e o código interno do autor para assinatura no rodapé do PDF.

- **`AuditLog` (Rastreabilidade):** Registra ações críticas (aprovação de usuários no Painel Master, alterações financeiras, exclusões).