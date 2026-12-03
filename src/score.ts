/** 計分:每消除一個方塊,加上它出生時的血量。技能消除不經過這裡,所以不計分 */
import type { Block } from './blocks';

export interface Score {
  total: number;
}

/** 新的一局由此取得歸零的分數 */
export function createScore(): Score {
  return { total: 0 };
}

export function addDestroyed(score: Score, destroyed: readonly Block[]): void {
  for (const { spawnHp } of destroyed) score.total += spawnHp;
}
