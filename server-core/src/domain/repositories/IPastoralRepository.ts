import { PastoralNote } from '../entities/PastoralNote';

export interface IPastoralRepository {
  save(note: PastoralNote): Promise<void>;
  findAll(): Promise<PastoralNote[]>;
}