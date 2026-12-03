/**
 * 球的連續碰撞偵測。實際飛行與瞄準預測都只用這裡的 castBall 與 reflect。
 *
 * 作法:把球縮成一個點、把方塊向外擴張一個球半徑(圓角矩形),
 * 求射線與它的第一個交點。不是逐步檢查重疊,所以球速再快也不會穿過方塊。
 */
import type { Block } from './blocks';
import {
  BALL_MAX_X,
  BALL_MIN_X,
  BALL_MIN_Y,
  BALL_RADIUS,
  BALL_REST_Y,
  MIN_BOUNCE_ANGLE_DEG,
} from './config';
import type { Point } from './geometry';

export interface Hit {
  /** 沿射線走多遠會撞到 */
  distance: number;
  /** 撞擊面的單位法線(朝向球) */
  normal: Point;
  /** 撞到的方塊;撞牆或落地時為 null */
  block: Block | null;
  floor: boolean;
}

const EPSILON = 1e-6;
const MIN_BOUNCE_SIN = Math.sin((MIN_BOUNCE_ANGLE_DEG * Math.PI) / 180);
const MIN_BOUNCE_COS = Math.cos((MIN_BOUNCE_ANGLE_DEG * Math.PI) / 180);

/** 找出球從 origin 沿單位向量 dir 前進 maxDistance 內的第一個碰撞 */
export function castBall(
  origin: Point,
  dir: Point,
  maxDistance: number,
  blocks: readonly Block[],
): Hit | null {
  let best: Hit | null = null;
  let limit = maxDistance;

  const consider = (
    distance: number,
    nx: number,
    ny: number,
    block: Block | null,
    floor = false,
  ): void => {
    // 只算正在靠近該面的撞擊
    if (distance < -EPSILON || distance > limit || dir.x * nx + dir.y * ny >= 0) return;
    limit = Math.max(distance, 0);
    best = { distance: limit, normal: { x: nx, y: ny }, block, floor };
  };

  // 左牆、右牆、上牆、地面
  if (dir.x < 0) consider((BALL_MIN_X - origin.x) / dir.x, 1, 0, null);
  if (dir.x > 0) consider((BALL_MAX_X - origin.x) / dir.x, -1, 0, null);
  if (dir.y < 0) consider((BALL_MIN_Y - origin.y) / dir.y, 0, 1, null);
  if (dir.y > 0) consider((BALL_REST_Y - origin.y) / dir.y, 0, -1, null, true);

  for (const block of blocks) {
    const left = block.x;
    const right = block.x + block.width;
    const top = block.y;
    const bottom = block.y + block.height;

    // 四個邊:交點必須落在邊的範圍內
    const vertical = (faceX: number, nx: number): void => {
      const t = (faceX - origin.x) / dir.x;
      const y = origin.y + dir.y * t;
      if (y >= top && y <= bottom) consider(t, nx, 0, block);
    };
    const horizontal = (faceY: number, ny: number): void => {
      const t = (faceY - origin.y) / dir.y;
      const x = origin.x + dir.x * t;
      if (x >= left && x <= right) consider(t, 0, ny, block);
    };
    if (dir.x > 0) vertical(left - BALL_RADIUS, -1);
    if (dir.x < 0) vertical(right + BALL_RADIUS, 1);
    if (dir.y > 0) horizontal(top - BALL_RADIUS, -1);
    if (dir.y < 0) horizontal(bottom + BALL_RADIUS, 1);

    // 四個角:射線與半徑等於球半徑的圓求交,法線由角指向球心
    for (const cx of [left, right]) {
      for (const cy of [top, bottom]) {
        const ox = origin.x - cx;
        const oy = origin.y - cy;
        const b = ox * dir.x + oy * dir.y;
        const discriminant = b * b - (ox * ox + oy * oy - BALL_RADIUS * BALL_RADIUS);
        if (discriminant <= 0) continue;
        const t = -b - Math.sqrt(discriminant);
        const nx = (ox + dir.x * t) / BALL_RADIUS;
        const ny = (oy + dir.y * t) / BALL_RADIUS;
        const outsideX = cx === left ? nx <= 0 : nx >= 0;
        const outsideY = cy === top ? ny <= 0 : ny >= 0;
        if (outsideX && outsideY) consider(t, nx, ny, block);
      }
    }
  }

  return best;
}

/**
 * 位置保險:球心超出遊戲區的左、右、上邊界時拉回邊界上(直接改 position),
 * 回傳修正後的方向。底線不在此處理,落地由 castBall 判定。
 */
export function containBall(position: Point, dir: Point): Point {
  let heading = dir;
  // 只有還在往外飛時才反射,已經朝內的方向保持不變
  const pushBack = (nx: number, ny: number): void => {
    if (heading.x * nx + heading.y * ny < 0) heading = reflect(heading, { x: nx, y: ny });
  };
  if (position.x < BALL_MIN_X) {
    position.x = BALL_MIN_X;
    pushBack(1, 0);
  } else if (position.x > BALL_MAX_X) {
    position.x = BALL_MAX_X;
    pushBack(-1, 0);
  }
  if (position.y < BALL_MIN_Y) {
    position.y = BALL_MIN_Y;
    pushBack(0, 1);
  }
  return heading;
}

/** 依法線反射方向,並套用反彈角度下限 */
export function reflect(dir: Point, normal: Point): Point {
  const dot = dir.x * normal.x + dir.y * normal.y;
  const x = dir.x - 2 * dot * normal.x;
  const y = dir.y - 2 * dot * normal.y;
  const length = Math.hypot(x, y);
  if (Math.abs(y / length) >= MIN_BOUNCE_SIN) return { x: x / length, y: y / length };
  // 太接近水平:拉開到下限角度,完全水平時讓它往下
  return {
    x: x < 0 ? -MIN_BOUNCE_COS : MIN_BOUNCE_COS,
    y: y < 0 ? -MIN_BOUNCE_SIN : MIN_BOUNCE_SIN,
  };
}
