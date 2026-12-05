import { NextFunction, Request, Response } from 'express';
import { JwtTokenProvider } from '../../../infrastructure/security/JwtTokenProvider';

export const SESSION_COOKIE_NAME = 'calebe_session';

export function ensureAuthenticated(tokenProvider: JwtTokenProvider) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const token = req.cookies?.[SESSION_COOKIE_NAME];

    if (!token) {
      res.status(401).json({ error: 'Sessão não autenticada.' });
      return;
    }

    try {
      const payload = tokenProvider.verify(token);
      req.user = payload;
      next();
    } catch {
      res.status(401).json({ error: 'Sessão inválida ou expirada.' });
    }
  };
}