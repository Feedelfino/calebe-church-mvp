import { ScheduleEvent } from '../../../domain/entities/ScheduleEvent';
import { IScheduleRepository } from '../../../domain/repositories/IScheduleRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';

export interface RequestScheduleInput {
  requesterId: string;
  title: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  department: string;
}

export class RequestScheduleUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly scheduleRepository: IScheduleRepository
  ) {}

  async execute(input: RequestScheduleInput): Promise<ScheduleEvent> {
    const requester = await this.userRepository.findById(input.requesterId);

    if (!requester || requester.status !== 'ACTIVE') {
      throw new Error('Usuário solicitante não encontrado ou inativo.');
    }

    // Valida as regras de negócio da entidade (título, departamento e intervalo de datas)
    const event = ScheduleEvent.request({
      title: input.title,
      description: input.description,
      startDate: input.startDate,
      endDate: input.endDate,
      department: input.department,
      requesterId: input.requesterId,
    });

    // Verifica se já existe algum evento APPROVED colidindo com esse horário
    const conflictingEvents = await this.scheduleRepository.findApprovedOverlapping(
      event.startDate,
      event.endDate
    );

    if (conflictingEvents.length > 0) {
      throw new Error('Conflito de horário: já existe um evento aprovado neste período.');
    }

    await this.scheduleRepository.save(event);

    return event;
  }
}