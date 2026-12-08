import { Router } from 'express';
import { SermonController } from '../controllers/SermonController';
import { JwtTokenProvider } from '../../../infrastructure/security/JwtTokenProvider';
import { ensureAuthenticated } from '../middlewares/ensureAuthenticated';

export function createSermonRoutes(
  controller: SermonController,
  tokenProvider: JwtTokenProvider
): Router {
  const router = Router();
  const auth = ensureAuthenticated(tokenProvider);

  // Qualquer membro autenticado com código interno ativo pode redigir esboços de sermão
  router.post('/', auth, (req, res) => controller.create(req, res));

  return router;
}