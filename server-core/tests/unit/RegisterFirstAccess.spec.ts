import { RegisterFirstAccessUseCase } from '../../src/application/use-cases/auth/RegisterFirstAccessUseCase';
import { IHashGenerator } from '../../src/application/gateways/IHashGenerator';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';

class FakeHashGenerator implements IHashGenerator {
  async hash(plaintext: string): Promise<string> {
    return `hashed_${plaintext}`;
  }
}

describe('Fluxo de Primeiro Acesso (RegisterFirstAccessUseCase)', () => {
  let userRepository: InMemoryUserRepository;
  let hashGenerator: FakeHashGenerator;
  let sut: RegisterFirstAccessUseCase;

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    hashGenerator = new FakeHashGenerator();
    sut = new RegisterFirstAccessUseCase(userRepository, hashGenerator);
  });

  it('deve registrar uma solicitação de primeiro acesso válida com status PENDING, senha em hash e sem código interno', async () => {
    const result = await sut.execute({
      fullName: 'João Silva',
      birthDate: new Date('1995-05-10'),
      email: 'joao@calebechurch.com',
      password: 'Senha@123',
      passwordConfirmation: 'Senha@123',
      cargo: 'Tesoureiro',
      uncao: undefined,
    });

    expect(result.status).toBe('PENDING');
    expect(result.internalCode).toBeNull();
    expect(result.password.getValue()).toBe('hashed_Senha@123');
    expect(userRepository.users).toHaveLength(1);
  });

  it('deve permitir registrar quando o usuário informar tanto Cargo quanto Unção', async () => {
    const result = await sut.execute({
      fullName: 'Carlos Mendes',
      birthDate: new Date('1988-03-22'),
      email: 'carlos@calebechurch.com',
      password: 'Forte#2026',
      passwordConfirmation: 'Forte#2026',
      cargo: 'Líder de Louvor',
      uncao: 'Presbítero',
    });

    expect(result.cargo).toBe('Líder de Louvor');
    expect(result.uncao).toBe('Presbítero');
  });

  it('deve bloquear o cadastro se nem Cargo nem Unção forem informados', async () => {
    await expect(
      sut.execute({
        fullName: 'Maria Souza',
        birthDate: new Date('1999-08-15'),
        email: 'maria@calebechurch.com',
        password: 'Senha@123',
        passwordConfirmation: 'Senha@123',
      })
    ).rejects.toThrow('É obrigatório informar pelo menos o Cargo ou a Unção.');
  });

  it('deve rejeitar senhas fracas (menos de 8 caracteres, sem maiúscula, número ou especial)', async () => {
    const weakPasswords = ['1234567', 'senha123!', 'Senha1234', 'Senha@abc'];

    for (const weakPassword of weakPasswords) {
      await expect(
        sut.execute({
          fullName: 'Teste Senha',
          birthDate: new Date('1990-01-01'),
          email: `teste_${weakPassword}@calebechurch.com`,
          password: weakPassword,
          passwordConfirmation: weakPassword,
          cargo: 'Secretariado',
        })
      ).rejects.toThrow();
    }
  });

  it('deve rejeitar se a senha e a confirmação de senha forem diferentes', async () => {
    await expect(
      sut.execute({
        fullName: 'Ana Paula',
        birthDate: new Date('1992-11-30'),
        email: 'ana@calebechurch.com',
        password: 'Senha@123',
        passwordConfirmation: 'Senha@999',
        uncao: 'Diaconisa',
      })
    ).rejects.toThrow('A senha e a confirmação de senha não coincidem.');
  });
});