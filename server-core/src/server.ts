import { createApp } from './presentation/http/app';
import { PrismaUserRepository } from './infrastructure/database/repositories/PrismaUserRepository';
import { PrismaAuditLogRepository } from './infrastructure/database/repositories/PrismaAuditLogRepository';
import { PrismaScheduleRepository } from './infrastructure/database/repositories/PrismaScheduleRepository';
import { PrismaPastoralRepository } from './infrastructure/database/repositories/PrismaPastoralRepository';
import { PrismaSermonRepository } from './infrastructure/database/repositories/PrismaSermonRepository';
import { PrismaTransactionRepository } from './infrastructure/database/repositories/PrismaTransactionRepository';
import { HttpReceiptOcrGateway } from './infrastructure/gateways/HttpReceiptOcrGateway';
import { BcryptHasher } from './infrastructure/security/BcryptHasher';
import { JwtTokenProvider } from './infrastructure/security/JwtTokenProvider';
import { Aes256Encryptor } from './infrastructure/security/Aes256Encryptor';
import { ICaptchaVerifier } from './application/gateways/ICaptchaVerifier';

class EnvCaptchaVerifier implements ICaptchaVerifier {
  async verify(token: string): Promise<boolean> {
    return Boolean(token && token.trim().length > 0);
  }
}

const jwtSecret = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const encryptionKey =
  process.env.ENCRYPTION_KEY ||
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const analyticsUrl = process.env.ANALYTICS_SERVICE_URL || 'http://localhost:8000';
const port = Number(process.env.PORT) || 3333;

const app = createApp({
  userRepository: new PrismaUserRepository(),
  auditLogRepository: new PrismaAuditLogRepository(),
  scheduleRepository: new PrismaScheduleRepository(),
  pastoralRepository: new PrismaPastoralRepository(),
  encryptor: new Aes256Encryptor(encryptionKey),
  sermonRepository: new PrismaSermonRepository(),
  transactionRepository: new PrismaTransactionRepository(),
  ocrGateway: new HttpReceiptOcrGateway(analyticsUrl),
  hasher: new BcryptHasher(),
  tokenProvider: new JwtTokenProvider(jwtSecret),
  captchaVerifier: new EnvCaptchaVerifier(),
});

app.listen(port, () => {
  console.log(`[Calebe Church ERP - Core API] Servidor rodando na porta ${port}`);
});