import { BotContext, ToolName } from '../types';
import { beginImageWorkflow } from './shared';

export async function removeBgCommand(ctx: BotContext): Promise<void> {
  await beginImageWorkflow(ctx, ToolName.REMOVE_BG);
}

export async function upscaleCommand(ctx: BotContext): Promise<void> {
  await beginImageWorkflow(ctx, ToolName.UPSCALE);
}

export async function enhanceCommand(ctx: BotContext): Promise<void> {
  await beginImageWorkflow(ctx, ToolName.ENHANCE);
}

export async function ocrCommand(ctx: BotContext): Promise<void> {
  await beginImageWorkflow(ctx, ToolName.OCR);
}

export async function compressCommand(ctx: BotContext): Promise<void> {
  await beginImageWorkflow(ctx, ToolName.COMPRESS);
}
