import { Request, Response, NextFunction } from 'express';
import { JwtTokenProvider } from '../../src/infrastructure/security/JwtTokenProvider';
import { ensureAuthenticated } from '../../src/presentation/http/middlewares/ensureAuthenticated';
import { ensureRole } from '../../src/presentation/http/middlewares/ensureRole';

describe('Middlewares HTTP de Autenticação e RBAC', () => {
  const secret = 'calebe-church-test-secret';
  const jwtProvider = new JwtTokenProvider(secret, '1h');

  const mockResponse = () => {
    const res = {} as Response;
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
  };

  it('deve bloquear com HTTP 401 se o Cookie HttpOnly não estiver presente', () => {
    const req = { cookies: {} } as Request;
    const res = mockResponse();
    const next: NextFunction = jest.fn();

    const middleware = ensureAuthenticated(jwtProvider);
    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Sessão não autenticada.' });
    expect(next).not.toHaveBeenCalled();
  });

  it('deve autenticar e anexar req.user quando o Cookie HttpOnly contiver um JWT válido', () => {
    const token = jwtProvider.sign({
      userId: 'user-1',
      internalCode: 'CCB-001',
      fullName: 'Felipe Delfino',
      role: 'MASTER',
    });

    const req = {
      cookies: { calebe_session: token },
    } as unknown as Request;
    const res = mockResponse();
    const next: NextFunction = jest.fn();

    const middleware = ensureAuthenticated(jwtProvider);
    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toEqual({
      userId: 'user-1',
      internalCode: 'CCB-001',
      fullName: 'Felipe Delfino',
      role: 'MASTER',
    });
  });

  it('deve bloquear com HTTP 403 Forbidden se o cargo do usuário não estiver na lista permitida', () => {
    const req = {
      user: {
        userId: 'user-2',
        internalCode: 'CCB-002',
        fullName: 'João Membro',
        role: 'OFICIAIS',
      },
    } as unknown as Request;
    const res = mockResponse();
    const next: NextFunction = jest.fn();

    const middleware = ensureRole(['MASTER', 'ADMIN']);
    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Acesso negado: você não possui permissão para acessar este recurso.',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('deve permitir o avanço (next) quando o cargo do usuário estiver autorizado', () => {
    const req = {
      user: {
        userId: 'user-1',
        internalCode: 'CCB-001',
        fullName: 'Felipe Delfino',
        role: 'MASTER',
      },
    } as unknown as Request;
    const res = mockResponse();
    const next: NextFunction = jest.fn();

    const middleware = ensureRole(['MASTER', 'FINANCEIRO']);
    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });
});