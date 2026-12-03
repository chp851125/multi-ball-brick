import type { AimDrag, AimPath } from './aim';
import {
  BALL_TYPE_NAMES,
  heavyDamage,
  itemSpecForRound,
  nextSpecialRound,
  type BallType,
} from './ballTypes';
import type { Block } from './blocks';
import {
  AIM_DASH,
  AIM_LINE_WIDTH,
  BALL_COUNT_FONT,
  BALL_COUNT_GAP,
  BALL_COUNT_MARGIN,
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
  DEBUG_PERF_Y,
  DEBUG_Y,
  FLOOR_LINE_WIDTH,
  FLOOR_Y,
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
import { drawHitEffects, type HitEffects } from './hitEffects';
import type { Item } from './items';
import { drawParticles, type Particles } from './particles';
import type { Perf } from './perf';

export interface DebugInfo {
  aim: AimDrag | null;
  perf: Perf;
}

export function render(
  ctx: CanvasRenderingContext2D,
  game: Game,
  aimPath: AimPath | null,
  particles: Particles,
  hitEffects: HitEffects,
  /** null 表示未開 ?debug */
  debug: DebugInfo | null,
): void {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // HUD 下緣的細分隔線與底線
  // 分隔線畫在 HUD 內側,線的下緣就是遊戲區上邊界
  drawHorizontalLine(ctx, PLAY_TOP - 0.5, COLORS.gridLine, 1);
  drawHorizontalLine(ctx, FLOOR_Y, COLORS.floorLine, FLOOR_LINE_WIDTH);

  drawHud(ctx, game);
  if (debug) drawDebug(ctx, game, debug.perf);
  drawBlocks(ctx, game.blocks);
  // 蓋在方塊上、壓在道具與球下面,「+」和球才不會被色條蓋住
  drawHitEffects(ctx, hitEffects);
  drawItems(ctx, game.items);
  if (aimPath) drawAimPath(ctx, aimPath);
  drawCircle(ctx, game.launcherX, BALL_REST_Y, LAUNCHER_RADIUS, COLORS.launcher);
  for (const { position, spec } of game.balls) {
    drawCircle(ctx, position.x, position.y, BALL_RADIUS, BALL_TYPE_COLORS[spec.type]);
  }
  drawBallCount(ctx, game);
  drawParticles(ctx, particles);
  if (debug?.aim) drawAimDebug(ctx, debug.aim);
}

/** 發射點上方的小字:瞄準時是持有球數,發射中是還沒射出的球數,射完就不顯示 */
function drawBallCount(ctx: CanvasRenderingContext2D, game: Game): void {
  if (game.over) return;
  const count = game.queue.length - (game.volley?.launched ?? 0);
  if (count <= 0) return;
  // 發射點貼著左右邊時,文字往內挪才不會被切掉
  const x = Math.min(Math.max(game.launcherX, BALL_COUNT_MARGIN), LOGICAL_WIDTH - BALL_COUNT_MARGIN);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = BALL_COUNT_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`×${count}`, x, BALL_REST_Y - LAUNCHER_RADIUS - BALL_COUNT_GAP);
}

function drawHorizontalLine(
  ctx: CanvasRenderingContext2D,
  y: number,
  color: string,
  width: number,
): void {
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(LOGICAL_WIDTH, y);
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawBlocks(ctx: CanvasRenderingContext2D, blocks: readonly Block[]): void {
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
    ctx.lineWidth = BLOCK_LINE_WIDTH;
    ctx.stroke();
    ctx.fillStyle = COLORS.blockText;
    ctx.fillText(String(hp), x + width / 2, y + height / 2);
  }
}

