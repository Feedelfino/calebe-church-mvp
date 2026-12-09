import { randomUUID } from 'crypto';
import { User } from '../../../domain/entities/User';
import { Password } from '../../../domain/value-objects/Password';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { IAuditLogRepository } from '../../../domain/repositories/IAuditLogRepository';
import { IHashGenerator } from '../../../application/gateways/IHashGenerator';

export async function ensureInitialMasterUser(
  userRepository: IUserRepository,
  auditLogRepository: IAuditLogRepository,
  hasher: IHashGenerator
): Promise<void> {
  const masterEmail = (process.env.MASTER_EMAIL || 'master@calebechurch.org').trim().toLowerCase();
  const masterFullName = process.env.MASTER_FULL_NAME || 'Administrador Master TI';
  const masterPassword = process.env.MASTER_PASSWORD || 'Master@2026!Calebe';

  const existingUser = await userRepository.findByEmail(masterEmail);
  if (existingUser) {
    return;
  }

  const validPassword = Password.create(masterPassword);
  const passwordHash = await hasher.hash(validPassword.getValue());

  const masterUser = User.registerFirstAccess({
    id: randomUUID(),
    fullName: masterFullName,
    birthDate: new Date('1990-01-01T00:00:00.000Z'),
    email: masterEmail,
    password: Password.fromHash(passwordHash),
    cargo: 'Tecnologia da Informação / Presidência',
    uncao: 'Liderança Master',
  });

  // approve() altera o estado do próprio objeto (retorno void)
  masterUser.approve('MASTER', 'CCB-001');

  await userRepository.save(masterUser);

  await auditLogRepository.register({
    action: 'INITIAL_MASTER_SEED',
    details: `Usuário MASTER inicial (${masterUser.email}) provisionado com código ${masterUser.internalCode}.`,
    userId: masterUser.id!,
  });

  console.log(`[Bootstrap] Usuário MASTER criado automaticamente: ${masterUser.email} (CCB-001)`);
}