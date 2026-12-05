import { User } from '../../../domain/entities/User';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { Password } from '../../../domain/value-objects/Password';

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
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(input: RegisterFirstAccessInput): Promise<User> {
    if (input.password !== input.passwordConfirmation) {
      throw new Error('A senha e a confirmação de senha não coincidem.');
    }

    const existingUser = await this.userRepository.findByEmail(input.email);
    if (existingUser) {
      throw new Error('Já existe um cadastro registrado com este e-mail.');
    }

    const strongPassword = Password.create(input.password);

    const user = User.registerFirstAccess({
      fullName: input.fullName,
      birthDate: input.birthDate,
      email: input.email,
      password: strongPassword,
      cargo: input.cargo,
      uncao: input.uncao,
    });

    await this.userRepository.save(user);

    return user;
  }
}
