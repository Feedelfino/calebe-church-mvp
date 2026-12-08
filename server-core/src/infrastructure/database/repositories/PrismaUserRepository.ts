import { prisma } from '../prisma/prismaClient';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { User, SystemRole, UserStatus } from '../../../domain/entities/User';
import { Password } from '../../../domain/value-objects/Password';

export class PrismaUserRepository implements IUserRepository {
  // Converte o registro cru do PostgreSQL na entidade rica do nosso Domínio
  private toDomain(raw: {
    id: string;
    internalCode: string | null;
    fullName: string;
    birthDate: Date;
    email: string;
    passwordHash: string;
    cargo: string | null;
    uncao: string | null;
    role: string;
    status: string;
  }): User {
    return User.restore({
      id: raw.id,
      internalCode: raw.internalCode,
      fullName: raw.fullName,
      birthDate: raw.birthDate,
      email: raw.email,
      // Usamos fromHash para reconstruir o Value Object sem revalidar regra de senha pura
      password: Password.fromHash(raw.passwordHash),
      cargo: raw.cargo ?? undefined,
      uncao: raw.uncao ?? undefined,
      role: raw.role as SystemRole,
      status: raw.status as UserStatus,
    });
  }

  async findById(id: string): Promise<User | null> {
    const raw = await prisma.user.findUnique({ where: { id } });
    return raw ? this.toDomain(raw) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const raw = await prisma.user.findUnique({ where: { email } });
    return raw ? this.toDomain(raw) : null;
  }

  async countActiveUsers(): Promise<number> {
    return prisma.user.count({ where: { status: 'ACTIVE' } });
  }

  // Upsert garante criação no Primeiro Acesso e atualização na Aprovação Master pelo mesmo método
  async save(user: User): Promise<void> {
    const data = {
      internalCode: user.internalCode,
      fullName: user.fullName,
      birthDate: user.birthDate,
      email: user.email,
      passwordHash: user.password.getValue(),
      cargo: user.cargo ?? null,
      uncao: user.uncao ?? null,
      role: user.role,
      status: user.status,
    };

    if (user.id) {
      await prisma.user.upsert({
        where: { id: user.id },
        update: data,
        create: { id: user.id, ...data },
      });
      return;
    }

    await prisma.user.create({ data });
  }
}