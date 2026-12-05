import { TokenPayload } from '../../../infrastructure/security/JwtTokenProvider';

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}