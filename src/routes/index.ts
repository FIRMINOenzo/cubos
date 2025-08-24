import { Router } from 'express';
import type { Router as ExpressRouter } from 'express';
import { accountRoutes } from './account.routes';
import { cardRoutes } from './card.routes';
import { loginRoutes } from './login.routes';
import { personRoutes } from './person.routes';

const router: ExpressRouter = Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🚀 API Cubos funcionando!',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

router.use('/accounts', accountRoutes);
router.use('/cards', cardRoutes);
router.use('/login', loginRoutes);
router.use('/people', personRoutes);

export { router as apiRoutes };
