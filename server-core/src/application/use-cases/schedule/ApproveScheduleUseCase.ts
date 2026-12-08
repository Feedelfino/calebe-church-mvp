import { ScheduleEvent } from '../../../domain/entities/ScheduleEvent';
import { IScheduleRepository } from '../../../domain/repositories/IScheduleRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { IAuditLogRepository } from '../../../domain/repositories/IAuditLogRepository';
import { SystemRole } from '../../../domain/entities/User';

export interface ApproveScheduleInput {
  approverId: string;
  eventId: string;
  decision: 'APPROVE' | 'REJECT';
}

const ALLOWED_MODERATOR_ROLES: SystemRole[] = ['SECRETARIADO', 'ADMIN', 'MASTER'];

export class ApproveScheduleUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly scheduleRepository: IScheduleRepository,
    private readonly auditLogRepository: IAuditLogRepository
  ) {}

  async execute(input: ApproveScheduleInput): Promise<ScheduleEvent> {
    const approver = await this.userRepository.findById(input.approverId);

    if (
      !approver ||
      approver.status !== 'ACTIVE' ||
      !ALLOWED_MODERATOR_ROLES.includes(approver.role)
    ) {
      throw new Error(
        'Acesso negado: apenas SECRETARIADO, ADMIN ou MASTER podem moderar a agenda.'
      );
    }

    const event = await this.scheduleRepository.findById(input.eventId);

    if (!event) {
      throw new Error('Solicitação de agendamento não encontrada.');
    }

    if (input.decision === 'APPROVE') {
      // Garante que nenhuma solicitação concorrente aprovada anteriormente cause choque de horário
      const overlapping = await this.scheduleRepository.findApprovedOverlapping(
        event.startDate,
        event.endDate
      );

      if (overlapping.length > 0) {
        throw new Error('Conflito de horário: já existe um evento aprovado neste período.');
      }

      event.approve(input.approverId);
    } else {
      event.reject(input.approverId);
    }

    await this.scheduleRepository.save(event);

    await this.auditLogRepository.register({
      action: input.decision === 'APPROVE' ? 'SCHEDULE_APPROVED' : 'SCHEDULE_REJECTED',
      details: `Evento "${event.title}" (${event.department}) ${
        input.decision === 'APPROVE' ? 'aprovado' : 'rejeitado'
      } por ${approver.fullName}.`,
      userId: input.approverId,
    });

    return event;
  }
}