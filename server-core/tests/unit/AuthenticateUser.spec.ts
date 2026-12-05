import { AuthenticateUserUseCase } from '../../src/application/use-cases/auth/AuthenticateUserUseCase';
import { ICaptchaVerifier } from '../../src/application/gateways/ICaptchaVerifier';
import { IHashComparer } from '../../src/application/gateways/IHashComparer';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';
import { User, UserStatus } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';

class FakeCaptchaVerifier implements ICaptchaVerifier {
  public shouldPass = true;

  async verify(token: string): Promise<boolean> {
    if (!token) return false;
    return this.shouldPass;
  }
}

class FakeHashComparer implements IHashComparer {
  async compare(plaintext: string, digest: string): Promise<boolean> {
    return plaintext === digest;
  }
}

describe('Autenticação Blindada (AuthenticateUserUseCase)', () => {
  let userRepository: InMemoryUserRepository;
  let captchaVerifier: FakeCaptchaVerifier;
  let hashComparer: FakeHashComparer;
  let sut: AuthenticateUserUseCase;

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    captchaVerifier = new FakeCaptchaVerifier();
    hashComparer = new FakeHashComparer();
    sut = new AuthenticateUserUseCase(userRepository, captchaVerifier, hashComparer);
  });

  const createSampleUser = (status: UserStatus): User => {
    return User.restore({
      id: 'user-123',
      internalCode: status === 'ACTIVE' ? 'CCB-001' : null,
      fullName: 'Felipe Delfino',
      birthDate: new Date('1995-05-10'),
      email: 'felipe@calebechurch.com',
      password: Password.create('Senha@123'),
      cargo: 'TI',
      role: 'MASTER',
      status,
    });
  };

  it('deve autenticar um usuário ativo com CAPTCHA e senha válidos, retornando apenas o payload seguro', async () => {
    const activeUser = createSampleUser('ACTIVE');
    await userRepository.save(activeUser);

    const result = await sut.execute({
      email: 'felipe@calebechurch.com',
      password: 'Senha@123',
      captchaToken: 'valid-captcha-token',
    });

    expect(result).toEqual({
      userId: 'user-123',
      internalCode: 'CCB-001',
      fullName: 'Felipe Delfino',
      role: 'MASTER',
    });
    expect(result).not.toHaveProperty('password');
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('deve rejeitar o login imediatamente se o desafio CAPTCHA falhar', async () => {
    captchaVerifier.shouldPass = false;
    const activeUser = createSampleUser('ACTIVE');
    await userRepository.save(activeUser);

    await expect(
      sut.execute({
        email: 'felipe@calebechurch.com',
        password: 'Senha@123',
        captchaToken: 'invalid-token',
      })
    ).rejects.toThrow('Falha na verificação CAPTCHA. Prove que você não é um robô.');
  });

  it('deve lançar erro genérico de credenciais se o e-mail não existir ou a senha estiver incorreta', async () => {
    const activeUser = createSampleUser('ACTIVE');
    await userRepository.save(activeUser);

    await expect(
      sut.execute({
        email: 'naoexiste@calebechurch.com',
        password: 'Senha@123',
        captchaToken: 'valid-captcha-token',
      })
    ).rejects.toThrow('E-mail ou senha inválidos.');

    await expect(
      sut.execute({
        email: 'felipe@calebechurch.com',
        password: 'SenhaErrada@999',
        captchaToken: 'valid-captcha-token',
      })
    ).rejects.toThrow('E-mail ou senha inválidos.');
  });

  it('deve bloquear o login se o usuário estiver com status PENDING', async () => {
    const pendingUser = createSampleUser('PENDING');
    await userRepository.save(pendingUser);

    await expect(
      sut.execute({
        email: 'felipe@calebechurch.com',
        password: 'Senha@123',
        captchaToken: 'valid-captcha-token',
      })
    ).rejects.toThrow('Seu cadastro está em análise pela equipe de administração/TI.');
  });

  it('deve bloquear o login se o usuário estiver com status BLOCKED', async () => {
    const blockedUser = createSampleUser('BLOCKED');
    await userRepository.save(blockedUser);

    await expect(
      sut.execute({
        email: 'felipe@calebechurch.com',
        password: 'Senha@123',
        captchaToken: 'valid-captcha-token',
      })
    ).rejects.toThrow('Acesso bloqueado. Procure a equipe Master/TI.');
  });
});
