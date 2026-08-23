import sharp from 'sharp';
import { ServiceResult } from '../types';
import { logger } from '../utils/logger';

/**
 * Compresses an image while preserving good visual quality. The output
 * format mirrors the input format where sensible (JPEG stays JPEG, PNG
 * stays PNG so transparency is preserved, everything else becomes a
 * high-efficiency WEBP).
 */
export async function compressImage(imageBuffer: Buffer): Promise<ServiceResult> {
  const timer = logger.time();
  const metadata = await sharp(imageBuffer).metadata();
  const originalSize = imageBuffer.byteLength;

  let resultBuffer: Buffer;
  let extension: string;
  let contentType: string;

  switch (metadata.format) {
    case 'png':
      resultBuffer = await sharp(imageBuffer)
        .png({ quality: 80, compressionLevel: 9, palette: true })
        .toBuffer();
      extension = 'png';
      contentType = 'image/png';
      break;
    case 'jpeg':
    case 'jpg':
      resultBuffer = await sharp(imageBuffer)
        .jpeg({ quality: 75, mozjpeg: true })
        .toBuffer();
      extension = 'jpg';
      contentType = 'image/jpeg';
      break;
    default:
      resultBuffer = await sharp(imageBuffer).webp({ quality: 75 }).toBuffer();
      extension = 'webp';
      contentType = 'image/webp';
      break;
  }

  timer.end('Image compression', {
    originalKb: Math.round(originalSize / 1024),
    resultKb: Math.round(resultBuffer.byteLength / 1024),
  });

  return { buffer: resultBuffer, extension, contentType };
}
