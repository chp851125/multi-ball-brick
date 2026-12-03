import type { AimDrag, AimPath } from './aim';
import { BALL_TYPE_NAMES, itemSpecForRound, nextSpecialRound, type BallType } from './ballTypes';
import type { Block } from './blocks';
import {
  AIM_DASH,
  AIM_LINE_WIDTH,
  BALL_RADIUS,
  BALL_REST_Y,
  BALL_TYPE_COLORS,
  BLOCK_FONT,
  BLOCK_LINE_WIDTH,
  COLORS,
  DEBUG_AIM_Y,
  DEBUG_BALLS_X,
  DEBUG_BALLS_Y,
  DEBUG_FONT,
  DEBUG_LINE_HEIGHT,
  DEBUG_Y,
  FLOOR_LINE_WIDTH,
  FLOOR_Y,
  GLOW_ALPHA,
  GLOW_SPREAD,
  HUD_LABEL_FONT,
  HUD_LABEL_Y,
  HUD_MARGIN,
  HUD_VALUE_FONT,
  HUD_VALUE_Y,
  ITEM_ARROW_SIZE,
  ITEM_LINE_WIDTH,
  ITEM_PLUS_SIZE,
  ITEM_RADIUS,
  ITEM_SYMBOL_SIZE,
  LAUNCHER_RADIUS,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PLAY_TOP,
  blockTier,
} from './config';
import type { Game } from './game';
import type { Item } from './items';
import { drawParticles, type Particles } from './particles';

export function render(
  ctx: CanvasRenderingContext2D,
  game: Game,
  aimPath: AimPath | null,
  particles: Particles,
  glow: boolean,
  /** null 表示未開 ?debug */
  debug: { aim: AimDrag | null } | null,
): void {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // HUD 下緣的細分隔線與底線
  // 分隔線畫在 HUD 內側,線的下緣就是遊戲區上邊界
  drawHorizontalLine(ctx, PLAY_TOP - 0.5, COLORS.gridLine, 1, glow);
  drawHorizontalLine(ctx, FLOOR_Y, COLORS.floorLine, FLOOR_LINE_WIDTH, glow);

  drawHud(ctx, game, glow);
  if (debug) drawDebug(ctx, game);
  drawBlocks(ctx, game.blocks, glow);
  drawItems(ctx, game.items, glow);
  if (aimPath) drawAimPath(ctx, aimPath, glow);
  drawCircle(ctx, game.launcherX, BALL_REST_Y, LAUNCHER_RADIUS, COLORS.launcher, glow);
  for (const { position, spec } of game.balls) {
    drawCircle(ctx, position.x, position.y, BALL_RADIUS, BALL_TYPE_COLORS[spec.type], glow);
  }
  drawParticles(ctx, particles, glow);
  if (debug?.aim) drawAimDebug(ctx, debug.aim);
}

