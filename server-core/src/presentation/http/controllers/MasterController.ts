import { Request, Response } from 'express';
import { ApproveUserUseCase } from '../../../application/use-cases/auth/ApproveUserUseCase';

export class MasterController {
  constructor(private readonly approveUserUseCase: ApproveUserUseCase) {}

  async approveUser(req: Request, res: Response): Promise<void> {
    try {
      const approverId = req.user?.userId;
      const targetUserId = String(req.params.id);
      const { assignedRole } = req.body;

      if (!approverId) {
        res.status(401).json({ error: 'Sessão não autenticada.' });
        return;
      }

      const approvedUser = await this.approveUserUseCase.execute({
        approverId,
        targetUserId,
        assignedRole,
      });

      res.status(200).json({
        id: approvedUser.id,
        internalCode: approvedUser.internalCode,
        fullName: approvedUser.fullName,
        email: approvedUser.email,
        role: approvedUser.role,
        status: approvedUser.status,
      });
    } catch (err: any) {
      const message = err.message || 'Erro ao aprovar usuário.';
      const statusCode = message.includes('Acesso negado')
        ? 403
        : message.includes('não encontrado')
        ? 404
        : 400;

      res.status(statusCode).json({ error: message });
    }
  }
}
