import { PrismaClient } from '@prisma/client';

// Instância única (Singleton) para reutilizar o pool de conexões com o PostgreSQL
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});