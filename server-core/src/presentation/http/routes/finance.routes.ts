import { Router } from 'express';
import { FinanceController } from '../controllers/FinanceController';
import { JwtTokenProvider } from '../../../infrastructure/security/JwtTokenProvider';
import { ensureAuthenticated } from '../middlewares/ensureAuthenticated';
import { ensureRole } from '../middlewares/ensureRole';

export function createFinanceRoutes(
  controller: FinanceController,
  tokenProvider: JwtTokenProvider
): Router {
  const router = Router();
  const auth = ensureAuthenticated(tokenProvider);
  const financeGuard = ensureRole(['FINANCEIRO', 'ADMIN', 'MASTER']);

  router.post('/transactions', auth, financeGuard, (req, res) => controller.record(req, res));
  router.get('/summary', auth, financeGuard, (req, res) => controller.summary(req, res));

  return router;
}