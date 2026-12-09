# Estágio 1: Compilação do TypeScript e geração do Prisma Client
FROM node:20-alpine AS builder

WORKDIR /app

# Copia apenas manifestos primeiro para aproveitar o cache de camadas do Docker
COPY package*.json ./
RUN npm ci

# Copia o schema do Prisma e gera o cliente tipado antes do build
COPY src/infrastructure/database/prisma ./src/infrastructure/database/prisma
RUN npx prisma generate --schema=src/infrastructure/database/prisma/schema.prisma

# Copia o restante do código-fonte e compila para dist/
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Estágio 2: Imagem enxuta de produção
FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

# OpenSSL é necessário para o engine binário do Prisma no Alpine Linux
RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm ci --omit=dev

# Copia os artefatos compilados, o Prisma Client gerado e o schema para migrations
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/src/infrastructure/database/prisma ./src/infrastructure/database/prisma

EXPOSE 3333

# Aplica migrations pendentes no banco e inicia a API Core
CMD ["sh", "-c", "npx prisma migrate deploy --schema=src/infrastructure/database/prisma/schema.prisma && node dist/server.js"]