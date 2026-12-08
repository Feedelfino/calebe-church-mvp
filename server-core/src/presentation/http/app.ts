import express, { Express } from 'express';
import cookieParser from 'cookie-parser';
import { IUserRepository } from '../../domain/repositories/IUserRepository';
import { IAuditLogRepository } from '../../domain/repositories/IAuditLogRepository';
import { IScheduleRepository } from '../../domain/repositories/IScheduleRepository';
import { IPastoralRepository } from '../../domain/repositories/IPastoralRepository';
import { ISermonRepository } from '../../domain/repositories/ISermonRepository';
import { ICaptchaVerifier } from '../../application/gateways/ICaptchaVerifier';
import { IHashGenerator } from '../../application/gateways/IHashGenerator';
import { IHashComparer } from '../../application/gateways/IHashComparer';
import { ISymmetricEncryptor } from '../../application/gateways/ISymmetricEncryptor';
import { JwtTokenProvider } from '../../infrastructure/security/JwtTokenProvider';
import { RegisterFirstAccessUseCase } from '../../application/use-cases/auth/RegisterFirstAccessUseCase';
import { AuthenticateUserUseCase } from '../../application/use-cases/auth/AuthenticateUserUseCase';
import { ApproveUserUseCase } from '../../application/use-cases/auth/ApproveUserUseCase';
import { RequestScheduleUseCase } from '../../application/use-cases/schedule/RequestScheduleUseCase';
import { ApproveScheduleUseCase } from '../../application/use-cases/schedule/ApproveScheduleUseCase';
import { CreatePastoralRecordUseCase } from '../../application/use-cases/pastoral/CreatePastoralRecordUseCase';
import { ListPastoralRecordsUseCase } from '../../application/use-cases/pastoral/ListPastoralRecordsUseCase';
import { CreateSermonUseCase } from '../../application/use-cases/sermons/CreateSermonUseCase';
import { AuthController } from './controllers/AuthController';
import { MasterController } from './controllers/MasterController';
import { ScheduleController } from './controllers/ScheduleController';
import { PastoralController } from './controllers/PastoralController';
import { SermonController } from './controllers/SermonController';
import { createAuthRoutes } from './routes/auth.routes';
import { createMasterRoutes } from './routes/master.routes';
import { createScheduleRoutes } from './routes/schedule.routes';
import { createPastoralRoutes } from './routes/pastoral.routes';
import { createSermonRoutes } from './routes/sermon.routes';

export interface AppDependencies {
  userRepository: IUserRepository;
  auditLogRepository: IAuditLogRepository;
  scheduleRepository?: IScheduleRepository;
  pastoralRepository?: IPastoralRepository;
  encryptor?: ISymmetricEncryptor;
  sermonRepository?: ISermonRepository;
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

  if (deps.pastoralRepository && deps.encryptor) {
    const createPastoralRecordUseCase = new CreatePastoralRecordUseCase(
      deps.userRepository,
      deps.pastoralRepository,
      deps.encryptor
    );
    const listPastoralRecordsUseCase = new ListPastoralRecordsUseCase(
      deps.userRepository,
      deps.pastoralRepository,
      deps.encryptor
    );
    const pastoralController = new PastoralController(
      createPastoralRecordUseCase,
      listPastoralRecordsUseCase
    );

    app.use('/api/pastoral', createPastoralRoutes(pastoralController, deps.tokenProvider));
  }

  if (deps.sermonRepository) {
    const createSermonUseCase = new CreateSermonUseCase(
      deps.userRepository,
      deps.sermonRepository
    );
    const sermonController = new SermonController(createSermonUseCase);

    app.use('/api/sermons', createSermonRoutes(sermonController, deps.tokenProvider));
  }

  return app;
}