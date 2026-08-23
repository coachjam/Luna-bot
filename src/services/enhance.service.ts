import sharp from 'sharp';
import { ServiceResult } from '../types';
import { logger } from '../utils/logger';

/**
 * Improves overall image quality using Sharp's built-in operators:
 *  - `modulate` for brightness
 *  - `linear` for contrast (a * pixel + b)
 *  - `sharpen` for perceived sharpness/clarity
 *
 * The constants below are tuned to give a pleasant, subtle "auto-enhance"
 * look without blowing out highlights or crushing shadows.
 */
export async function enhanceImage(imageBuffer: Buffer): Promise<ServiceResult> {
  const timer = logger.time();

  const BRIGHTNESS_MULTIPLIER = 1.07; // +7% brightness
  const CONTRAST_MULTIPLIER = 1.12; // +12% contrast
  const CONTRAST_OFFSET = -8; // keeps midtones balanced after contrast boost

  const resultBuffer = await sharp(imageBuffer)
    .modulate({ brightness: BRIGHTNESS_MULTIPLIER })
    .linear(CONTRAST_MULTIPLIER, CONTRAST_OFFSET)
    .sharpen({ sigma: 1.2 })
    .png()
    .toBuffer();

  timer.end('Image enhancement');

  return {
    buffer: resultBuffer,
    extension: 'png',
    contentType: 'image/png',
  };
}
