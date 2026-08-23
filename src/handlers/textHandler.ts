import { BotContext, ToolName, AppError } from '../types';
import { parseCustomSize } from '../services/resize.service';
import { beginImageWorkflow } from '../commands/shared';

/**
 * Handles free-text messages. Currently the only workflow that needs
 * text input (rather than an image) is the custom-size step of /resize.
 * Any other text falls through with a gentle hint, so the bot never
 * silently ignores a message.
 */
export async function handleTextMessage(ctx: BotContext): Promise<void> {
  const isAwaitingCustomSize =
    ctx.session.pendingTool === ToolName.RESIZE &&
    !ctx.session.extras?.targetWidth &&
    !ctx.session.extras?.targetHeight;

  if (!isAwaitingCustomSize) {
    await ctx.reply(
      "I'm not sure what you mean. Send /help to see available tools, or /cancel to stop the current operation.",
    );
    return;
  }

  const text = 'text' in ctx.message! ? ctx.message.text : '';

  try {
    const { width, height } = parseCustomSize(text);
    await beginImageWorkflow(ctx, ToolName.RESIZE, { targetWidth: width, targetHeight: height });
  } catch (err) {
    const message = err instanceof AppError ? err.userMessage : 'Invalid size. Try 800x600.';
    await ctx.reply(`⚠️ ${message}`);
  }
}
