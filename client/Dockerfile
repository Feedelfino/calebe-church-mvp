# Estágio 1: Build de produção do Vite + React + TypeScript
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Estágio 2: Servidor web Nginx leve servindo os arquivos estáticos
FROM nginx:1.27-alpine AS runner

# Substitui a configuração padrão pela nossa configuração SPA + Proxy Reverso
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copia a pasta dist/ gerada pelo Vite
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]