import { createApp } from './presentation/http/app';
import { PrismaUserRepository } from './infrastructure/database/repositories/PrismaUserRepository';
import { PrismaAuditLogRepository } from './infrastructure/database/repositories/PrismaAuditLogRepository';
import { PrismaScheduleRepository } from './infrastructure/database/repositories/PrismaScheduleRepository';
import { BcryptHasher } from './infrastructure/security/BcryptHasher';
import { JwtTokenProvider } from './infrastructure/security/JwtTokenProvider';
import { ICaptchaVerifier } from './application/gateways/ICaptchaVerifier';

// Implementação temporária para ambiente local até plugarmos Cloudflare Turnstile / reCAPTCHA
class EnvCaptchaVerifier implements ICaptchaVerifier {
  async verify(token: string): Promise<boolean> {
    return Boolean(token && token.trim().length > 0);
  }
}

const jwtSecret = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const port = Number(process.env.PORT) || 3333;

const app = createApp({
  userRepository: new PrismaUserRepository(),
  auditLogRepository: new PrismaAuditLogRepository(),
  scheduleRepository: new PrismaScheduleRepository(),
  hasher: new BcryptHasher(),
  tokenProvider: new JwtTokenProvider(jwtSecret),
  captchaVerifier: new EnvCaptchaVerifier(),
});

app.listen(port, () => {
  console.log(`[Calebe Church ERP - Core API] Servidor rodando na porta ${port}`);
});
