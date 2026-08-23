# 🖼️ Image Toolkit Bot

A lightweight, modular, **stateless** Telegram bot providing image editing utilities — background removal, upscaling, enhancement, OCR, compression, format conversion, and resizing. Built with Node.js, TypeScript, Telegraf, and Sharp.

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Running Locally](#running-locally)
- [Deployment](#deployment)
- [Folder Structure](#folder-structure)
- [Adding a New Tool](#adding-a-new-tool)
- [Troubleshooting](#troubleshooting)

## Features

| Command | Description |
|---|---|
| `/start` | Welcome message and tool overview |
| `/help` | List all available tools |
| `/removebg` | Remove the background from an image → transparent PNG |
| `/upscale` | Increase image resolution |
| `/enhance` | Auto-improve sharpness, brightness, contrast |
| `/ocr` | Extract text from an image |
| `/compress` | Reduce file size while keeping good quality |
| `/convert` | Convert between PNG, JPG, WEBP |
| `/resize` | Resize to 512×512, 1024×1024, or a custom size |
| `/cancel` | Cancel the current operation |

**Conversation flow example:**

```
User: /removebg
Bot:  Please send the image.
User: [sends photo]
Bot:  ⬇️ Downloading image...
Bot:  ⚙️ Processing...
Bot:  ⬆️ Uploading result...
Bot:  ✅ Done! [returns transparent PNG]
```

## Architecture

The project follows a strict separation of concerns:

- **`commands/`** — one file per command; only responsible for kicking off a workflow (e.g. prompting for an image) or showing static text.
- **`handlers/`** — coordinate incoming photo/text messages: download → validate → call the right service → reply. **No business logic lives here.**
- **`services/`** — all actual image-processing / business logic. Each tool has its own service file, and network-dependent tools (`background.service.ts`, `upscale.service.ts`) use a **provider abstraction** so the underlying API can be swapped without touching any other code.
- **`middleware/`** — cross-cutting concerns: in-memory session tracking and rate limiting.
- **`utils/`** — logging, temp file management, image validation.
- **`config/`** — centralized environment variable loading.
- **`types/`** — shared TypeScript types/interfaces used across the app.

**Statelessness:** the bot uses **no database**. Multi-step conversations (e.g. "pick a format, then send an image") are tracked with a small in-memory `Map` that lives only for the process's lifetime — restarting the bot simply means the user re-runs a command. This satisfies the "stateless" requirement while still allowing a natural conversational flow.

## Installation

**Prerequisites:** Node.js 18+ and npm.

```bash
git clone <your-fork-url> image-toolkit-bot
cd image-toolkit-bot
npm install
cp .env.example .env
```

Then edit `.env` and add your bot token (see below).

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `BOT_TOKEN` | ✅ | Your Telegram bot token from [@BotFather](https://t.me/BotFather) |
| `REMOVE_BG_API_KEY` | ❌ | [remove.bg](https://www.remove.bg/api) API key. Without it, a lower-quality local fallback is used. |
| `UPSCALE_API_KEY` | ❌ | API key for your upscaling provider. Without it, a local Sharp-based fallback is used. |
| `UPSCALE_API_URL` | ❌ | Endpoint for the upscaling provider (defaults to DeepAI's `torch-srgan`). |
| `PORT` | ❌ | Port for the health-check server (default `3000`). |
| `NODE_ENV` | ❌ | `development` or `production`. |
| `MAX_IMAGE_SIZE_MB` | ❌ | Max accepted image size (default `15`). |
| `RATE_LIMIT_MAX_REQUESTS` | ❌ | Max requests per user per window (default `10`). |
| `RATE_LIMIT_WINDOW_MS` | ❌ | Rate limit window in ms (default `60000`). |
| `TEMP_DIR` | ❌ | Directory for temp files (default `./tmp`), auto-cleaned. |

**Getting a bot token:** message [@BotFather](https://t.me/BotFather) on Telegram, run `/newbot`, and follow the prompts.

## Running Locally

```bash
# Development (auto-restart on changes)
npm run dev

# Production build + run
npm run build
npm start

# Lint / format / type-check
npm run lint
npm run format
npm run typecheck
```

The bot uses **long polling** by default (no public URL needed for local dev). A small Express server also starts on `PORT` exposing `GET /health` for uptime checks.

## Deployment

### Option 1: Docker

```bash
docker build -t image-toolkit-bot .
docker run -d --env-file .env -p 3000:3000 --name image-toolkit-bot image-toolkit-bot
```

### Option 2: Any Node host (Railway, Render, Fly.io, a VPS, etc.)

1. Set the environment variables listed above in your host's dashboard.
2. Build: `npm run build`
3. Start: `npm start`
4. Ensure the process is kept alive (PM2, systemd, or the platform's own process manager) and that `/health` is used as the health-check path if your platform supports one.

### CI/CD

A GitHub Actions workflow (`.github/workflows/ci.yml`) runs formatting checks, linting, type-checking, and a build on every push/PR to `main`.

## Folder Structure

```
image-toolkit-bot/
├── src/
│   ├── commands/       # One file per Telegram command (thin, no business logic)
│   ├── handlers/       # Coordinates photo/text messages → calls services → replies
│   ├── services/       # All image-processing business logic + provider abstractions
│   ├── utils/          # Logger, temp file manager, image validation
│   ├── config/         # Environment variable loading
│   ├── types/          # Shared TypeScript types
│   ├── middleware/     # Session tracking, rate limiting
│   ├── bot.ts          # Wires up Telegraf: middleware, commands, handlers
│   ├── server.ts       # Express health-check server
│   └── index.ts        # Application entry point
├── .env.example
├── Dockerfile
├── package.json
├── tsconfig.json
└── README.md
```

## Adding a New Tool

Say you want to add a `/watermark` tool. You don't need to touch existing files' internals — just add:

1. **Type:** add `WATERMARK = 'watermark'` to the `ToolName` enum in `src/types/index.ts`.
2. **Service:** create `src/services/watermark.service.ts` exporting an `async function watermarkImage(buffer): Promise<ServiceResult>`. Put all image logic here.
3. **Command:** create `src/commands/watermark.ts` (or add to `simpleTools.ts`) with a handler that calls `beginImageWorkflow(ctx, ToolName.WATERMARK)`.
4. **Dispatch:** add a `case ToolName.WATERMARK:` branch in `runImageTool()` inside `src/handlers/photoHandler.ts`.
5. **Register:** add `bot.command('watermark', watermarkCommand)` in `src/bot.ts`.
6. **Docs:** add a line to the `/start` and `/help` messages.

That's the whole surface area — each layer has exactly one job, so new tools slot in predictably.

## Troubleshooting

**Bot doesn't respond at all**
- Check `BOT_TOKEN` is correct and the bot isn't already running elsewhere (Telegram only allows one active polling connection per token).

**"I couldn't read that file as an image"**
- The file may be corrupted or an unsupported format. Supported inputs: JPG, PNG, WEBP, GIF, TIFF, BMP.

**Background removal / upscaling quality is poor**
- You're likely using the local fallback provider. Set `REMOVE_BG_API_KEY` / `UPSCALE_API_KEY` to use a real AI provider.

**OCR returns "No readable text was found"**
- Try a higher-resolution, higher-contrast image. Tesseract.js works best on clear, front-facing text.

**"You're sending requests too quickly"**
- You've hit the rate limit. Wait for the cooldown shown, or raise `RATE_LIMIT_MAX_REQUESTS` / `RATE_LIMIT_WINDOW_MS` in `.env`.

**Docker build fails on `sharp`**
- Make sure you're building on the same architecture you'll deploy to, or use Docker's `--platform` flag; `sharp` ships prebuilt binaries for common platforms via npm.

**Temp files piling up**
- The janitor sweeps files older than 15 minutes every 5 minutes automatically (see `src/utils/fileManager.ts`). Verify `TEMP_DIR` is writable.

---

Contributions welcome — see [Adding a New Tool](#adding-a-new-tool) to get started.
