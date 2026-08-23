import { MiddlewareFn } from 'telegraf';
import { BotContext, SessionState } from '../types';

/**
 * Stateless-friendly in-memory session store.
 *
 * The project requirements forbid a database - this Map simply tracks
 * "what tool is this chat currently in the middle of" so we can support a
 * natural conversation flow (e.g. `/removebg` -> "send an image" ->
 * user sends photo). If the process restarts, sessions are lost, which is
 * fine: the user just re-runs the command.
 */
const sessions = new Map<number, SessionState>();

/** Ten minute timeout for a pending operation before we consider it stale. */
const SESSION_TIMEOUT_MS = 10 * 60 * 1000;

export function getSession(chatId: number): SessionState {
  const existing = sessions.get(chatId);
  if (existing?.startedAt && Date.now() - existing.startedAt > SESSION_TIMEOUT_MS) {
    sessions.delete(chatId);
  }
  return sessions.get(chatId) ?? {};
}

export function setSession(chatId: number, state: SessionState): void {
  sessions.set(chatId, state);
}

export function clearSession(chatId: number): void {
  sessions.delete(chatId);
}

/** Telegraf middleware that attaches `ctx.session` for the current chat. */
export const sessionMiddleware: MiddlewareFn<BotContext> = async (ctx, next) => {
  const chatId = ctx.chat?.id;
  if (chatId === undefined) {
    ctx.session = {};
    return next();
  }

  ctx.session = getSession(chatId);
  await next();
  // Persist any mutations the handler made to ctx.session.
  setSession(chatId, ctx.session);
};