/** 描目前路徑;開啟發光時先在下面墊一圈較寬的半透明線 */
function strokeNeon(ctx: CanvasRenderingContext2D, width: number, glow: boolean): void {
  if (glow) {
    ctx.globalAlpha = GLOW_ALPHA;
    ctx.lineWidth = width + GLOW_SPREAD;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawHorizontalLine(
  ctx: CanvasRenderingContext2D,
  y: number,
  color: string,
  width: number,
  glow: boolean,
): void {
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(LOGICAL_WIDTH, y);
  strokeNeon(ctx, width, glow);
}

function drawBlocks(ctx: CanvasRenderingContext2D, blocks: readonly Block[], glow: boolean): void {
  ctx.font = BLOCK_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const inset = BLOCK_LINE_WIDTH / 2;
  for (const { x, y, width, height, hp } of blocks) {
    // 外框畫在碰撞範圍內側,看到的邊緣就是碰撞邊緣
    const { stroke, fill } = blockTier(hp);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.rect(x + inset, y + inset, width - BLOCK_LINE_WIDTH, height - BLOCK_LINE_WIDTH);
    strokeNeon(ctx, BLOCK_LINE_WIDTH, glow);
    ctx.fillStyle = COLORS.blockText;
    ctx.fillText(String(hp), x + width / 2, y + height / 2);
  }
}

function drawItems(ctx: CanvasRenderingContext2D, items: readonly Item[], glow: boolean): void {
  for (const { x, y, spec } of items) {
    ctx.strokeStyle = BALL_TYPE_COLORS[spec.type];
    ctx.fillStyle = COLORS.itemFill;
    ctx.beginPath();
    ctx.arc(x, y, ITEM_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    strokeNeon(ctx, ITEM_LINE_WIDTH, glow);
    // 符號另開路徑,填色時才不會把外圈一起填滿
    ctx.beginPath();
    traceItemSymbol(ctx, spec.type, x, y);
    ctx.stroke();
  }
}

/** 把道具圓圈內的符號加進目前路徑:一般「+」、重擊「!」、相鄰「◆」、直排「↕」、橫排「↔」 */
function traceItemSymbol(ctx: CanvasRenderingContext2D, type: BallType, x: number, y: number): void {
  const size = ITEM_SYMBOL_SIZE;
  const arrow = ITEM_ARROW_SIZE;
  const line = (...points: [number, number][]): void => {
    points.forEach(([dx, dy], index) => {
      if (index === 0) ctx.moveTo(x + dx, y + dy);
      else ctx.lineTo(x + dx, y + dy);
    });
  };
  switch (type) {
    case 'normal':
      line([-ITEM_PLUS_SIZE, 0], [ITEM_PLUS_SIZE, 0]);
      line([0, -ITEM_PLUS_SIZE], [0, ITEM_PLUS_SIZE]);
      break;
    case 'heavy':
      line([0, -size], [0, 1]);
      line([0, size - 2], [0, size]);
      break;
    case 'adjacent':
      line([0, -size], [size, 0], [0, size], [-size, 0]);
      ctx.closePath();
      // 菱形是實心的
      ctx.fillStyle = BALL_TYPE_COLORS[type];
      ctx.fill();
      break;
    case 'column':
      line([0, -size], [0, size]);
      line([-arrow, -size + arrow], [0, -size], [arrow, -size + arrow]);
      line([-arrow, size - arrow], [0, size], [arrow, size - arrow]);
      break;
    case 'row':
      line([-size, 0], [size, 0]);
      line([-size + arrow, -arrow], [-size, 0], [-size + arrow, arrow]);
      line([size - arrow, -arrow], [size, 0], [size - arrow, arrow]);
      break;
  }
}

function drawHud(ctx: CanvasRenderingContext2D, game: Game, glow: boolean): void {
  const columns: [string, number, CanvasTextAlign, number, string][] = [
    ['回合', game.round, 'left', HUD_MARGIN, COLORS.hudText],
    ['總分', game.score.total, 'center', LOGICAL_WIDTH / 2, COLORS.hudScore],
    ['球數', game.queue.length, 'right', LOGICAL_WIDTH - HUD_MARGIN, COLORS.hudText],
  ];
  ctx.textBaseline = 'middle';
  for (const [label, value, align, x, color] of columns) {
    ctx.textAlign = align;
    ctx.fillStyle = COLORS.hudLabel;
    ctx.font = HUD_LABEL_FONT;
    ctx.fillText(label, x, HUD_LABEL_Y);
    ctx.fillStyle = color;
    ctx.font = HUD_VALUE_FONT;
    if (glow) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = GLOW_ALPHA;
      ctx.lineWidth = GLOW_SPREAD;
      ctx.lineJoin = 'round';
      ctx.strokeText(String(value), x, HUD_VALUE_Y);
      ctx.globalAlpha = 1;
      ctx.lineJoin = 'miter';
    }
    ctx.fillText(String(value), x, HUD_VALUE_Y);
  }
}

/** 網址帶 ?debug 時顯示,調數值用 */
function drawDebug(ctx: CanvasRenderingContext2D, game: Game): void {
  ctx.fillStyle = COLORS.debugText;
  ctx.font = DEBUG_FONT;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(
    `[debug] 回合 ${game.round} / 球數 ${game.queue.length} / 剩餘方塊 ${game.blocks.length}`,
    HUD_MARGIN,
    DEBUG_Y,
  );

  const next = nextSpecialRound(game.round);
  const { type, power } = itemSpecForRound(next);
  const counts = (Object.keys(BALL_TYPE_NAMES) as BallType[]).map(
    (kind) => `${BALL_TYPE_NAMES[kind]}${game.queue.filter((spec) => spec.type === kind).length}`,
  );
  const lines = [
    `下個特效+:回合 ${next} ${BALL_TYPE_NAMES[type]}(${power})`,
    counts.slice(0, 3).join(' '),
    counts.slice(3).join(' '),
  ];
  lines.forEach((text, index) => {
    ctx.fillText(text, DEBUG_BALLS_X, DEBUG_BALLS_Y + index * DEBUG_LINE_HEIGHT);
  });
}

/** 拖曳中顯示原始角度與實際瞄準角度(右方 0 度、正上方 90 度),「-」表示取消中 */
function drawAimDebug(ctx: CanvasRenderingContext2D, { raw, angle }: AimDrag): void {
  const degrees = (value: number | null): string =>
    value === null ? '-' : `${((value * 180) / Math.PI).toFixed(1)}°`;
  ctx.fillStyle = COLORS.debugText;
  ctx.font = DEBUG_FONT;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`[debug] 原始 ${degrees(raw)} / 瞄準 ${degrees(angle)}`, HUD_MARGIN, DEBUG_AIM_Y);
}

function drawAimPath(ctx: CanvasRenderingContext2D, { points }: AimPath, glow: boolean): void {
  ctx.save();
  ctx.strokeStyle = COLORS.aimLine;
  ctx.setLineDash(AIM_DASH);
  ctx.beginPath();
  for (const { x, y } of points) ctx.lineTo(x, y);
  strokeNeon(ctx, AIM_LINE_WIDTH, glow);
  ctx.restore();
}

function drawCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  glow: boolean,
): void {
  ctx.fillStyle = color;
  if (glow) {
    ctx.globalAlpha = GLOW_ALPHA;
    ctx.beginPath();
    ctx.arc(x, y, radius + GLOW_SPREAD / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}
