/** 方塊管理:網格座標、新增一排、整體下移、扣血 */
import {
  BLOCK_GAP,
  BLOCK_HP_PER_ROUND,
  BLOCKS_PER_ROW,
  CELL_HEIGHT,
  CELL_WIDTH,
  DOUBLE_HP_CHANCE,
  DOUBLE_HP_MULTIPLIER,
  GRID_COLUMNS,
  GRID_ROWS,
  GRID_TOP,
  LATE_HP_START_ROUND,
  LATE_HP_TIERS,
  SPARSE_ROW_BLOCKS,
  SPARSE_ROWS,
} from './config';
import { itemSpecForRound } from './ballTypes';
import { createItem, moveItemDown, type Item } from './items';

export interface Block {
  row: number;
  column: number;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  /** 新增時的血量,消除時依此計分 */
  spawnHp: number;
}

export interface Board {
  blocks: Block[];
  items: Item[];
  /** 距離上一個稀疏排已經新增了幾排 */
  rowsSinceSparse: number;
}

const rowTop = (row: number): number => GRID_TOP + row * CELL_HEIGHT;

function createBlock(column: number, row: number, hp: number): Block {
  return {
    row,
    column,
    x: column * CELL_WIDTH + BLOCK_GAP / 2,
    y: rowTop(row) + BLOCK_GAP / 2,
    width: CELL_WIDTH - BLOCK_GAP,
    height: CELL_HEIGHT - BLOCK_GAP,
    hp,
    spawnHp: hp,
  };
}

function blockHp(round: number): number {
  const base = Math.max(1, Math.round(round * BLOCK_HP_PER_ROUND));
  if (round > LATE_HP_START_ROUND) return Math.round(base * lateMultiplier());
  return Math.random() < DOUBLE_HP_CHANCE ? Math.round(base * DOUBLE_HP_MULTIPLIER) : base;
}

/** 後期倍率:先依機率抽等級,再在該級範圍內均勻取值 */
function lateMultiplier(): number {
  let roll = Math.random();
  let tier: (typeof LATE_HP_TIERS)[number] = LATE_HP_TIERS[0];
  for (tier of LATE_HP_TIERS) {
    if (roll < tier.chance) break;
    roll -= tier.chance;
  }
  return tier.min + Math.random() * (tier.max - tier.min);
}

/** 分段設定中,回合數 >= fromRound 的最後一段 */
function tierForRound<T extends { fromRound: number }>(
  tiers: readonly T[],
  round: number,
): T | undefined {
  let found: T | undefined;
  for (const tier of tiers) if (round >= tier.fromRound) found = tier;
  return found;
}

/** 決定這一排是不是稀疏排,並更新計數 */
function takeSparseRow(board: Board, round: number): boolean {
  const rule = tierForRound(SPARSE_ROWS, round);
  if (!rule) return false;
  const sparse = board.rowsSinceSparse >= rule.maxGap || Math.random() < rule.chance;
  board.rowsSinceSparse = sparse ? 0 : board.rowsSinceSparse + 1;
  return sparse;
}

/** 依該段的權重抽出一般排的方塊數量 */
function blockCount(round: number): number {
  const { min, weights } = tierForRound(BLOCKS_PER_ROW, round) ?? BLOCKS_PER_ROW[0];
  let total = 0;
  for (const weight of weights) total += weight;
  let roll = Math.random() * total;
  let extra = 0;
  while (extra < weights.length - 1 && roll >= weights[extra]) roll -= weights[extra++];
  return min + extra;
}

/** 在最上方新增一排:一格固定是加球道具(特效回合改為特效「+」),方塊隨機分布在其餘格子 */
export function spawnRow(board: Board, round: number): void {
  const itemColumn = Math.floor(Math.random() * GRID_COLUMNS);
  let cellsLeft = GRID_COLUMNS - 1;
  const wanted = takeSparseRow(board, round) ? SPARSE_ROW_BLOCKS : blockCount(round);
  let blocksLeft = Math.min(wanted, cellsLeft);
  for (let column = 0; column < GRID_COLUMNS; column++) {
    if (column === itemColumn) {
      board.items.push(createItem(column, rowTop(0), itemSpecForRound(round)));
      continue;
    }
    // 依「還要放幾個 / 還剩幾格」抽選,數量剛好且各格機會相同
    if (Math.random() * cellsLeft < blocksLeft) {
      board.blocks.push(createBlock(column, 0, blockHp(round)));
      blocksLeft -= 1;
    }
    cellsLeft -= 1;
  }
}

/** 方塊與道具下移一排;被推到底線以下的道具消失 */
export function shiftDown(board: Board): void {
  for (const block of board.blocks) {
    block.row += 1;
    block.y = rowTop(block.row) + BLOCK_GAP / 2;
  }
  for (const item of board.items) moveItemDown(item);
  board.items = board.items.filter((item) => item.row < GRID_ROWS);
}

/** 最下面一格貼著底線,方塊進到那一格就算碰到底線 */
export function touchesFloor(blocks: readonly Block[]): boolean {
  return blocks.some((block) => block.row >= GRID_ROWS - 1);
}

/** 扣血,歸零就從清單移除。回傳這次是否消除了方塊 */
export function damageBlock(blocks: Block[], block: Block, amount: number): boolean {
  block.hp -= amount;
  if (block.hp > 0) return false;
  const index = blocks.indexOf(block);
  if (index < 0) return false;
  blocks.splice(index, 1);
  return true;
}
