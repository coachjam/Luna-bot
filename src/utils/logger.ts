/**
 * A tiny dependency-free structured logger. Keeps the project light
 * (no winston/pino needed) while still giving consistent, timestamped,
 * greppable log lines with levels.
 */
type LogLevel = 'info' | 'warn' | 'error' | 'debug';

function timestamp(): string {
  return new Date().toISOString();
}

function format(level: LogLevel, message: string, meta?: Record<string, unknown>): string {
  const base = `[${timestamp()}] [${level.toUpperCase()}] ${message}`;
  if (!meta || Object.keys(meta).length === 0) return base;
  try {
    return `${base} ${JSON.stringify(meta)}`;
  } catch {
    return base;
  }
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>): void {
    console.log(format('info', message, meta));
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    console.warn(format('warn', message, meta));
  },
  error(message: string, meta?: Record<string, unknown>): void {
    console.error(format('error', message, meta));
  },
  debug(message: string, meta?: Record<string, unknown>): void {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(format('debug', message, meta));
    }
  },

  /**
   * Logs how long an operation took. Use with `const t = logger.time()`
   * then `t.end('label')` when the operation finishes.
   */
  time(): { end: (label: string, meta?: Record<string, unknown>) => void } {
    const start = Date.now();
    return {
      end(label: string, meta?: Record<string, unknown>) {
        const durationMs = Date.now() - start;
        logger.info(`${label} completed`, { ...meta, durationMs });
      },
    };
  },
};
