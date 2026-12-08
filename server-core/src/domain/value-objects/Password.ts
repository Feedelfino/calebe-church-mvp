export class Password {
  private constructor(private readonly value: string) {}

  public static create(rawPassword: string): Password {
    if (rawPassword.length < 8) {
      throw new Error('A senha deve ter no mínimo 8 caracteres.');
    }
    if (!/[A-Z]/.test(rawPassword)) {
      throw new Error('A senha deve conter pelo menos uma letra maiúscula.');
    }
    if (!/[0-9]/.test(rawPassword)) {
      throw new Error('A senha deve conter pelo menos um número.');
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(rawPassword)) {
      throw new Error('A senha deve conter pelo menos um caractere especial.');
    }

    return new Password(rawPassword);
  }
  
  public static fromHash(hashedValue: string): Password {
    if (!hashedValue || hashedValue.trim().length === 0) {
      throw new Error('Hash de senha inválido.');
    }
    return new Password(hashedValue);
  }

  public getValue(): string {
    return this.value;
  }
}