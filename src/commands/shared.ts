import { Markup } from 'telegraf';
import { BotContext, PendingToolExtras, ToolName } from '../types';

/** Human-readable prompts shown right after a command is invoked. */
const PROMPTS: Record<ToolName, string> = {
  [ToolName.REMOVE_BG]: '🪄 *Remove Background*\n\nPlease send the image you want to process.',
  [ToolName.UPSCALE]: '🔍 *Upscale Image*\n\nPlease send the image you want to upscale.',
  [ToolName.ENHANCE]: '✨ *Enhance Image*\n\nPlease send the image you want to enhance.',
  [ToolName.OCR]: '📝 *Extract Text (OCR)*\n\nPlease send an image containing text.',
  [ToolName.COMPRESS]: '🗜️ *Compress Image*\n\nPlease send the image you want to compress.',
  [ToolName.CONVERT]: '🔄 *Convert Format*\n\nChoose the format to convert to:',
  [ToolName.RESIZE]: '📐 *Resize Image*\n\nChoose a size:',
};

/**
 * Puts the chat's session into "waiting for an image" mode for the given
 * tool, and sends the matching prompt. Every simple (single-step) command
 * handler calls this - it's the one place that logic lives, so there is
 * no duplication across commands.
 */
export async function beginImageWorkflow(
  ctx: BotContext,
  tool: ToolName,
  extras?: PendingToolExtras,
): Promise<void> {
  ctx.session.pendingTool = tool;
  ctx.session.extras = extras;
  ctx.session.startedAt = Date.now();

  await ctx.replyWithMarkdownV2(escapeMarkdownV2(PROMPTS[tool]), {
    reply_markup: Markup.removeKeyboard().reply_markup,
  });
}

/** Escapes Telegram MarkdownV2 special characters, keeping our own `*bold*` markers intact. */
export function escapeMarkdownV2(text: string): string {
  // Temporarily protect intentional bold markers, escape everything else, restore markers.
  const BOLD_PLACEHOLDER = '\u0000';
  const withPlaceholders = text.replace(/\*/g, BOLD_PLACEHOLDER);
  const escaped = withPlaceholders.replace(/[_[\]()~`>#+\-=|{}.!]/g, '\\$&');
  return escaped.replace(new RegExp(BOLD_PLACEHOLDER, 'g'), '*');
}
