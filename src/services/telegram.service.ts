import axios from 'axios';
import { BotContext, AppError } from '../types';
import { env } from '../config/env';
import { logger } from '../utils/logger';

/**
 * Extracts the highest-resolution photo (or a document sent as an image)
 * from an incoming Telegram message and downloads it into memory.
 *
 * Kept as its own service (rather than inline in handlers) because every
 * single tool needs this exact logic - a perfect candidate for reuse.
 */
export async function downloadIncomingImage(ctx: BotContext): Promise<Buffer> {
  const message = ctx.message;
  if (!message) {
    throw new AppError('I did not receive a message. Please try again.');
  }

  let fileId: string | undefined;

  if ('photo' in message && message.photo.length > 0) {
    // Telegram sends multiple sizes - the last one is the largest.
    fileId = message.photo[message.photo.length - 1].file_id;
  } else if (
    'document' in message &&
    message.document?.mime_type?.startsWith('image/')
  ) {
    fileId = message.document.file_id;
  }

  if (!fileId) {
    throw new AppError(
      'Please send an image (as a photo or an image file), not text or another file type.',
    );
  }

  const timer = logger.time();
  try {
    const link = await ctx.telegram.getFileLink(fileId);
    const response = await axios.get<ArrayBuffer>(link.toString(), {
      responseType: 'arraybuffer',
      timeout: 20_000,
      maxContentLength: env.MAX_IMAGE_SIZE_MB * 1024 * 1024,
    });
    timer.end('Image download', { fileId });
    return Buffer.from(response.data);
  } catch (err) {
    logger.error('Failed to download image from Telegram', { error: (err as Error).message });
    throw new AppError(
      "I couldn't download that image. Please try sending it again.",
      err,
    );
  }
}
