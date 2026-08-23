import sharp from 'sharp';
import { AppError } from '../types';
import { env } from '../config/env';

/** Formats supported as *input* to the bot's tools. */
const SUPPORTED_INPUT_FORMATS = new Set(['jpeg', 'jpg', 'png', 'webp', 'gif', 'tiff', 'bmp']);

/**
 * Validates that a downloaded buffer is actually a readable image, within
 * size limits, and in a supported format. Throws an AppError with a
 * friendly message otherwise. Returns basic metadata for convenience.
 */
export async function validateImage(buffer: Buffer): Promise<sharp.Metadata> {
  const sizeMb = buffer.byteLength / (1024 * 1024);
  if (sizeMb > env.MAX_IMAGE_SIZE_MB) {
    throw new AppError(
      `That image is too large (${sizeMb.toFixed(1)}MB). Please send an image under ${env.MAX_IMAGE_SIZE_MB}MB.`,
    );
  }

  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(buffer).metadata();
  } catch (err) {
    throw new AppError(
      "I couldn't read that file as an image. Please send a valid JPG, PNG, or WEBP image.",
      err,
    );
  }

  if (!metadata.format || !SUPPORTED_INPUT_FORMATS.has(metadata.format)) {
    throw new AppError(
      `Unsupported image format "${metadata.format ?? 'unknown'}". Please send a JPG, PNG, or WEBP image.`,
    );
  }

  return metadata;
}
