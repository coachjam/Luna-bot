import { MiddlewareFn } from 'telegraf';
import { BotContext } from '../types';
import { env } from '../config/env';
import { logger } from '../utils/logger';

/**
 * A minimal sliding-window rate limiter, keyed by Telegram user ID.
 * Kept in memory (no database, per the project's stateless requirement).
 * This is enough to deter accidental spam/abuse for a single-instance
 * deployment; for multi-instance deployments you'd swap this for a
 * shared store (e.g. Redis) behind the same interface.
 */
interface Bucket {
  count: number;
  windowStart: number;
}

const buckets = new Map<number, Bucket>();

export const rateLimitMiddleware: MiddlewareFn<BotContext> = async (ctx, next) => {
  const userId = ctx.from?.id;
  if (userId === undefined) return next();

  const now = Date.now();
  const bucket = buckets.get(userId);

  if (!bucket || now - bucket.windowStart > env.RATE_LIMIT_WINDOW_MS) {
    buckets.set(userId, { count: 1, windowStart: now });
    return next();
  }

  if (bucket.count >= env.RATE_LIMIT_MAX_REQUESTS) {
    const secondsLeft = Math.ceil((env.RATE_LIMIT_WINDOW_MS - (now - bucket.windowStart)) / 1000);
    logger.warn('Rate limit exceeded', { userId, secondsLeft });
    await ctx.reply(
      `⏳ You're sending requests too quickly. Please wait ${secondsLeft}s and try again.`,
    );
    return; // Do not call next() - request is blocked.
  }

  bucket.count += 1;
  return next();
};
