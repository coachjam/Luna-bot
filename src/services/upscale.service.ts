import axios from 'axios';
import sharp from 'sharp';
import FormData from 'form-data';
import { AppError, ServiceResult } from '../types';
import { env } from '../config/env';
import { logger } from '../utils/logger';

/**
 * Provider abstraction for image upscaling - mirrors the pattern used in
 * background.service.ts. Swap in a different super-resolution API
 * (Real-ESRGAN hosted endpoint, Replicate, DeepAI, etc.) by adding a new
 * class and updating `getUpscaleProvider()`.
 */
interface UpscaleProvider {
  readonly name: string;
  upscale(imageBuffer: Buffer): Promise<Buffer>;
}

/** Default provider: a generic HTTP super-resolution API (e.g. DeepAI). */
class HttpUpscaleProvider implements UpscaleProvider {
  public readonly name = 'http-api';

  async upscale(imageBuffer: Buffer): Promise<Buffer> {
    const form = new FormData();
    form.append('image', imageBuffer, { filename: 'image.png' });

    try {
      const response = await axios.post(env.UPSCALE_API_URL, form, {
        headers: {
          ...form.getHeaders(),
          'Api-Key': env.UPSCALE_API_KEY,
        },
        timeout: 45_000,
      });

      const outputUrl: string | undefined = response.data?.output_url;
      if (!outputUrl) {
        throw new Error('Upscale provider did not return an output image URL');
      }

      const imageResponse = await axios.get<ArrayBuffer>(outputUrl, {
        responseType: 'arraybuffer',
        timeout: 30_000,
      });
      return Buffer.from(imageResponse.data);
    } catch (err) {
      logger.error('Upscale API call failed', { error: (err as Error).message });
      throw new AppError(
        'The upscaling service is currently unavailable. Please try again later.',
        err,
      );
    }
  }
}

/**
 * Fallback provider used when no UPSCALE_API_KEY is configured. Performs
 * a local 2x resize using Sharp's high-quality Lanczos3 kernel plus a
 * mild sharpen pass. Not a true AI super-resolution model, but a
 * reasonable, dependency-free default so the feature always works.
 */
class LocalFallbackUpscaleProvider implements UpscaleProvider {
  public readonly name = 'local-fallback';
  private readonly scaleFactor = 2;

  async upscale(imageBuffer: Buffer): Promise<Buffer> {
    const metadata = await sharp(imageBuffer).metadata();
    const targetWidth = Math.round((metadata.width ?? 512) * this.scaleFactor);
    const targetHeight = Math.round((metadata.height ?? 512) * this.scaleFactor);

    return sharp(imageBuffer)
      .resize(targetWidth, targetHeight, { kernel: sharp.kernel.lanczos3 })
      .sharpen()
      .toBuffer();
  }
}

function getUpscaleProvider(): UpscaleProvider {
  if (env.UPSCALE_API_KEY) {
    return new HttpUpscaleProvider();
  }
  logger.warn('UPSCALE_API_KEY not set - using local fallback upscaler');
  return new LocalFallbackUpscaleProvider();
}

export async function upscaleImage(imageBuffer: Buffer): Promise<ServiceResult> {
  const provider = getUpscaleProvider();
  const timer = logger.time();

  const resultBuffer = await provider.upscale(imageBuffer);

  timer.end('Image upscale', { provider: provider.name });

  return {
    buffer: resultBuffer,
    extension: 'png',
    contentType: 'image/png',
  };
}
