import { randomUUID } from 'crypto';
import { IUserRepository } from '../../src/domain/repositories/IUserRepository';
import { User } from '../../src/domain/entities/User';

export class InMemoryUserRepository implements IUserRepository {
  public users: User[] = [];

  async findById(id: string): Promise<User | null> {
    return this.users.find((u) => u.id === id) || null;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find((u) => u.email === email) || null;
  }

  async countActiveUsers(): Promise<number> {
    return this.users.filter((u) => u.status === 'ACTIVE').length;
  }

  async save(user: User): Promise<void> {
    const userWithId = user.id
      ? user
      : User.restore({
          id: randomUUID(),
          internalCode: user.internalCode,
          fullName: user.fullName,
          birthDate: user.birthDate,
          email: user.email,
          password: user.password,
          cargo: user.cargo,
          uncao: user.uncao,
          role: user.role,
          status: user.status,
        });

    const index = this.users.findIndex((u) => u.id === userWithId.id);
    if (index >= 0) {
      this.users[index] = userWithId;
    } else {
      this.users.push(userWithId);
    }
  }
}