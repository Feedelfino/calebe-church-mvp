import { Router } from 'express';
import { PastoralController } from '../controllers/PastoralController';
import { JwtTokenProvider } from '../../../infrastructure/security/JwtTokenProvider';
import { ensureAuthenticated } from '../middlewares/ensureAuthenticated';
import { ensureRole } from '../middlewares/ensureRole';

export function createPastoralRoutes(
  controller: PastoralController,
  tokenProvider: JwtTokenProvider
): Router {
  const router = Router();
  const auth = ensureAuthenticated(tokenProvider);
  const pastoralGuard = ensureRole(['MASTER', 'ADMIN']);

  router.post('/', auth, pastoralGuard, (req, res) => controller.create(req, res));
  router.get('/', auth, pastoralGuard, (req, res) => controller.list(req, res));

  return router;
}