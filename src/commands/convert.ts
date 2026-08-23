import { Markup } from 'telegraf';
import { BotContext, ImageFormat, ToolName } from '../types';
import { beginImageWorkflow } from './shared';

const FORMAT_CALLBACK_PREFIX = 'convert_format:';

export async function convertCommand(ctx: BotContext): Promise<void> {
  ctx.session.pendingTool = undefined; // don't wait for an image yet
  await ctx.reply(
    '🔄 Choose the format you want to convert your image to:',
    Markup.inlineKeyboard([
      [
        Markup.button.callback('PNG', `${FORMAT_CALLBACK_PREFIX}png`),
        Markup.button.callback('JPG', `${FORMAT_CALLBACK_PREFIX}jpeg`),
        Markup.button.callback('WEBP', `${FORMAT_CALLBACK_PREFIX}webp`),
      ],
    ]),
  );
}

/** Handles the inline keyboard tap for choosing a target format. */
export async function handleConvertFormatChoice(ctx: BotContext): Promise<void> {
  const callbackQuery = ctx.callbackQuery;
  if (!callbackQuery || !('data' in callbackQuery)) return;

  const format = callbackQuery.data.replace(FORMAT_CALLBACK_PREFIX, '') as ImageFormat;
  await ctx.answerCbQuery(`Selected: ${format.toUpperCase()}`);
  await beginImageWorkflow(ctx, ToolName.CONVERT, { targetFormat: format });
}

export { FORMAT_CALLBACK_PREFIX };
