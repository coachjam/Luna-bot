import { Telegraf } from 'telegraf';
import { BotContext } from './types';
import { env } from './config/env';
import { logger } from './utils/logger';

import { sessionMiddleware } from './middleware/sessionMiddleware';
import { rateLimitMiddleware } from './middleware/rateLimit';

import { startCommand } from './commands/start';
import { helpCommand } from './commands/help';
import {
  removeBgCommand,
  upscaleCommand,
  enhanceCommand,
  ocrCommand,
  compressCommand,
} from './commands/simpleTools';
import { convertCommand, handleConvertFormatChoice, FORMAT_CALLBACK_PREFIX } from './commands/convert';
import { resizeCommand, handleResizePresetChoice, RESIZE_CALLBACK_PREFIX } from './commands/resize';
import { cancelCommand } from './commands/cancel';

import { handlePhotoMessage, handleTextMessage } from './handlers';

/** Builds and configures the Telegraf bot instance. Does not launch it. */
export function createBot(): Telegraf<BotContext> {
  const bot = new Telegraf<BotContext>(env.BOT_TOKEN);

  // --- Global middleware ---------------------------------------------
  bot.use(sessionMiddleware);
  bot.use(rateLimitMiddleware);

  // --- Commands --------------------------------------------------------
  bot.start(startCommand);
  bot.help(helpCommand);
  bot.command('removebg', removeBgCommand);
  bot.command('upscale', upscaleCommand);
  bot.command('enhance', enhanceCommand);
  bot.command('ocr', ocrCommand);
  bot.command('compress', compressCommand);
  bot.command('convert', convertCommand);
  bot.command('resize', resizeCommand);
  bot.command('cancel', cancelCommand);

  // --- Inline keyboard callbacks -----------------------------------
  bot.action(new RegExp(`^${FORMAT_CALLBACK_PREFIX}`), handleConvertFormatChoice);
  bot.action(new RegExp(`^${RESIZE_CALLBACK_PREFIX}`), handleResizePresetChoice);

  // --- Media / text ------------------------------------------------
  bot.on(['photo', 'document'], handlePhotoMessage);
  bot.on('text', handleTextMessage);

  // --- Global error handler --------------------------------------------
  // Catches anything that escapes individual handlers so the bot never
  // crashes on a single bad update.
  bot.catch((err, ctx) => {
    logger.error('Unhandled bot error', {
      error: err instanceof Error ? err.message : String(err),
      updateType: ctx.updateType,
    });
    ctx.reply('⚠️ An unexpected error occurred. Please try again.').catch(() => undefined);
  });

  return bot;
}