function drawItems(ctx: CanvasRenderingContext2D, items: readonly Item[]): void {
  for (let i = 0; i < items.length; i++) {
    const { x, y, spec } = items[i];
    ctx.strokeStyle = BALL_TYPE_COLORS[spec.type];
    ctx.fillStyle = COLORS.itemFill;
    ctx.beginPath();
    ctx.arc(x, y, ITEM_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = ITEM_LINE_WIDTH;
    ctx.stroke();
    // 符號另開路徑,填色時才不會把外圈一起填滿
    ctx.beginPath();
    traceItemSymbol(ctx, spec.type, x, y);
    ctx.stroke();
  }
}

const S = ITEM_SYMBOL_SIZE;
const A = ITEM_ARROW_SIZE;
const P = ITEM_PLUS_SIZE;
/**
 * 道具圓圈內的符號:一般「+」、重擊「!」、相鄰「◆」、直排「↕」、橫排「↔」。
 * 每個符號是幾條折線,每條折線是相對中心的 x, y 交錯排列。只建立一次。
 */
const ITEM_SYMBOLS: Record<BallType, readonly (readonly number[])[]> = {
  normal: [[-P, 0, P, 0], [0, -P, 0, P]],
  heavy: [[0, -S, 0, 1], [0, S - 2, 0, S]],
  adjacent: [[0, -S, S, 0, 0, S, -S, 0]],
  column: [[0, -S, 0, S], [-A, -S + A, 0, -S, A, -S + A], [-A, S - A, 0, S, A, S - A]],
  row: [[-S, 0, S, 0], [-S + A, -A, -S, 0, -S + A, A], [S - A, -A, S, 0, S - A, A]],
};

/** 把道具符號加進目前路徑 */
function traceItemSymbol(ctx: CanvasRenderingContext2D, type: BallType, x: number, y: number): void {
  const lines = ITEM_SYMBOLS[type];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    ctx.moveTo(x + line[0], y + line[1]);
    for (let j = 2; j < line.length; j += 2) ctx.lineTo(x + line[j], y + line[j + 1]);
  }
  if (type === 'adjacent') {
    ctx.closePath();
    // 菱形是實心的
    ctx.fillStyle = BALL_TYPE_COLORS[type];
    ctx.fill();
  }
}

function drawHud(ctx: CanvasRenderingContext2D, game: Game): void {
  ctx.textBaseline = 'middle';
  drawHudColumn(ctx, '回合', game.round, 'left', HUD_MARGIN, COLORS.hudText);
  drawHudColumn(ctx, '總分', game.score.total, 'center', LOGICAL_WIDTH / 2, COLORS.hudScore);
  drawHudColumn(ctx, '球數', game.queue.length, 'right', LOGICAL_WIDTH - HUD_MARGIN, COLORS.hudText);
}

function drawHudColumn(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: number,
  align: CanvasTextAlign,
  x: number,
  color: string,
): void {
  ctx.textAlign = align;
  ctx.fillStyle = COLORS.hudLabel;
  ctx.font = HUD_LABEL_FONT;
  ctx.fillText(label, x, HUD_LABEL_Y);
  ctx.fillStyle = color;
  ctx.font = HUD_VALUE_FONT;
  ctx.fillText(String(value), x, HUD_VALUE_Y);
}

/** 網址帶 ?debug 時顯示,調數值用 */
function drawDebug(ctx: CanvasRenderingContext2D, game: Game, perf: Perf): void {
  ctx.fillStyle = COLORS.debugText;
  ctx.font = DEBUG_FONT;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(
    `[debug] 回合 ${game.round} / 球數 ${game.queue.length} / 剩餘方塊 ${game.blocks.length}`,
    HUD_MARGIN,
    DEBUG_Y,
  );

  ctx.fillText(
    `[debug] ${perf.summary} / 本格 ${perf.lastMs.toFixed(1)} ms`,
    HUD_MARGIN,
    DEBUG_PERF_Y,
  );

  const next = nextSpecialRound(game.round);
  const { type, power } = itemSpecForRound(next);
  const counts = (Object.keys(BALL_TYPE_NAMES) as BallType[]).map(
    (kind) => `${BALL_TYPE_NAMES[kind]}${game.queue.filter((spec) => spec.type === kind).length}`,
  );
  const lines = [
    `特效+:回合 ${next} ${BALL_TYPE_NAMES[type]}(${type === 'heavy' ? heavyDamage(next) : power})`,
    counts.slice(0, 3).join(' '),
    counts.slice(3).join(' '),
  ];
  lines.forEach((text, index) => {
    ctx.fillText(text, DEBUG_BALLS_X, DEBUG_BALLS_Y + index * DEBUG_LINE_HEIGHT);
  });
}

/** 拖曳中顯示瞄準角度(右方 0 度、正上方 90 度),「-」表示取消中 */
function drawAimDebug(ctx: CanvasRenderingContext2D, { angle }: AimDrag): void {
  const text = angle === null ? '-' : `${((angle * 180) / Math.PI).toFixed(1)}°`;
  ctx.fillStyle = COLORS.debugText;
  ctx.font = DEBUG_FONT;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`[debug] 瞄準 ${text}`, HUD_MARGIN, DEBUG_AIM_Y);
}

function drawAimPath(ctx: CanvasRenderingContext2D, { points, count }: AimPath): void {
  ctx.save();
  ctx.strokeStyle = COLORS.aimLine;
  ctx.setLineDash(AIM_DASH);
  ctx.beginPath();
  // 空路徑上的第一個 lineTo 等同 moveTo
  for (let i = 0; i < count; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.lineWidth = AIM_LINE_WIDTH;
  ctx.stroke();
  ctx.restore();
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
