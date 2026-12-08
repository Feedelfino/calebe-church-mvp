import { prisma } from '../prisma/prismaClient';
import {
  IAuditLogRepository,
  AuditLogEntry,
} from '../../../domain/repositories/IAuditLogRepository';

export class PrismaAuditLogRepository implements IAuditLogRepository {
  // Persiste a trilha de auditoria imutável no PostgreSQL
  async register(entry: AuditLogEntry): Promise<void> {
    await prisma.auditLog.create({
      data: {
        action: entry.action,
        details: entry.details,
        userId: entry.userId,
      },
    });
  }
}
