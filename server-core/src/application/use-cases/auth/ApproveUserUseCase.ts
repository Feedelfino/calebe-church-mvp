import { SystemRole, User } from '../../../domain/entities/User';
import { IAuditLogRepository } from '../../../domain/repositories/IAuditLogRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';

export interface ApproveUserInput {
  approverId: string;
  targetUserId: string;
  assignedRole: SystemRole;
}

export class ApproveUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  async execute(input: ApproveUserInput): Promise<User> {
    const approver = await this.userRepository.findById(input.approverId);

    if (!approver || approver.role !== 'MASTER' || approver.status !== 'ACTIVE') {
      throw new Error('Acesso negado: apenas usuários MASTER podem aprovar cadastros.');
    }

    const targetUser = await this.userRepository.findById(input.targetUserId);

    if (!targetUser) {
      throw new Error('Usuário alvo não encontrado.');
    }

    const activeCount = await this.userRepository.countActiveUsers();
    const nextNumber = String(activeCount + 1).padStart(3, '0');
    const generatedCode = `CCB-${nextNumber}`;

    targetUser.approve(input.assignedRole, generatedCode);

    await this.userRepository.save(targetUser);

    await this.auditLogRepository.register({
      action: 'USER_APPROVED',
      details: `Usuário ${targetUser.email} aprovado com cargo ${input.assignedRole} e código ${generatedCode}.`,
      userId: input.approverId,
    });

    return targetUser;
  }
}
