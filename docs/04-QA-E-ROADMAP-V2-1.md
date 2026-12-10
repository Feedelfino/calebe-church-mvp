# Relatório de QA (v2.0.0) & Roadmap v2.1.0

## Achados de QA Homologados
- **QA-01 (Login/CAPTCHA):** Substituir checkbox simples por desafio dinâmico validado no servidor.
- **QA-02 (Painel Master):** Criar listagem visual `GET /api/master/users/pending` com botões de aprovação/rejeição.
- **QA-03 (Agenda):** Criar `GET /api/schedules` e calendário visual interativo por dia/horário.
- **QA-04 (Membros):** Reintroduzir módulo de cadastro congregacional de membros (`Member`).
- **QA-05 (Sermões):** Biblioteca pública de leitura, trava de edição apenas para autor original e ação de clonar cópia editável.
- **QA-06 (Tesouraria OCR):** Conectar upload de PDF/comprovante na UI (`FinancePage`) ao gateway OCR do `server-analytics`.

## Backlog v2.1.0
- **Sprint 7:** Correções QA-01, QA-02, QA-03, QA-05, QA-06 + Hardening de Segurança (Helmet + Rate Limit).
- **Sprint 8:** Módulo de Gestão de Membros (`MembersPage` + CRUD Prisma) + Suíte E2E Playwright/Segurança/Carga.
- **Sprint 9:** Módulo Completo de Louvor (Cifras com transposição, VS e Repertórios de Culto).
