import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import type { Express, Request, Response } from 'express';
import { config } from './config/environment';
import { errorHandler } from './middleware/error.handler';
import { apiRoutes } from './routes';
import { setupContainer } from './config/container';

export const createApp = (): Express => {
  setupContainer();

  const app = express();

  app.use(
    cors({
      origin: config.cors.origin,
      credentials: true,
    }),
  );

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({
      status: 'OK',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', apiRoutes);

  app.use(errorHandler);

  return app;
};
