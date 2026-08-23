import express, { Express, Request, Response } from 'express';
import { env } from './config/env';
import { logger } from './utils/logger';

/**
 * A minimal Express server exposing a health-check endpoint. Useful for
 * container orchestrators (Docker, Kubernetes, Render, Railway, etc.) to
 * verify the process is alive, and as a place to extend with metrics or
 * webhook endpoints later if you switch the bot from polling to webhooks.
 */
export function createServer(): Express {
  const app = express();

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', uptimeSeconds: process.uptime() });
  });

  app.get('/', (_req: Request, res: Response) => {
    res.status(200).send('Image Toolkit Bot is running.');
  });

  return app;
}

export function startServer(): void {
  const app = createServer();
  app.listen(env.PORT, () => {
    logger.info(`Health-check server listening on port ${env.PORT}`);
  });
}
