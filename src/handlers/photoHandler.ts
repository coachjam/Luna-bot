import { BotContext, ToolName, AppError, ServiceResult } from '../types';
import { downloadIncomingImage } from '../services/telegram.service';
import { validateImage } from '../utils/imageValidation';
import { removeBackground } from '../services/background.service';
import { upscaleImage } from '../services/upscale.service';
import { enhanceImage } from '../services/enhance.service';
import { extractText } from '../services/ocr.service';
import { compressImage } from '../services/compress.service';
import { convertImage } from '../services/convert.service';
import { resizeImage } from '../services/resize.service';
import { logger } from '../utils/logger';
import { clearSession } from '../middleware/sessionMiddleware';

/**
 * The single entry point for any photo/image-document sent to the bot.
 * This handler's only job is to coordinate: figure out which tool is
 * pending for this chat, hand the image off to the right service, and
 * send the result back. All actual image-processing logic lives in
 * services/ - this keeps the handler thin and easy to extend.
 */
export async function handlePhotoMessage(ctx: BotContext): Promise<void> {
  const pendingTool = ctx.session.pendingTool;

  if (!pendingTool) {
    await ctx.reply(
      "I received an image, but I'm not sure what to do with it yet. " +
        'Please choose a tool first, e.g. /removebg, /enhance, /ocr — send /help to see all options.',
    );
    return;
  }

  const progressMessage = await ctx.reply('⬇️ Downloading image...');
  const chatId = ctx.chat!.id;

  const updateProgress = (text: string) =>
    ctx.telegram
      .editMessageText(chatId, progressMessage.message_id, undefined, text)
      .catch(() => undefined); // Non-fatal if edit fails (e.g. message too old)

  try {
    const imageBuffer = await downloadIncomingImage(ctx);
    await validateImage(imageBuffer);

    await updateProgress('⚙️ Processing...');

    if (pendingTool === ToolName.OCR) {
      const { text, confidence } = await extractText(imageBuffer);
      await updateProgress('⬆️ Uploading result...');
      await ctx.reply(
        `📝 Extracted Text (confidence: ${Math.round(confidence)}%)\n\n${text}`,
      );
    } else {
      const result = await runImageTool(pendingTool, imageBuffer, ctx);
      await updateProgress('⬆️ Uploading result...');
      await sendResult(ctx, result, pendingTool);
    }

    await updateProgress('✅ Done!');
  } catch (err) {
    await handleToolError(ctx, err, updateProgress);
  } finally {
    clearSession(chatId);
  }
}

/** Dispatches to the correct image-processing service based on the pending tool. */
async function runImageTool(
  tool: ToolName,
  imageBuffer: Buffer,
  ctx: BotContext,
): Promise<ServiceResult> {
  switch (tool) {
    case ToolName.REMOVE_BG:
      return removeBackground(imageBuffer);
    case ToolName.UPSCALE:
      return upscaleImage(imageBuffer);
    case ToolName.ENHANCE:
      return enhanceImage(imageBuffer);
    case ToolName.COMPRESS:
      return compressImage(imageBuffer);
    case ToolName.CONVERT: {
      const targetFormat = ctx.session.extras?.targetFormat ?? 'png';
      return convertImage(imageBuffer, targetFormat);
    }
    case ToolName.RESIZE: {
      const width = ctx.session.extras?.targetWidth;
      const height = ctx.session.extras?.targetHeight;
      if (!width || !height) {
        throw new AppError('Missing size information. Please run /resize again.');
      }
      return resizeImage(imageBuffer, width, height);
    }
    default:
      throw new AppError('Unknown tool. Please try again with /help.');
  }
}

/** Sends the processed image back to the user, as a document to preserve full quality. */
async function sendResult(ctx: BotContext, result: ServiceResult, tool: ToolName): Promise<void> {
  await ctx.replyWithDocument(
    { source: result.buffer, filename: `${tool}-result.${result.extension}` },
    { caption: '✅ Done!' },
  );
}

/** Centralized error handling for the photo workflow - always gives a friendly message. */
async function handleToolError(
  ctx: BotContext,
  err: unknown,
  updateProgress: (text: string) => Promise<unknown>,
): Promise<void> {
  const friendlyMessage =
    err instanceof AppError
      ? err.userMessage
      : 'Something went wrong while processing your image. Please try again.';

  logger.error('Image tool processing failed', {
    error: err instanceof Error ? err.message : String(err),
  });

  await updateProgress(`❌ ${friendlyMessage}`);
}
