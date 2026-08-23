import { BotContext } from '../types';
import { escapeMarkdownV2 } from './shared';

const WELCOME_MESSAGE = `👋 *Welcome to Image Toolkit Bot!*

I'm your all-in-one image editing assistant right here in Telegram. Send me a command, then send an image, and I'll take care of the rest.

*🧰 Available Tools*

🪄 /removebg — Remove the background from an image
🔍 /upscale — Increase image resolution
✨ /enhance — Improve sharpness, brightness & contrast
📝 /ocr — Extract text from an image
🗜️ /compress — Reduce file size, keep quality
🔄 /convert — Convert between PNG, JPG, and WEBP
📐 /resize — Resize to a preset or custom size
❌ /cancel — Cancel the current operation
❓ /help — Show this tool list again

*How it works:*
1️⃣ Run a command, e.g. /removebg
2️⃣ Send the image when I ask for it
3️⃣ I'll process it and send back the result

Let's get started — pick a tool above! 🚀`;

export async function startCommand(ctx: BotContext): Promise<void> {
  await ctx.replyWithMarkdownV2(escapeMarkdownV2(WELCOME_MESSAGE));
}
