import sharp from 'sharp';
import { ImageFormat, ServiceResult } from '../types';
import { logger } from '../utils/logger';

const CONTENT_TYPES: Record<ImageFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

/** Converts an image buffer into the requested target format. */
export async function convertImage(
  imageBuffer: Buffer,
  targetFormat: ImageFormat,
): Promise<ServiceResult> {
  const timer = logger.time();

  let pipeline = sharp(imageBuffer);

  switch (targetFormat) {
    case 'png':
      pipeline = pipeline.png();
      break;
    case 'jpeg':
      // Flatten onto a white background first - JPEG has no alpha channel.
      pipeline = pipeline.flatten({ background: '#ffffff' }).jpeg({ quality: 90 });
      break;
    case 'webp':
      pipeline = pipeline.webp({ quality: 90 });
      break;
  }

  const resultBuffer = await pipeline.toBuffer();
  timer.end('Image format conversion', { targetFormat });

  return {
    buffer: resultBuffer,
    extension: targetFormat === 'jpeg' ? 'jpg' : targetFormat,
    contentType: CONTENT_TYPES[targetFormat],
  };
}
