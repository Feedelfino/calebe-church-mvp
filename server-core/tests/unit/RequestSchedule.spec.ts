import { RequestScheduleUseCase } from '../../src/application/use-cases/schedule/RequestScheduleUseCase';
import { ScheduleEvent } from '../../src/domain/entities/ScheduleEvent';
import { User, SystemRole } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';
import { InMemoryScheduleRepository } from '../repositories/InMemoryScheduleRepository';


describe('Solicitação de Agenda Unificada (RequestScheduleUseCase)', () => {
  let userRepository: InMemoryUserRepository;
  let scheduleRepository: InMemoryScheduleRepository;
  let sut: RequestScheduleUseCase;

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    scheduleRepository = new InMemoryScheduleRepository();
    sut = new RequestScheduleUseCase(userRepository, scheduleRepository);
  });

  const createActiveUser = (id: string, role: SystemRole): User => {
    return User.restore({
      id,
      internalCode: `CCB-${id}`,
      fullName: `Usuário ${role}`,
      birthDate: new Date('1992-04-10'),
      email: `${id}@calebechurch.com`,
      password: Password.fromHash('hashed_password'),
      cargo: role,
      role,
      status: 'ACTIVE',
    });
  };

  it('deve permitir que um membro do LOUVOR solicite um horário com status inicial REQUESTED', async () => {
    const louvorUser = createActiveUser('user-louvor', 'LOUVOR');
    await userRepository.save(louvorUser);

    const startDate = new Date('2026-12-15T19:00:00Z');
    const endDate = new Date('2026-12-15T21:00:00Z');

    const event = await sut.execute({
      requesterId: 'user-louvor',
      title: 'Ensaio Geral de Louvor',
      description: 'Passagem de som para o culto de domingo',
      startDate,
      endDate,
      department: 'Ministério de Louvor',
    });

    expect(event.id).toBeDefined();
    expect(event.status).toBe('REQUESTED');
    expect(event.requesterId).toBe('user-louvor');
    expect(scheduleRepository.events).toHaveLength(1);
  });

  it('deve bloquear a solicitação se houver conflito de horário com um evento já APPROVED', async () => {
    const oficialUser = createActiveUser('user-oficial', 'OFICIAIS');
    await userRepository.save(oficialUser);

    // Evento já aprovado das 19:00 às 21:00
    const approvedEvent = ScheduleEvent.restore({
      id: 'evt-approved-1',
      title: 'Culto de Ensino',
      startDate: new Date('2026-12-16T19:00:00Z'),
      endDate: new Date('2026-12-16T21:00:00Z'),
      department: 'Secretariado',
      status: 'APPROVED',
      requesterId: 'user-oficial',
      approverId: 'master-01',
    });
    await scheduleRepository.save(approvedEvent);

    // Tentativa de agendar das 20:00 às 22:00 (sobrepõe 1 hora)
    await expect(
      sut.execute({
        requesterId: 'user-oficial',
        title: 'Reunião de Diáconos',
        startDate: new Date('2026-12-16T20:00:00Z'),
        endDate: new Date('2026-12-16T22:00:00Z'),
        department: 'Corpo Diaconal',
      })
    ).rejects.toThrow('Conflito de horário: já existe um evento aprovado neste período.');
  });

  it('deve permitir solicitar horário mesmo se houver outro evento apenas REQUESTED no mesmo horário', async () => {
    const louvorUser = createActiveUser('user-louvor', 'LOUVOR');
    const oficialUser = createActiveUser('user-oficial', 'OFICIAIS');
    await userRepository.save(louvorUser);
    await userRepository.save(oficialUser);

    await sut.execute({
      requesterId: 'user-louvor',
      title: 'Ensaio Vocal',
      startDate: new Date('2026-12-18T19:00:00Z'),
      endDate: new Date('2026-12-18T21:00:00Z'),
      department: 'Louvor',
    });

    // Segunda solicitação concorrente (Secretariado decidirá qual aprovar)
    const secondRequest = await sut.execute({
      requesterId: 'user-oficial',
      title: 'Reunião de Presbíteros',
      startDate: new Date('2026-12-18T19:30:00Z'),
      endDate: new Date('2026-12-18T20:30:00Z'),
      department: 'Oficiais',
    });

    expect(secondRequest.status).toBe('REQUESTED');
    expect(scheduleRepository.events).toHaveLength(2);
  });

  it('deve rejeitar se a data de término for anterior ou igual à data de início', async () => {
    const oficialUser = createActiveUser('user-oficial', 'OFICIAIS');
    await userRepository.save(oficialUser);

    await expect(
      sut.execute({
        requesterId: 'user-oficial',
        title: 'Evento Inválido',
        startDate: new Date('2026-12-20T20:00:00Z'),
        endDate: new Date('2026-12-20T19:00:00Z'),
        department: 'Oficiais',
      })
    ).rejects.toThrow('A data de término deve ser posterior à data de início.');
  });

  it('deve bloquear solicitação se o usuário não existir ou não estiver ativo', async () => {
    await expect(
      sut.execute({
        requesterId: 'usuario-inexistente',
        title: 'Ensaio',
        startDate: new Date('2026-12-21T19:00:00Z'),
        endDate: new Date('2026-12-21T20:00:00Z'),
        department: 'Louvor',
      })
    ).rejects.toThrow('Usuário solicitante não encontrado ou inativo.');
  });
});