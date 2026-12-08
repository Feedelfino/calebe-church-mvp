import { Request, Response } from 'express';
import { CreatePastoralRecordUseCase } from '../../../application/use-cases/pastoral/CreatePastoralRecordUseCase';
import { ListPastoralRecordsUseCase } from '../../../application/use-cases/pastoral/ListPastoralRecordsUseCase';

export class PastoralController {
  constructor(
    private readonly createPastoralRecordUseCase: CreatePastoralRecordUseCase,
    private readonly listPastoralRecordsUseCase: ListPastoralRecordsUseCase
  ) {}

  async create(req: Request, res: Response): Promise<Response> {
    try {
      const leaderId = req.user?.userId;
      if (!leaderId) {
        return res.status(401).json({ error: 'Usuário não autenticado.' });
      }

      const { memberName, category, summary, date } = req.body;

      const note = await this.createPastoralRecordUseCase.execute({
        leaderId,
        memberName,
        category,
        summary,
        date: new Date(date),
      });

      // Retorna os metadados do registro sem expor o texto criptografado
      return res.status(201).json({
        id: note.id,
        memberName: note.memberName,
        category: note.category,
        date: note.date,
        leaderId: note.leaderId,
        createdAt: note.createdAt,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro inesperado.';
      const status = message.startsWith('Acesso negado') ? 403 : 400;
      return res.status(status).json({ error: message });
    }
  }

  async list(req: Request, res: Response): Promise<Response> {
    try {
      const requesterId = req.user?.userId;
      if (!requesterId) {
        return res.status(401).json({ error: 'Usuário não autenticado.' });
      }

      const records = await this.listPastoralRecordsUseCase.execute({ requesterId });

      return res.status(200).json(records);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro inesperado.';
      const status = message.startsWith('Acesso negado') ? 403 : 400;
      return res.status(status).json({ error: message });
    }
  }
}