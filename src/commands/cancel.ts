import { BotContext } from '../types';

export async function cancelCommand(ctx: BotContext): Promise<void> {
  const hadPendingOperation = Boolean(ctx.session.pendingTool);

  ctx.session.pendingTool = undefined;
  ctx.session.extras = undefined;
  ctx.session.startedAt = undefined;

  await ctx.reply(
    hadPendingOperation
      ? '❌ Operation cancelled. Send /help to see available tools.'
      : "There's nothing to cancel right now. Send /help to see available tools.",
  );
}
