import { Sermon } from '../entities/Sermon';

export interface ISermonRepository {
  save(sermon: Sermon): Promise<void>;
  findByAuthor(authorId: string): Promise<Sermon[]>;
}