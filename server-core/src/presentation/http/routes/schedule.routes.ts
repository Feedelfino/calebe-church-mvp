import { Router } from 'express';
import { JwtTokenProvider } from '../../../infrastructure/security/JwtTokenProvider';
import { ScheduleController } from '../controllers/ScheduleController';
import { ensureAuthenticated } from '../middlewares/ensureAuthenticated';
import { ensureRole } from '../middlewares/ensureRole';

export function createScheduleRoutes(
  scheduleController: ScheduleController,
  tokenProvider: JwtTokenProvider
): Router {
  const router = Router();

  // Qualquer membro autenticado com cargo ministerial/administrativo pode solicitar horário
  router.post(
    '/',
    ensureAuthenticated(tokenProvider),
    ensureRole(['MASTER', 'ADMIN', 'SECRETARIADO', 'OFICIAIS', 'LOUVOR']),
    (req, res) => scheduleController.requestSchedule(req, res)
  );

  // Apenas Secretariado, Admin ou Master podem aprovar ou rejeitar solicitações
  router.patch(
    '/:id/moderate',
    ensureAuthenticated(tokenProvider),
    ensureRole(['SECRETARIADO', 'ADMIN', 'MASTER']),
    (req, res) => scheduleController.moderateSchedule(req, res)
  );

  return router;
}