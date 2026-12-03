/** 特效球命中表現:受影響方塊的閃色,以及直排、橫排的色條。只用平面色塊與透明度 */
import type { SpecialBallType } from './ballTypes';
import type { Block } from './blocks';
import {
  BALL_TYPE_COLORS,
  BLOCK_GAP,
  CELL_HEIGHT,
  CELL_WIDTH,
  HIT_BAR_ALPHA,
  HIT_EFFECT_DURATION,
  HIT_FLASH_ALPHA,
  MAX_HIT_EFFECTS,
  PLAY_BOTTOM,
  PLAY_LEFT,
  PLAY_RIGHT,
  PLAY_TOP,
} from './config';
import type { Impact } from './game';

interface HitEffect {
  type: SpecialBallType;
  /** 撞到的方塊。保留參照而不是座標,方塊在特效期間下移時才跟得上 */
  target: Block;
  /** 要閃色的方塊(含撞到的方塊,已消除的也算) */
  blocks: readonly Block[];
  /** 已經過的時間(秒) */
  age: number;
}

/** 依發生順序排列,最舊的在最前面 */
export type HitEffects = HitEffect[];

export function addHitEffects(effects: HitEffects, impacts: readonly Impact[]): void {
  for (const impact of impacts) {
    if (impact.kind !== 'hit' || impact.type === 'normal') continue;
    effects.push({ type: impact.type, target: impact.block, blocks: impact.affected, age: 0 });
  }
  if (effects.length > MAX_HIT_EFFECTS) effects.splice(0, effects.length - MAX_HIT_EFFECTS);
}

export function updateHitEffects(effects: HitEffects, dt: number): void {
  for (const effect of effects) effect.age += dt;
  // 壽命相同,過期的一定集中在最前面
  while (effects.length > 0 && effects[0].age >= HIT_EFFECT_DURATION) effects.shift();
}

export function clearHitEffects(effects: HitEffects): void {
  effects.length = 0;
}

export function drawHitEffects(ctx: CanvasRenderingContext2D, effects: HitEffects): void {
  if (effects.length === 0) return;
  for (const { type, target, blocks, age } of effects) {
    const fade = 1 - age / HIT_EFFECT_DURATION;
    ctx.fillStyle = BALL_TYPE_COLORS[type];
    if (type === 'column' || type === 'row') {
      ctx.globalAlpha = HIT_BAR_ALPHA * fade;
      if (type === 'column') {
        ctx.fillRect(target.column * CELL_WIDTH, PLAY_TOP, CELL_WIDTH, PLAY_BOTTOM - PLAY_TOP);
      } else {
        ctx.fillRect(PLAY_LEFT, target.y - BLOCK_GAP / 2, PLAY_RIGHT - PLAY_LEFT, CELL_HEIGHT);
      }
    }
    ctx.globalAlpha = HIT_FLASH_ALPHA * fade;
    for (const { x, y, width, height } of blocks) ctx.fillRect(x, y, width, height);
  }
  ctx.globalAlpha = 1;
}
