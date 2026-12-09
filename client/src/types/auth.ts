// Mesmos cargos RBAC definidos na camada de domínio do server-core
export type SystemRole =
  | 'MASTER'
  | 'ADMIN'
  | 'SECRETARIADO'
  | 'OFICIAIS'
  | 'LOUVOR'
  | 'FINANCEIRO';

// Payload público da sessão (o JWT fica protegido no Cookie HttpOnly)
export interface UserSession {
  userId: string;
  internalCode: string | null;
  fullName: string;
  role: SystemRole;
}