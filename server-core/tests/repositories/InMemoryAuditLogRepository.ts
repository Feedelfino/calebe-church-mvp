import {
  IAuditLogRepository,
  AuditLogEntry,
} from '../../src/domain/repositories/IAuditLogRepository';

export class InMemoryAuditLogRepository implements IAuditLogRepository {
  public logs: AuditLogEntry[] = [];

  async register(entry: AuditLogEntry): Promise<void> {
    this.logs.push(entry);
  }
}
