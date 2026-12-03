/** 加球道具:球穿過即吃掉,不會反彈 */
import type { BallSpec } from './ballTypes';
import { BALL_RADIUS, CELL_HEIGHT, CELL_WIDTH, ITEM_RADIUS } from './config';
import type { Point } from './geometry';

export interface Item {
  row: number;
  x: number;
  y: number;
  /** 吃到後新增的球 */
  spec: BallSpec;
}

export function createItem(column: number, top: number, spec: BallSpec): Item {
  return { row: 0, x: (column + 0.5) * CELL_WIDTH, y: top + CELL_HEIGHT / 2, spec };
}

export function moveItemDown(item: Item): void {
  item.row += 1;
  item.y += CELL_HEIGHT;
}

/**
 * 移除球從 (fromX, fromY) 直線移動到 to 時碰到的道具,依碰到的先後把它們給的球加進 out。
 * 檢查整段路徑而不是只看終點,球速再快也不會漏吃。沒吃到東西時不配置任何物件。
 */
export function collectItems(
  items: Item[],
  fromX: number,
  fromY: number,
  to: Point,
  out: BallSpec[],
): void {
  const reach = BALL_RADIUS + ITEM_RADIUS;
  const dx = to.x - fromX;
  const dy = to.y - fromY;
  const lengthSquared = dx * dx + dy * dy;
  for (;;) {
    // 每次取出路徑上最早碰到的一個
    let first = -1;
    let firstT = Infinity;
    for (let i = items.length - 1; i >= 0; i--) {
      const { x, y } = items[i];
      const projection = lengthSquared > 0 ? ((x - fromX) * dx + (y - fromY) * dy) / lengthSquared : 0;
      const t = Math.min(Math.max(projection, 0), 1);
      if (t >= firstT || Math.hypot(fromX + dx * t - x, fromY + dy * t - y) > reach) continue;
      first = i;
      firstT = t;
    }
    if (first < 0) return;
    out.push(items[first].spec);
    items.splice(first, 1);
  }
}
