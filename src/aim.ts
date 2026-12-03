import type { Block } from './blocks';
import { AIM_REFLECT_LENGTH, MIN_DRAG_DISTANCE, MIN_LAUNCH_ANGLE_DEG } from './config';
import type { Point } from './geometry';
import { castBall, reflect } from './physics';

const MIN_ANGLE = (MIN_LAUNCH_ANGLE_DEG * Math.PI) / 180;

/**
 * 彈弓式瞄準:發射方向是拖曳的反方向。
 * 拖曳太短,或手指往上拖(等於要往下射)時回傳 null 表示取消。
 */
export function aimDirection(start: Point, current: Point): Point | null {
  const dx = start.x - current.x;
  const dy = start.y - current.y;
  if (Math.hypot(dx, dy) < MIN_DRAG_DISTANCE || dy > 0) return null;
  // 以右方為 0、正上方為 90 度,夾在角度下限內
  const angle = Math.min(Math.max(Math.atan2(-dy, dx), MIN_ANGLE), Math.PI - MIN_ANGLE);
  return { x: Math.cos(angle), y: -Math.sin(angle) };
}

/** 瞄準虛線的折點:發射點 → 第一個碰撞點 → 反彈後的一段 */
export function predictPath(origin: Point, dir: Point, blocks: readonly Block[]): Point[] {
  const first = castBall(origin, dir, Infinity, blocks);
  if (!first) return [origin];
  const corner = along(origin, dir, first.distance);
  if (first.floor) return [origin, corner];
  const bounced = reflect(dir, first.normal);
  const second = castBall(corner, bounced, AIM_REFLECT_LENGTH, blocks);
  return [origin, corner, along(corner, bounced, second?.distance ?? AIM_REFLECT_LENGTH)];
}

function along(from: Point, dir: Point, distance: number): Point {
  return { x: from.x + dir.x * distance, y: from.y + dir.y * distance };
}
