import { BotContext } from '../types';
import { escapeMarkdownV2 } from './shared';

const HELP_MESSAGE = `❓ *Image Toolkit Bot — Help*

*🧰 Tools*
🪄 /removebg — Remove background → transparent PNG
🔍 /upscale — Upscale to a higher resolution
✨ /enhance — Auto-improve sharpness/brightness/contrast
📝 /ocr — Extract text from an image
🗜️ /compress — Shrink file size, keep quality
🔄 /convert — Convert between PNG / JPG / WEBP
📐 /resize — Resize (presets or custom WxH)
❌ /cancel — Stop whatever you're currently doing

*💡 Tips*
• Each tool works the same way: run the command, then send the image.
• Only one operation runs at a time per chat.
• Max image size: see the bot description, typically 15MB.
• If something goes wrong, I'll tell you what happened — just try again.

Need to start over? Just send /cancel at any time.`;

export async function helpCommand(ctx: BotContext): Promise<void> {
  await ctx.replyWithMarkdownV2(escapeMarkdownV2(HELP_MESSAGE));
}
