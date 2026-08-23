import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

/**
 * Reads an environment variable, throwing a clear error if it is required
 * but missing. Centralizing this avoids scattered `process.env` access
 * (and scattered bugs) throughout the codebase.
 */
function readEnv(name: string, required: boolean, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (required && (!value || value.trim() === '')) {
    throw new Error(
      `Missing required environment variable "${name}". Did you copy .env.example to .env?`,
    );
  }
  return value ?? '';
}

function readNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const env = {
  BOT_TOKEN: readEnv('BOT_TOKEN', true),

  REMOVE_BG_API_KEY: readEnv('REMOVE_BG_API_KEY', false),

  UPSCALE_API_KEY: readEnv('UPSCALE_API_KEY', false),
  UPSCALE_API_URL: readEnv('UPSCALE_API_URL', false, 'https://api.deepai.org/api/torch-srgan'),

  PORT: readNumber('PORT', 3000),
  NODE_ENV: readEnv('NODE_ENV', false, 'development'),

  MAX_IMAGE_SIZE_MB: readNumber('MAX_IMAGE_SIZE_MB', 15),

  RATE_LIMIT_MAX_REQUESTS: readNumber('RATE_LIMIT_MAX_REQUESTS', 10),
  RATE_LIMIT_WINDOW_MS: readNumber('RATE_LIMIT_WINDOW_MS', 60_000),

  TEMP_DIR: path.resolve(process.cwd(), readEnv('TEMP_DIR', false, './tmp')),
};

export const isProduction = env.NODE_ENV === 'production';
