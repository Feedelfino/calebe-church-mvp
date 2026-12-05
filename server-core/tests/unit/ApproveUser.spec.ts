import { ApproveUserUseCase } from '../../src/application/use-cases/auth/ApproveUserUseCase';
import { IUserRepository } from '../../src/domain/repositories/IUserRepository';
import { IAuditLogRepository, AuditLogEntry } from '../../src/domain/repositories/IAuditLogRepository';
import { User, SystemRole } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';

class InMemoryUserRepository implements IUserRepository {
  public users: User[] = [];

  async findById(id: string): Promise<User | null > {
    return this.users.find((u) => u.id === id) || null;
  }

  async findByEmail(email: string): Promise<User | null > {
    return this.users.find((u) => u.email === email) || null;
  }

  async countActiveUsers(): Promise<number> {
    return this.users.filter((u) => u.status === 'ACTIVE').length;
  }

  async save(user: User): Promise<void> {
    const index = this.users.findIndex((u) => u.id === user.id);
    if (index >= 0) {
      this.users[index] = user;
    } else {
      this.users.push(user);
    }
  }
}

class InMemoryAuditLogRepository implements IAuditLogRepository {
  public logs: AuditLogEntry[] = [];

  async register(entry: AuditLogEntry): Promise<void> {
    this.logs.push(entry);
  }
}

describe('Aprovação no Painel Master (ApproveUserUseCase)', () => {
  let userRepository: InMemoryUserRepository;
  let auditLogRepository: InMemoryAuditLogRepository;
  let sut: ApproveUserUseCase;

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    auditLogRepository = new InMemoryAuditLogRepository();
    sut = new ApproveUserUseCase(userRepository, auditLogRepository);
  });

  const createSampleUser = (id: string, role: SystemRole, status: 'PENDING' | 'ACTIVE'): User => {
    return User.restore({
      id,
      internalCode: status === 'ACTIVE' ? 'CCB-001' : null,
      fullName: `Usuário ${id}`,
      birthDate: new Date('1990-01-01'),
      email: `${id}@calebechurch.com`,
      password: Password.create('Senha@123'),
      cargo: 'Membro',
      role,
      status,
    });
  };

  it('deve aprovar um usuário pendente, atribuir cargo RBAC, gerar código único e registrar auditoria', async () => {
    const masterUser = createSampleUser('master-1', 'MASTER', 'ACTIVE');
    const pendingUser = createSampleUser('user-2', 'OFICIAIS', 'PENDING');

    await userRepository.save(masterUser);
    await userRepository.save(pendingUser);

    const approvedUser = await sut.execute({
      approverId: 'master-1',
      targetUserId: 'user-2',
      assignedRole: 'FINANCEIRO',
    });

    expect(approvedUser.status).toBe('ACTIVE');
    expect(approvedUser.role).toBe('FINANCEIRO');
    expect(approvedUser.internalCode).toBe('CCB-002');
    expect(auditLogRepository.logs).toHaveLength(1);
    expect(auditLogRepository.logs[0].action).toBe('USER_APPROVED');
    expect(auditLogRepository.logs[0].userId).toBe('master-1');
  });

  it('deve bloquear a aprovação se o solicitante não tiver permissão MASTER', async () => {
    const adminUser = createSampleUser('admin-1', 'ADMIN', 'ACTIVE');
    const pendingUser = createSampleUser('user-2', 'OFICIAIS', 'PENDING');

    await userRepository.save(adminUser);
    await userRepository.save(pendingUser);

    await expect(
      sut.execute({
        approverId: 'admin-1',
        targetUserId: 'user-2',
        assignedRole: 'SECRETARIADO',
      })
    ).rejects.toThrow('Acesso negado: apenas usuários MASTER podem aprovar cadastros.');

    expect(auditLogRepository.logs).toHaveLength(0);
  });

  it('deve lançar erro se o usuário alvo não existir ou já estiver ativo', async () => {
    const masterUser = createSampleUser('master-1', 'MASTER', 'ACTIVE');
    const alreadyActiveUser = createSampleUser('user-2', 'LOUVOR', 'ACTIVE');

    await userRepository.save(masterUser);
    await userRepository.save(alreadyActiveUser);

    await expect(
      sut.execute({
        approverId: 'master-1',
        targetUserId: 'inexistente',
        assignedRole: 'LOUVOR',
      })
    ).rejects.toThrow('Usuário alvo não encontrado.');

    await expect(
      sut.execute({
        approverId: 'master-1',
        targetUserId: 'user-2',
        assignedRole: 'LOUVOR',
      })
    ).rejects.toThrow('Este usuário já está ativo ou bloqueado.');
  });
});