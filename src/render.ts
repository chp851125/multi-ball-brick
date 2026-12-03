import type { AimPath } from './aim';
import type { Block } from './blocks';
import {
  AIM_DASH,
  AIM_LINE_WIDTH,
  AIM_MARKER_RADIUS,
  BALL_RADIUS,
  BALL_REST_Y,
  BLOCK_FONT,
  BLOCK_LINE_WIDTH,
  COLORS,
  DEBUG_FONT,
  DEBUG_Y,
  FLOOR_LINE_WIDTH,
  FLOOR_Y,
  HUD_FONT,
  HUD_MARGIN,
  HUD_Y,
  ITEM_LINE_WIDTH,
  ITEM_PLUS_SIZE,
  ITEM_RADIUS,
  LAUNCHER_RADIUS,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
} from './config';
import type { Game } from './game';
import type { Item } from './items';

export function render(
  ctx: CanvasRenderingContext2D,
  game: Game,
  aimPath: AimPath | null,
  debug: boolean,
): void {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.strokeStyle = COLORS.floorLine;
  ctx.lineWidth = FLOOR_LINE_WIDTH;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(LOGICAL_WIDTH, FLOOR_Y);
  ctx.stroke();

  drawHud(ctx, game);
  if (debug) drawDebug(ctx, game);
  drawBlocks(ctx, game.blocks);
  drawItems(ctx, game.items);
  if (aimPath) drawAimPath(ctx, aimPath);
  drawCircle(ctx, game.launcherX, BALL_REST_Y, LAUNCHER_RADIUS, COLORS.launcher);
  for (const ball of game.balls) {
    drawCircle(ctx, ball.position.x, ball.position.y, BALL_RADIUS, COLORS.ball);
  }
}

function drawBlocks(ctx: CanvasRenderingContext2D, blocks: readonly Block[]): void {
  ctx.font = BLOCK_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = BLOCK_LINE_WIDTH;
  ctx.strokeStyle = COLORS.blockStroke;
  const inset = BLOCK_LINE_WIDTH / 2;
  for (const { x, y, width, height, hp } of blocks) {
    // 外框畫在碰撞範圍內側,看到的邊緣就是碰撞邊緣
    ctx.fillStyle = COLORS.blockFill;
    ctx.fillRect(x, y, width, height);
    ctx.strokeRect(x + inset, y + inset, width - BLOCK_LINE_WIDTH, height - BLOCK_LINE_WIDTH);
    ctx.fillStyle = COLORS.blockText;
    ctx.fillText(String(hp), x + width / 2, y + height / 2);
  }
}

function drawItems(ctx: CanvasRenderingContext2D, items: readonly Item[]): void {
  ctx.strokeStyle = COLORS.item;
  ctx.lineWidth = ITEM_LINE_WIDTH;
  for (const { x, y } of items) {
    ctx.beginPath();
    ctx.arc(x, y, ITEM_RADIUS, 0, Math.PI * 2);
    ctx.moveTo(x - ITEM_PLUS_SIZE, y);
    ctx.lineTo(x + ITEM_PLUS_SIZE, y);
    ctx.moveTo(x, y - ITEM_PLUS_SIZE);
    ctx.lineTo(x, y + ITEM_PLUS_SIZE);
    ctx.stroke();
  }
}

function drawHud(ctx: CanvasRenderingContext2D, game: Game): void {
  ctx.fillStyle = COLORS.hudText;
  ctx.font = HUD_FONT;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`回合 ${game.round}`, HUD_MARGIN, HUD_Y);
  ctx.textAlign = 'right';
  ctx.fillText(`球數 ${game.ballCount}`, LOGICAL_WIDTH - HUD_MARGIN, HUD_Y);
}

/** 網址帶 ?debug 時顯示,調數值用 */
function drawDebug(ctx: CanvasRenderingContext2D, game: Game): void {
  ctx.fillStyle = COLORS.debugText;
  ctx.font = DEBUG_FONT;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(
    `[debug] 回合 ${game.round} / 球數 ${game.ballCount} / 剩餘方塊 ${game.blocks.length}`,
    HUD_MARGIN,
    DEBUG_Y,
  );
}

function drawAimPath(ctx: CanvasRenderingContext2D, { points, hitsBlock }: AimPath): void {
  ctx.save();
  ctx.strokeStyle = COLORS.aimLine;
  ctx.lineWidth = AIM_LINE_WIDTH;
  ctx.setLineDash(AIM_DASH);
  ctx.beginPath();
  for (const { x, y } of points) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.restore();
  if (!hitsBlock) return;
  const end = points[points.length - 1];
  drawCircle(ctx, end.x, end.y, AIM_MARKER_RADIUS, COLORS.aimMarker);
}

function drawCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}
