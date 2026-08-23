import { Markup } from 'telegraf';
import { BotContext, ToolName } from '../types';
import { beginImageWorkflow } from './shared';

const RESIZE_CALLBACK_PREFIX = 'resize_preset:';

const PRESETS: Record<string, { width: number; height: number; label: string }> = {
  '512': { width: 512, height: 512, label: '512×512' },
  '1024': { width: 1024, height: 1024, label: '1024×1024' },
};

export async function resizeCommand(ctx: BotContext): Promise<void> {
  ctx.session.pendingTool = undefined;
  await ctx.reply(
    '📐 Choose a size, or send a custom size (e.g. 800x600) after tapping "Custom":',
    Markup.inlineKeyboard([
      [
        Markup.button.callback('512×512', `${RESIZE_CALLBACK_PREFIX}512`),
        Markup.button.callback('1024×1024', `${RESIZE_CALLBACK_PREFIX}1024`),
      ],
      [Markup.button.callback('Custom size', `${RESIZE_CALLBACK_PREFIX}custom`)],
    ]),
  );
}

/** Handles the inline keyboard tap for choosing a resize preset or custom size. */
export async function handleResizePresetChoice(ctx: BotContext): Promise<void> {
  const callbackQuery = ctx.callbackQuery;
  if (!callbackQuery || !('data' in callbackQuery)) return;

  const choice = callbackQuery.data.replace(RESIZE_CALLBACK_PREFIX, '');

  if (choice === 'custom') {
    await ctx.answerCbQuery('Custom size selected');
    ctx.session.pendingTool = ToolName.RESIZE;
    ctx.session.extras = {}; // width/height to be filled in by text reply
    ctx.session.startedAt = Date.now();
    await ctx.reply('✏️ Please type the size as WIDTHxHEIGHT, for example: 800x600');
    return;
  }

  const preset = PRESETS[choice];
  if (!preset) {
    await ctx.answerCbQuery('Unknown option, please try again.');
    return;
  }

  await ctx.answerCbQuery(`Selected: ${preset.label}`);
  await beginImageWorkflow(ctx, ToolName.RESIZE, {
    targetWidth: preset.width,
    targetHeight: preset.height,
  });
}

export { RESIZE_CALLBACK_PREFIX };
