import { createBot } from './bot';
import { startServer } from './server';
import { logger } from './utils/logger';
import { startTempFileJanitor } from './utils/fileManager';

async function main(): Promise<void> {
  logger.info('Starting Image Toolkit Bot...');

  // Health-check server (useful for container platforms / uptime monitors).
  startServer();

  // Periodic cleanup of any leftover temp files.
  const janitor = startTempFileJanitor();

  const bot = createBot();

  await bot.launch();
  logger.info('Bot launched and polling for updates.');

  // Graceful shutdown on process signals.
  const shutdown = (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    clearInterval(janitor);
    bot.stop(signal);
    process.exit(0);
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  logger.error('Fatal error during startup', { error: (err as Error).message });
  process.exit(1);
});
