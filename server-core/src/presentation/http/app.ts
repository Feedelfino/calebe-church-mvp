import express, { Express } from 'express';
import cookieParser from 'cookie-parser';
import { IUserRepository } from '../../domain/repositories/IUserRepository';
import { IAuditLogRepository } from '../../domain/repositories/IAuditLogRepository';
import { IScheduleRepository } from '../../domain/repositories/IScheduleRepository';
import { ICaptchaVerifier } from '../../application/gateways/ICaptchaVerifier';
import { IHashGenerator } from '../../application/gateways/IHashGenerator';
import { IHashComparer } from '../../application/gateways/IHashComparer';
import { JwtTokenProvider } from '../../infrastructure/security/JwtTokenProvider';
import { RegisterFirstAccessUseCase } from '../../application/use-cases/auth/RegisterFirstAccessUseCase';
import { AuthenticateUserUseCase } from '../../application/use-cases/auth/AuthenticateUserUseCase';
import { ApproveUserUseCase } from '../../application/use-cases/auth/ApproveUserUseCase';
import { RequestScheduleUseCase } from '../../application/use-cases/schedule/RequestScheduleUseCase';
import { ApproveScheduleUseCase } from '../../application/use-cases/schedule/ApproveScheduleUseCase';
import { AuthController } from './controllers/AuthController';
import { MasterController } from './controllers/MasterController';
import { ScheduleController } from './controllers/ScheduleController';
import { createAuthRoutes } from './routes/auth.routes';
import { createMasterRoutes } from './routes/master.routes';
import { createScheduleRoutes } from './routes/schedule.routes';

export interface AppDependencies {
  userRepository: IUserRepository;
  auditLogRepository: IAuditLogRepository;
  scheduleRepository?: IScheduleRepository;
  hasher: IHashGenerator & IHashComparer;
  tokenProvider: JwtTokenProvider;
  captchaVerifier: ICaptchaVerifier;
}

export function createApp(deps: AppDependencies): Express {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());

  const registerFirstAccessUseCase = new RegisterFirstAccessUseCase(
    deps.userRepository,
    deps.hasher
  );
  const authenticateUserUseCase = new AuthenticateUserUseCase(
    deps.userRepository,
    deps.captchaVerifier,
    deps.hasher
  );
  const approveUserUseCase = new ApproveUserUseCase(
    deps.userRepository,
    deps.auditLogRepository
  );

  const authController = new AuthController(
    registerFirstAccessUseCase,
    authenticateUserUseCase,
    deps.tokenProvider
  );
  const masterController = new MasterController(approveUserUseCase);

  app.use('/api/auth', createAuthRoutes(authController));
  app.use('/api/master', createMasterRoutes(masterController, deps.tokenProvider));

  if (deps.scheduleRepository) {
    const requestScheduleUseCase = new RequestScheduleUseCase(
      deps.userRepository,
      deps.scheduleRepository
    );
    const approveScheduleUseCase = new ApproveScheduleUseCase(
      deps.userRepository,
      deps.scheduleRepository,
      deps.auditLogRepository
    );
    const scheduleController = new ScheduleController(
      requestScheduleUseCase,
      approveScheduleUseCase
    );

    app.use('/api/schedules', createScheduleRoutes(scheduleController, deps.tokenProvider));
  }

  return app;
}