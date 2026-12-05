import bcrypt from 'bcryptjs';
import { IHashComparer } from '../../application/gateways/IHashComparer';
import { IHashGenerator } from '../../application/gateways/IHashGenerator';

export class BcryptHasher implements IHashGenerator, IHashComparer {
  constructor(private readonly saltRounds: number = 10) {}

  async hash(plaintext: string): Promise<string> {
    return bcrypt.hash(plaintext, this.saltRounds);
  }

  async compare(plaintext: string, digest: string): Promise<boolean> {
    return bcrypt.compare(plaintext, digest);
  }
}