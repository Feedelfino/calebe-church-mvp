import { User } from '../entities/User';

export interface IUserRepository {
  findById(id: string): Promise<User | null >;
  findByEmail(email: string): Promise<User | null >;
  countActiveUsers(): Promise<number>;
  save(user: User): Promise<void>;
}