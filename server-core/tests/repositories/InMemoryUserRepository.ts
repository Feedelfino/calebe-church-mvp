import { IUserRepository } from '../../src/domain/repositories/IUserRepository';
import { User } from '../../src/domain/entities/User';

export class InMemoryUserRepository implements IUserRepository {
  public users: User[] = [];

  async findById(id: string): Promise<User | null > {
    return this.users.find((u) => u.id === id) || null;
  }

  async findByEmail(email: string): Promise<User | null > {
    return this.users.find((u) => u.email === email) || null;
  }

  async countActiveUsers(): Promise<number> {
    return this.users.filter((u) => u.status === 'ACTIVE').length;
  }

  async save(user: User): Promise<void> {
    const index = this.users.findIndex((u) => u.id === user.id && user.id !== undefined);
    if (index >= 0) {
      this.users[index] = user;
    } else {
      this.users.push(user);
    }
  }
}