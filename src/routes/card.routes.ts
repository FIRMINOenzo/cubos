import { Router } from 'express';
import { container } from 'tsyringe';
import type { Router as ExpressRouter } from 'express';
import { CardController } from '../controllers/card.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router: ExpressRouter = Router();

router.get(
  '/',
  (req, res, next) => void authMiddleware(req, res, next),
  (req, res, next) =>
    void container.resolve(CardController).listAllCards(req, res, next),
);

export { router as cardRoutes };
