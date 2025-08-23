import { Router } from 'express';
import type { Router as ExpressRouter } from 'express';
import { personRoutes } from './person.routes';
import { loginRoutes } from './login.routes';

const router: ExpressRouter = Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🚀 API Cubos funcionando!',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

router.use('/people', personRoutes);
router.use('/login', loginRoutes);

export { router as apiRoutes };
