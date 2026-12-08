import { Request, Response } from 'express';
import { RegisterFirstAccessUseCase } from '../../../application/use-cases/auth/RegisterFirstAccessUseCase';
import { AuthenticateUserUseCase } from '../../../application/use-cases/auth/AuthenticateUserUseCase';
import { JwtTokenProvider } from '../../../infrastructure/security/JwtTokenProvider';
import { SESSION_COOKIE_NAME } from '../middlewares/ensureAuthenticated';

export class AuthController {
  constructor(
    private readonly registerFirstAccessUseCase: RegisterFirstAccessUseCase,
    private readonly authenticateUserUseCase: AuthenticateUserUseCase,
    private readonly tokenProvider: JwtTokenProvider
  ) {}

  async firstAccess(req: Request, res: Response): Promise<void> {
    try {
      const { fullName, birthDate, email, password, passwordConfirmation, cargo, uncao } = req.body;

      const user = await this.registerFirstAccessUseCase.execute({
        fullName,
        birthDate: new Date(birthDate),
        email,
        password,
        passwordConfirmation,
        cargo,
        uncao,
      });

      res.status(201).json({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        cargo: user.cargo,
        uncao: user.uncao,
        status: user.status,
        internalCode: user.internalCode,
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password, captchaToken } = req.body;

      const payload = await this.authenticateUserUseCase.execute({
        email,
        password,
        captchaToken,
      });

      const token = this.tokenProvider.sign(payload);

      res.cookie(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 8 * 60 * 60 * 1000,
      });

      res.status(200).json({ user: payload });
    } catch (err: any) {
      const message = err.message || 'Erro ao autenticar.';
      const isStatusBlock =
        message.includes('análise') || message.includes('bloqueado');

      res.status(isStatusBlock ? 403 : 401).json({ error: message });
    }
  }

  async logout(_req: Request, res: Response): Promise<void> {
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    res.status(200).json({ message: 'Sessão encerrada com sucesso.' });
  }
}
