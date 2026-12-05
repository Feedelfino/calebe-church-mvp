import jwt, { SignOptions } from 'jsonwebtoken';
import { SystemRole } from '../../domain/entities/User';

export interface TokenPayload {
  userId: string;
  internalCode: string | null;
  fullName: string;
  role: SystemRole;
}

export class JwtTokenProvider {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: SignOptions['expiresIn'] = '8h'
  ) {}

  sign(payload: TokenPayload): string {
    return jwt.sign(payload, this.secret, { expiresIn: this.expiresIn });
  }

  verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret) as TokenPayload;
      return {
        userId: decoded.userId,
        internalCode: decoded.internalCode,
        fullName: decoded.fullName,
        role: decoded.role,
      };
    } catch {
      throw new Error('Token de sessão inválido ou expirado.');
    }
  }
}