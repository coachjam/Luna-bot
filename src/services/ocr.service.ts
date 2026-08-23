import { createWorker } from 'tesseract.js';
import sharp from 'sharp';
import { AppError, OcrResult } from '../types';
import { logger } from '../utils/logger';

/**
 * Extracts text from an image using Tesseract.js (a pure-JS port of the
 * Tesseract OCR engine - no native binary or external API required).
 *
 * A fresh worker is created per request rather than kept as a long-lived
 * singleton. This keeps the service stateless and avoids concurrency
 * issues if multiple users run /ocr at the same time; the cost is a
 * small startup overhead per request, which is an acceptable trade-off
 * for a lightweight utility bot.
 */
export async function extractText(imageBuffer: Buffer): Promise<OcrResult> {
  const timer = logger.time();

  // Light pre-processing improves OCR accuracy: grayscale + normalize
  // contrast tends to help Tesseract read real-world photos of text.
  const preprocessed = await sharp(imageBuffer).grayscale().normalize().png().toBuffer();

  const worker = await createWorker('eng');

  try {
    const {
      data: { text, confidence },
    } = await worker.recognize(preprocessed);

    timer.end('OCR extraction', { confidence });

    const trimmed = text.trim();
    if (!trimmed) {
      throw new AppError('No readable text was found in that image.');
    }

    return { text: trimmed, confidence };
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error('OCR processing failed', { error: (err as Error).message });
    throw new AppError('Something went wrong while reading text from that image.', err);
  } finally {
    await worker.terminate();
  }
}
