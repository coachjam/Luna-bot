import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import { env } from '../config/env';
import { logger } from './logger';

/**
 * Handles creation and cleanup of temporary files. The bot processes
 * images mostly in-memory (as Buffers), but a temp directory is still
 * useful for larger files / OCR / debugging. Everything written here is
 * automatically removed after use, and a periodic sweep clears anything
 * left behind by crashed requests.
 */

async function ensureTempDir(): Promise<void> {
  await fs.mkdir(env.TEMP_DIR, { recursive: true });
}

/** Generates a unique temp file path with the given extension (no dot). */
export function tempFilePath(extension: string): string {
  return path.join(env.TEMP_DIR, `${randomUUID()}.${extension}`);
}

/** Writes a buffer to a new temp file and returns its path. */
export async function writeTempFile(buffer: Buffer, extension: string): Promise<string> {
  await ensureTempDir();
  const filePath = tempFilePath(extension);
  await fs.writeFile(filePath, buffer);
  return filePath;
}

/** Deletes a temp file, swallowing errors (e.g. already deleted). */
export async function cleanupFile(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
  } catch (err) {
    // Not fatal - the file may already be gone.
    logger.debug('Temp file cleanup skipped', {
      filePath,
      reason: (err as Error).message,
    });
  }
}

/** Deletes multiple temp files, ignoring individual failures. */
export async function cleanupFiles(filePaths: string[]): Promise<void> {
  await Promise.all(filePaths.map((f) => cleanupFile(f)));
}

/**
 * Removes any temp files older than `maxAgeMs`. Intended to be run on a
 * timer so that files from crashed/aborted requests don't accumulate.
 */
export async function sweepStaleTempFiles(maxAgeMs = 15 * 60 * 1000): Promise<void> {
  await ensureTempDir();
  const entries = await fs.readdir(env.TEMP_DIR).catch(() => []);
  const now = Date.now();

  await Promise.all(
    entries.map(async (name) => {
      const filePath = path.join(env.TEMP_DIR, name);
      try {
        const stats = await fs.stat(filePath);
        if (now - stats.mtimeMs > maxAgeMs) {
          await fs.unlink(filePath);
          logger.debug('Swept stale temp file', { filePath });
        }
      } catch {
        // Ignore files that vanish mid-sweep.
      }
    }),
  );
}

/** Starts a recurring background sweep of stale temp files. */
export function startTempFileJanitor(intervalMs = 5 * 60 * 1000): NodeJS.Timeout {
  return setInterval(() => {
    sweepStaleTempFiles().catch((err) =>
      logger.warn('Temp file sweep failed', { error: (err as Error).message }),
    );
  }, intervalMs);
}
