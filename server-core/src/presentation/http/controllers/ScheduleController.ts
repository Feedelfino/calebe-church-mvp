import { Request, Response } from 'express';
import { RequestScheduleUseCase } from '../../../application/use-cases/schedule/RequestScheduleUseCase';
import { ApproveScheduleUseCase } from '../../../application/use-cases/schedule/ApproveScheduleUseCase';

export class ScheduleController {
  constructor(
    private readonly requestScheduleUseCase: RequestScheduleUseCase,
    private readonly approveScheduleUseCase: ApproveScheduleUseCase
  ) {}

  async requestSchedule(req: Request, res: Response): Promise<void> {
    try {
      const requesterId = req.user?.userId;
      if (!requesterId) {
        res.status(401).json({ error: 'Sessão não autenticada.' });
        return;
      }

      const { title, description, startDate, endDate, department } = req.body;

      const event = await this.requestScheduleUseCase.execute({
        requesterId,
        title,
        description,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        department,
      });

      res.status(201).json({
        id: event.id,
        title: event.title,
        description: event.description,
        startDate: event.startDate,
        endDate: event.endDate,
        department: event.department,
        status: event.status,
        requesterId: event.requesterId,
      });
    } catch (err: any) {
      const message = err.message || 'Erro ao solicitar agendamento.';
      const statusCode = message.includes('Conflito de horário') ? 409 : 400;
      res.status(statusCode).json({ error: message });
    }
  }

  async moderateSchedule(req: Request, res: Response): Promise<void> {
    try {
      const approverId = req.user?.userId;
      const eventId = String(req.params.id);
      const { decision } = req.body;

      if (!approverId) {
        res.status(401).json({ error: 'Sessão não autenticada.' });
        return;
      }

      const event = await this.approveScheduleUseCase.execute({
        approverId,
        eventId,
        decision,
      });

      res.status(200).json({
        id: event.id,
        title: event.title,
        status: event.status,
        approverId: event.approverId,
      });
    } catch (err: any) {
      const message = err.message || 'Erro ao moderar agendamento.';
      const statusCode = message.includes('Acesso negado')
        ? 403
        : message.includes('não encontrada')
        ? 404
        : message.includes('Conflito de horário')
        ? 409
        : 400;

      res.status(statusCode).json({ error: message });
    }
  }
}
