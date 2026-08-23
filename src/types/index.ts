import { Context } from 'telegraf';
import { Update } from 'telegraf/typings/core/types/typegram';

/**
 * The set of image tools the bot supports. Adding a new tool starts with
 * adding a value here - TypeScript will then guide you to every place
 * that needs updating (session handling, command registration, etc.)
 */
export enum ToolName {
  REMOVE_BG = 'removebg',
  UPSCALE = 'upscale',
  ENHANCE = 'enhance',
  OCR = 'ocr',
  COMPRESS = 'compress',
  CONVERT = 'convert',
  RESIZE = 'resize',
}

/** Supported output formats for the /convert tool. */
export type ImageFormat = 'png' | 'jpeg' | 'webp';

/**
 * Extra sub-state needed by tools whose workflow requires more than one
 * step. Currently only /convert (pick format) and /resize (pick size)
 * need this; everything else just needs an image.
 */
export interface PendingToolExtras {
  /** For /convert: the format the user picked, set before we ask for the image. */
  targetFormat?: ImageFormat;
  /** For /resize: the target dimensions, set before we ask for the image. */
  targetWidth?: number;
  targetHeight?: number;
}

/**
 * In-memory (non-persistent) session tracking what a given chat is
 * currently doing. This is intentionally ephemeral - the bot is stateless
 * across restarts and uses no database, per the project requirements.
 */
export interface SessionState {
  /** The tool currently awaiting an image/input from the user, if any. */
  pendingTool?: ToolName;
  /** Sub-state for multi-step tools (see PendingToolExtras). */
  extras?: PendingToolExtras;
  /** Timestamp (ms) the pending operation was started, used for timeouts. */
  startedAt?: number;
}

/** Telegraf context extended with our custom session field. */
export interface BotContext extends Context<Update> {
  session: SessionState;
}

/** Standard result shape returned by every image-processing service. */
export interface ServiceResult {
  /** Processed image bytes. */
  buffer: Buffer;
  /** File extension without dot, e.g. "png". */
  extension: string;
  /** Telegram MIME-ish content description, used for captions/logs. */
  contentType: string;
}

/** Result shape for the OCR service, which returns text rather than an image. */
export interface OcrResult {
  text: string;
  confidence: number;
}

/**
 * A typed application error that carries a user-friendly message.
 * Services and handlers throw this so the top-level error handler can
 * show something helpful instead of a stack trace.
 */
export class AppError extends Error {
  public readonly userMessage: string;
  public readonly cause?: unknown;

  constructor(userMessage: string, cause?: unknown) {
    super(userMessage);
    this.name = 'AppError';
    this.userMessage = userMessage;
    this.cause = cause;
  }
}
