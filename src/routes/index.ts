import { Router } from 'express';
import { userRoutes } from './user.routes';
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

router.use('/users', userRoutes);

// Adicione novas rotas aqui
// router.use("/products", productRoutes);
// router.use("/orders", orderRoutes);

export { router as apiRoutes };
