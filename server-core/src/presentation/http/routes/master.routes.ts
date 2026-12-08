import { Router } from 'express';
import { JwtTokenProvider } from '../../../infrastructure/security/JwtTokenProvider';
import { MasterController } from '../controllers/MasterController';
import { ensureAuthenticated } from '../middlewares/ensureAuthenticated';
import { ensureRole } from '../middlewares/ensureRole';

export function createMasterRoutes(
  masterController: MasterController,
  tokenProvider: JwtTokenProvider
): Router {
  const router = Router();

  router.patch(
    '/users/:id/approve',
    ensureAuthenticated(tokenProvider),
    ensureRole(['MASTER']),
    (req, res) => masterController.approveUser(req, res)
  );

  return router;
}
