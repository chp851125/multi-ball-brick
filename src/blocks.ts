/** 方塊管理:網格座標、新增一排、整體下移、扣血 */
import {
  BLOCK_GAP,
  BLOCK_HP_PER_ROUND,
  BLOCK_SPAWN_CHANCE,
  CELL_HEIGHT,
  CELL_WIDTH,
  DOUBLE_HP_CHANCE,
  DOUBLE_HP_MULTIPLIER,
  GRID_COLUMNS,
  GRID_ROWS,
  GRID_TOP,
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
  return Math.random() < DOUBLE_HP_CHANCE ? Math.round(base * DOUBLE_HP_MULTIPLIER) : base;
}

/** 在最上方新增一排:一格固定是加球道具(特效回合改為特效「+」),其餘各自依機率放方塊 */
export function spawnRow(board: Board, round: number): void {
  const itemColumn = Math.floor(Math.random() * GRID_COLUMNS);
  for (let column = 0; column < GRID_COLUMNS; column++) {
    if (column === itemColumn) board.items.push(createItem(column, rowTop(0), itemSpecForRound(round)));
    else if (Math.random() < BLOCK_SPAWN_CHANCE) {
      board.blocks.push(createBlock(column, 0, blockHp(round)));
    }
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
