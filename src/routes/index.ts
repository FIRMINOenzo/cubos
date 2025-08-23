import { Router } from 'express';
import { accountRoutes } from './account.routes';
import type { Router as ExpressRouter } from 'express';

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

export { router as apiRoutes };
