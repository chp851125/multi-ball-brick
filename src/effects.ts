/** 球撞到方塊時的傷害。額外傷害直接扣血,不會再觸發任何特效 */
import type { BallSpec } from './ballTypes';
import { damageBlock, type Block } from './blocks';

type Selector = (block: Block, target: Block) => boolean;

const SPLASH_TARGETS: Partial<Record<BallSpec['type'], Selector>> = {
  adjacent: (block, target) =>
    Math.abs(block.row - target.row) + Math.abs(block.column - target.column) === 1,
  column: (block, target) => block.column === target.column,
  row: (block, target) => block.row === target.row,
};

/** 回傳這次撞擊消除的方塊(含特效波及) */
export function applyHit(blocks: Block[], target: Block, { type, power }: BallSpec): Block[] {
  const select = SPLASH_TARGETS[type];
  // 先選好對象再扣血,扣血過程中移除方塊才不會漏掉
  const splash = select ? blocks.filter((block) => block !== target && select(block, target)) : [];
  const destroyed: Block[] = [];
  if (damageBlock(blocks, target, type === 'heavy' ? power : 1)) destroyed.push(target);
  for (const block of splash) {
    if (damageBlock(blocks, block, power)) destroyed.push(block);
  }
  return destroyed;
}
