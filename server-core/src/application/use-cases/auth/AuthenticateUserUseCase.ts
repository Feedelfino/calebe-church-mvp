import { SystemRole } from '../../../domain/entities/User';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { ICaptchaVerifier } from '../../gateways/ICaptchaVerifier';
import { IHashComparer } from '../../gateways/IHashComparer';

export interface AuthenticateUserInput {
  email: string;
  password: string;
  captchaToken: string;
}

export interface AuthenticateUserOutput {
  userId: string;
  internalCode: string | null;
  fullName: string;
  role: SystemRole;
}

export class AuthenticateUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly captchaVerifier: ICaptchaVerifier,
    private readonly hashComparer: IHashComparer
  ) {}

  async execute(input: AuthenticateUserInput): Promise<AuthenticateUserOutput> {
    const isHuman = await this.captchaVerifier.verify(input.captchaToken);
    if (!isHuman) {
      throw new Error('Falha na verificação CAPTCHA. Prove que você não é um robô.');
    }

    const user = await this.userRepository.findByEmail(input.email);
    if (!user) {
      throw new Error('E-mail ou senha inválidos.');
    }

    const isPasswordValid = await this.hashComparer.compare(
      input.password,
      user.password.getValue()
    );
    if (!isPasswordValid) {
      throw new Error('E-mail ou senha inválidos.');
    }

    if (user.status === 'PENDING') {
      throw new Error('Seu cadastro está em análise pela equipe de administração/TI.');
    }

    if (user.status === 'BLOCKED') {
      throw new Error('Acesso bloqueado. Procure a equipe Master/TI.');
    }

    if (!user.id) {
      throw new Error('Erro interno: usuário autenticado sem identificador.');
    }

    return {
      userId: user.id,
      internalCode: user.internalCode,
      fullName: user.fullName,
      role: user.role,
    };
  }
}