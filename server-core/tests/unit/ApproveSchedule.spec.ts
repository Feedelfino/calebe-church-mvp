import { ApproveScheduleUseCase } from '../../src/application/use-cases/schedule/ApproveScheduleUseCase';
import { ScheduleEvent } from '../../src/domain/entities/ScheduleEvent';
import { User, SystemRole } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';
import { InMemoryScheduleRepository } from '../repositories/InMemoryScheduleRepository';
import { InMemoryAuditLogRepository } from '../repositories/InMemoryAuditLogRepository';

describe('Moderação da Agenda Unificada (ApproveScheduleUseCase)', () => {
  let userRepository: InMemoryUserRepository;
  let scheduleRepository: InMemoryScheduleRepository;
  let auditLogRepository: InMemoryAuditLogRepository;
  let sut: ApproveScheduleUseCase;

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    scheduleRepository = new InMemoryScheduleRepository();
    auditLogRepository = new InMemoryAuditLogRepository();
    sut = new ApproveScheduleUseCase(
      userRepository,
      scheduleRepository,
      auditLogRepository
    );
  });

  const createActiveUser = (id: string, role: SystemRole): User => {
    return User.restore({
      id,
      internalCode: `CCB-${id}`,
      fullName: `Usuário ${role}`,
      birthDate: new Date('1990-01-01'),
      email: `${id}@calebechurch.com`,
      password: Password.fromHash('hashed_password'),
      cargo: role,
      role,
      status: 'ACTIVE',
    });
  };

  const createPendingEvent = (
    id: string,
    startIso = '2026-12-22T19:00:00Z',
    endIso = '2026-12-22T21:00:00Z'
  ): ScheduleEvent => {
    return ScheduleEvent.restore({
      id,
      title: 'Ensaio Geral',
      startDate: new Date(startIso),
      endDate: new Date(endIso),
      department: 'Ministério de Louvor',
      status: 'REQUESTED',
      requesterId: 'user-louvor',
    });
  };

  it('deve permitir que o SECRETARIADO aprove um evento pendente e registre auditoria', async () => {
    const secretariaUser = createActiveUser('sec-01', 'SECRETARIADO');
    const pendingEvent = createPendingEvent('evt-1');

    await userRepository.save(secretariaUser);
    await scheduleRepository.save(pendingEvent);

    const result = await sut.execute({
      approverId: 'sec-01',
      eventId: 'evt-1',
      decision: 'APPROVE',
    });

    expect(result.status).toBe('APPROVED');
    expect(result.approverId).toBe('sec-01');
    expect(auditLogRepository.logs).toHaveLength(1);
    expect(auditLogRepository.logs[0].action).toBe('SCHEDULE_APPROVED');
  });

  it('deve permitir que ADMIN ou MASTER rejeite um evento pendente e registre auditoria', async () => {
    const adminUser = createActiveUser('admin-01', 'ADMIN');
    const pendingEvent = createPendingEvent('evt-2');

    await userRepository.save(adminUser);
    await scheduleRepository.save(pendingEvent);

    const result = await sut.execute({
      approverId: 'admin-01',
      eventId: 'evt-2',
      decision: 'REJECT',
    });

    expect(result.status).toBe('REJECTED');
    expect(result.approverId).toBe('admin-01');
    expect(auditLogRepository.logs).toHaveLength(1);
    expect(auditLogRepository.logs[0].action).toBe('SCHEDULE_REJECTED');
  });

  it('deve bloquear a moderação se o usuário for OFICIAIS, LOUVOR ou FINANCEIRO', async () => {
    const louvorUser = createActiveUser('louvor-01', 'LOUVOR');
    const pendingEvent = createPendingEvent('evt-3');

    await userRepository.save(louvorUser);
    await scheduleRepository.save(pendingEvent);

    await expect(
      sut.execute({
        approverId: 'louvor-01',
        eventId: 'evt-3',
        decision: 'APPROVE',
      })
    ).rejects.toThrow(
      'Acesso negado: apenas SECRETARIADO, ADMIN ou MASTER podem moderar a agenda.'
    );

    expect(auditLogRepository.logs).toHaveLength(0);
  });

  it('deve impedir aprovação se outro evento concorrente já tiver sido aprovado no mesmo horário', async () => {
    const secretariaUser = createActiveUser('sec-01', 'SECRETARIADO');
    const approvedEvent = ScheduleEvent.restore({
      id: 'evt-approved',
      title: 'Culto Especial',
      startDate: new Date('2026-12-22T19:00:00Z'),
      endDate: new Date('2026-12-22T21:00:00Z'),
      department: 'Oficiais',
      status: 'APPROVED',
      requesterId: 'user-oficial',
      approverId: 'sec-01',
    });
    const concurrentPendingEvent = createPendingEvent(
      'evt-concurrent',
      '2026-12-22T20:00:00Z',
      '2026-12-22T22:00:00Z'
    );

    await userRepository.save(secretariaUser);
    await scheduleRepository.save(approvedEvent);
    await scheduleRepository.save(concurrentPendingEvent);

    await expect(
      sut.execute({
        approverId: 'sec-01',
        eventId: 'evt-concurrent',
        decision: 'APPROVE',
      })
    ).rejects.toThrow('Conflito de horário: já existe um evento aprovado neste período.');
  });
});