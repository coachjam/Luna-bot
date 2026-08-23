import axios from 'axios';
import sharp from 'sharp';
import FormData from 'form-data';
import { AppError, ServiceResult } from '../types';
import { env } from '../config/env';
import { logger } from '../utils/logger';

/**
 * Provider abstraction for background removal.
 *
 * Why: background-removal APIs (remove.bg, Slazzer, PhotoRoom, a
 * self-hosted rembg service, etc.) come and go, and different deployments
 * may prefer different vendors. By coding against this interface, the
 * REST of the app (handlers, commands) never needs to know which
 * provider is active - swapping providers means writing one new class
 * and changing a single line in `getBackgroundRemovalProvider()`.
 */
interface BackgroundRemovalProvider {
  readonly name: string;
  removeBackground(imageBuffer: Buffer): Promise<Buffer>;
}

/**
 * Default provider: remove.bg. Industry-standard AI background removal.
 * Requires REMOVE_BG_API_KEY to be set.
 */
class RemoveBgProvider implements BackgroundRemovalProvider {
  public readonly name = 'remove.bg';

  async removeBackground(imageBuffer: Buffer): Promise<Buffer> {
    const form = new FormData();
    form.append('image_file', imageBuffer, { filename: 'image.png' });
    form.append('size', 'auto');

    try {
      const response = await axios.post<ArrayBuffer>(
        'https://api.remove.bg/v1.0/removebg',
        form,
        {
          headers: {
            ...form.getHeaders(),
            'X-Api-Key': env.REMOVE_BG_API_KEY,
          },
          responseType: 'arraybuffer',
          timeout: 30_000,
        },
      );
      return Buffer.from(response.data);
    } catch (err) {
      logger.error('remove.bg API call failed', { error: (err as Error).message });
      throw new AppError(
        'The background removal service is currently unavailable. Please try again later.',
        err,
      );
    }
  }
}

/**
 * Fallback provider used when no REMOVE_BG_API_KEY is configured. This is
 * a naive, local, non-AI approach (chroma/edge based alpha masking via
 * Sharp) - it will not produce results as good as a real AI model, but it
 * lets the bot function out-of-the-box with zero external dependencies.
 *
 * Swap this out (or the primary provider) at any time without touching
 * any other part of the codebase.
 */
class LocalFallbackProvider implements BackgroundRemovalProvider {
  public readonly name = 'local-fallback';

  async removeBackground(imageBuffer: Buffer): Promise<Buffer> {
    // Naive approach: flatten to PNG and punch out near-white corners as
    // "background" using a simple threshold mask. This is intentionally
    // simple - it exists so the feature is never a hard failure, and it
    // clearly documents where a real AI provider should be plugged in.
    const image = sharp(imageBuffer).ensureAlpha();
    const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });

    const { width, height, channels } = info;
    const threshold = 235; // near-white pixels are treated as background

    for (let i = 0; i < data.length; i += channels) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (r > threshold && g > threshold && b > threshold) {
        data[i + 3] = 0; // set alpha to transparent
      }
    }

    return sharp(data, { raw: { width, height, channels } }).png().toBuffer();
  }
}

function getBackgroundRemovalProvider(): BackgroundRemovalProvider {
  if (env.REMOVE_BG_API_KEY) {
    return new RemoveBgProvider();
  }
  logger.warn('REMOVE_BG_API_KEY not set - using local fallback background removal provider');
  return new LocalFallbackProvider();
}

export async function removeBackground(imageBuffer: Buffer): Promise<ServiceResult> {
  const provider = getBackgroundRemovalProvider();
  const timer = logger.time();

  const resultBuffer = await provider.removeBackground(imageBuffer);

  timer.end('Background removal', { provider: provider.name });

  return {
    buffer: resultBuffer,
    extension: 'png',
    contentType: 'image/png',
  };
}
