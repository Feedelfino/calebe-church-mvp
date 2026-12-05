import { NextFunction, Request, Response } from 'express';
import { SystemRole } from '../../../domain/entities/User';

export function ensureRole(allowedRoles: SystemRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Sessão não autenticada.' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: 'Acesso negado: você não possui permissão para acessar este recurso.',
      });
      return;
    }

    next();
  };
}