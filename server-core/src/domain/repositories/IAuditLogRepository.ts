export interface AuditLogEntry {
  action: string;
  details: string;
  userId: string;
}

export interface IAuditLogRepository {
  register(entry: AuditLogEntry): Promise<void>;
}