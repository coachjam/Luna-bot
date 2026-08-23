import sharp from 'sharp';
import { AppError, ServiceResult } from '../types';
import { logger } from '../utils/logger';

const MIN_DIMENSION = 16;
const MAX_DIMENSION = 8000;

/** Resizes an image to exact target dimensions (may change aspect ratio). */
export async function resizeImage(
  imageBuffer: Buffer,
  width: number,
  height: number,
): Promise<ServiceResult> {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < MIN_DIMENSION ||
    height < MIN_DIMENSION ||
    width > MAX_DIMENSION ||
    height > MAX_DIMENSION
  ) {
    throw new AppError(
      `Please choose a width and height between ${MIN_DIMENSION} and ${MAX_DIMENSION} pixels.`,
    );
  }

  const timer = logger.time();
  const resultBuffer = await sharp(imageBuffer)
    .resize(width, height, { fit: 'fill' })
    .png()
    .toBuffer();
  timer.end('Image resize', { width, height });

  return {
    buffer: resultBuffer,
    extension: 'png',
    contentType: 'image/png',
  };
}

/** Parses user text like "800x600" or "800 600" into a width/height pair. */
export function parseCustomSize(input: string): { width: number; height: number } {
  const match = input.trim().match(/^(\d+)\s*[xX×,\s]\s*(\d+)$/);
  if (!match) {
    throw new AppError(
      'Please send the size as WIDTHxHEIGHT, for example: 800x600',
    );
  }
  return { width: parseInt(match[1], 10), height: parseInt(match[2], 10) };
}
