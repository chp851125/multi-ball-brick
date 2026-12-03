import type { Block } from './blocks';
import { AIM_MAX_BOUNCES,MIN_DRAG_DISTANCE, MIN_LAUNCH_ANGLE_DEG } from './config';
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

export interface AimPath {
  /** 虛線的折點,依序為發射點、各個反彈點、終點(都是球心位置) */
  points: Point[];
  /** 終點是否碰到方塊 */
  hitsBlock: boolean;
}

/**
 * 沿實際球路預測:撞牆就反彈繼續,直到第一次碰到方塊、落到底線或超過反彈上限。
 * 碰撞與反彈跟實際飛行共用 castBall 與 reflect;道具不參與碰撞,所以不會擋住虛線。
 */
export function predictPath(origin: Point, dir: Point, blocks: readonly Block[]): AimPath {
  const points = [origin];
  let from = origin;
  let heading = dir;
  for (let bounces = 0; bounces <= AIM_MAX_BOUNCES; bounces++) {
    const hit = castBall(from, heading, Infinity, blocks);
    if (!hit) break;
    from = { x: from.x + heading.x * hit.distance, y: from.y + heading.y * hit.distance };
    points.push(from);
    if (hit.block) return { points, hitsBlock: true };
    if (hit.floor) break;
    heading = reflect(heading, hit.normal);
  }
  return { points, hitsBlock: false };
}
