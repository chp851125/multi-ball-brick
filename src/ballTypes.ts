/** 球種:資料結構與特效「+」的固定循環 */
import {
  HEAVY_ROUNDS_PER_DAMAGE,
  SPECIAL_BALL_CYCLE,
  SPECIAL_BASE_POWER,
  SPECIAL_ITEM_INTERVAL,
  SPECIAL_POWER_GROWTH,
} from './config';

export type SpecialBallType = 'heavy' | 'adjacent' | 'column' | 'row';
export type BallType = 'normal' | SpecialBallType;

/** 一顆球的能力。power 在取得時決定,之後不再改變;重擊球例外,傷害看 heavyDamage */
export interface BallSpec {
  readonly type: BallType;
  /** 其他特效:額外傷害;一般球:撞擊傷害;重擊球不使用 */
  readonly power: number;
}

export const BALL_TYPE_NAMES: Record<BallType, string> = {
  normal: '一般',
  heavy: '重擊',
  adjacent: '相鄰',
  column: '直排',
  row: '橫排',
};

export const NORMAL_BALL: BallSpec = { type: 'normal', power: 1 };

/** 該回合新增那一排的「+」種類:特效間隔的倍數依固定順序循環,其餘為一般 */
export function itemSpecForRound(round: number): BallSpec {
  if (round % SPECIAL_ITEM_INTERVAL !== 0) return NORMAL_BALL;
  const index = round / SPECIAL_ITEM_INTERVAL - 1;
  const type = SPECIAL_BALL_CYCLE[index % SPECIAL_BALL_CYCLE.length];
  const cycle = Math.floor(index / SPECIAL_BALL_CYCLE.length);
  return { type, power: SPECIAL_BASE_POWER[type] + cycle * SPECIAL_POWER_GROWTH };
}

/** 重擊球在該回合撞到方塊的傷害。已持有的重擊球也跟著目前回合變強 */
export function heavyDamage(round: number): number {
  return Math.max(SPECIAL_BASE_POWER.heavy, Math.floor(round / HEAVY_ROUNDS_PER_DAMAGE) + 1);
}

/** round 之後下一個會刷出特效「+」的回合 */
export function nextSpecialRound(round: number): number {
  return (Math.floor(round / SPECIAL_ITEM_INTERVAL) + 1) * SPECIAL_ITEM_INTERVAL;
}
