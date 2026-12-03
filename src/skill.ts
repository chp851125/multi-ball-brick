/** 技能:消除最靠近玩家(最下方)且有方塊的那一排。只清方塊,不動道具 */
import type { Block, Board } from './blocks';
import { SKILL_USES } from './config';

export interface Skill {
  usesLeft: number;
}

export function createSkill(): Skill {
  return { usesLeft: SKILL_USES };
}

export function resetSkill(skill: Skill): void {
  Object.assign(skill, createSkill());
}

/** aiming:目前是否為瞄準階段(沒有球在飛、遊戲未結束) */
export function canUseSkill(skill: Skill, board: Board, aiming: boolean): boolean {
  return aiming && skill.usesLeft > 0 && board.blocks.length > 0;
}

/** 回傳消除的方塊。不可用時什麼都不做,也不扣次數 */
export function useSkill(skill: Skill, board: Board, aiming: boolean): Block[] {
  if (!canUseSkill(skill, board, aiming)) return [];
  // 列號越大越靠近底線
  const lowest = Math.max(...board.blocks.map((block) => block.row));
  const removed = board.blocks.filter((block) => block.row === lowest);
  board.blocks = board.blocks.filter((block) => block.row !== lowest);
  skill.usesLeft -= 1;
  return removed;
}
