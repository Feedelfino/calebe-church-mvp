import { Request, Response } from 'express';
import { CreateSermonUseCase } from '../../../application/use-cases/sermons/CreateSermonUseCase';

export class SermonController {
  constructor(private readonly createSermonUseCase: CreateSermonUseCase) {}

  async create(req: Request, res: Response): Promise<Response> {
    try {
      const authorId = req.user?.userId;
      if (!authorId) {
        return res.status(401).json({ error: 'Usuário não autenticado.' });
      }

      const { eventHeader, title, sections } = req.body;

      const sermon = await this.createSermonUseCase.execute({
        authorId,
        eventHeader,
        title,
        sections,
      });

      return res.status(201).json({
        id: sermon.id,
        eventHeader: sermon.eventHeader,
        title: sermon.title,
        sections: sermon.sections,
        authorId: sermon.authorId,
        authorInternalCode: sermon.authorInternalCode,
        createdAt: sermon.createdAt,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro inesperado.';
      return res.status(400).json({ error: message });
    }
  }
}