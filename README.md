# Calebe Church ERP (v2.0.0)

Plataforma integrada de gestão eclesiástica construída em **Arquitetura Híbrida (Clean Architecture + Microserviços)**, segurança **Zero-Trust** e interface **Mobile-First**.

## Stack e Serviços (Docker Compose)
- **client (`client/`):** React + TypeScript + Vite + Tailwind CSS + Nginx (Proxy Reverso `/api` + SPA).
- **server-core (`server-core/`):** Node.js + Express + TypeScript (Clean Architecture) + Prisma ORM v6.
- **server-analytics (`server-analytics/`):** Python 3.12 + FastAPI (OCR de comprovantes e PDF oficial de sermões).
- **postgres:** PostgreSQL 16 em rede privada isolada.

## Como Subir em Produção
1. Copie `.env.example` para `.env` e configure suas chaves:
   `cp .env.example .env`
2. Suba os 4 contêineres:
   `docker compose up -d --build`
3. Crie o primeiro usuário `MASTER`:
   `docker compose exec server-core npm run seed`
4. Acesse `http://localhost` (ou a porta definida em `APP_PORT`).

## Testes Automatizados e CI/CD
- **Core API:** `cd server-core && npx jest` (17 suítes, 57 testes)
- **Analytics & OCR:** `cd server-analytics && pytest -v` (3 testes)
- **Pipeline:** `.github/workflows/ci.yml`
