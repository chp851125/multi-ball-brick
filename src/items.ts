/** 加球道具:球穿過即吃掉,不會反彈 */
import { BALL_RADIUS, CELL_HEIGHT, CELL_WIDTH, ITEM_RADIUS } from './config';
import type { Point } from './geometry';

export interface Item {
  row: number;
  x: number;
  y: number;
}

export function createItem(column: number, top: number): Item {
  return { row: 0, x: (column + 0.5) * CELL_WIDTH, y: top + CELL_HEIGHT / 2 };
}

export function moveItemDown(item: Item): void {
  item.row += 1;
  item.y += CELL_HEIGHT;
}

/**
 * 移除球從 from 直線移動到 to 時碰到的道具,回傳吃掉的數量。
 * 檢查整段路徑而不是只看終點,球速再快也不會漏吃。
 */
export function collectItems(items: Item[], from: Point, to: Point): number {
  const reach = BALL_RADIUS + ITEM_RADIUS;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  let collected = 0;
  for (let i = items.length - 1; i >= 0; i--) {
    const { x, y } = items[i];
    const projection = lengthSquared > 0 ? ((x - from.x) * dx + (y - from.y) * dy) / lengthSquared : 0;
    const t = Math.min(Math.max(projection, 0), 1);
    if (Math.hypot(from.x + dx * t - x, from.y + dy * t - y) > reach) continue;
    items.splice(i, 1);
    collected += 1;
  }
  return collected;
}
