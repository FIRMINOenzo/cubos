import { Router } from 'express';
import { container } from 'tsyringe';
import type { Router as ExpressRouter } from 'express';
import { CardController } from '../controllers/card.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router: ExpressRouter = Router();

router.get(
  '/',
  authMiddleware,
  (req, res, next) =>
    void container.resolve(CardController).listAllCards(req, res, next),
);

export { router as cardRoutes };
