import { User } from '../../../domain/entities/User';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { Password } from '../../../domain/value-objects/Password';
import { IHashGenerator } from '../../gateways/IHashGenerator';

export interface RegisterFirstAccessInput {
  fullName: string;
  birthDate: Date;
  email: string;
  password: string;
  passwordConfirmation: string;
  cargo?: string;
  uncao?: string;
}

export class RegisterFirstAccessUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly hashGenerator: IHashGenerator
  ) {}

  async execute(input: RegisterFirstAccessInput): Promise<User> {
    if (input.password !== input.passwordConfirmation) {
      throw new Error('A senha e a confirmação de senha não coincidem.');
    }

    const normalizedEmail = input.email.trim().toLowerCase();
    const existingUser = await this.userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new Error('Já existe um cadastro registrado com este e-mail.');
    }

    // 1. Valida as regras de senha forte no domínio
    Password.create(input.password);

    // 2. Gera o hash criptográfico irreversível antes de salvar
    const passwordHash = await this.hashGenerator.hash(input.password);

    const user = User.registerFirstAccess({
      fullName: input.fullName,
      birthDate: input.birthDate,
      email: normalizedEmail,
      password: Password.fromHash(passwordHash),
      cargo: input.cargo,
      uncao: input.uncao,
    });

    await this.userRepository.save(user);

    return user;
  }
}