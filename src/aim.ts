import type { Block } from './blocks';
import { AIM_DEAD_ZONE, AIM_MAX_BOUNCES, MIN_LAUNCH_ANGLE_DEG } from './config';
import type { Point } from './geometry';
import { castBall, reflect } from './physics';

const MIN_ANGLE = (MIN_LAUNCH_ANGLE_DEG * Math.PI) / 180;

/** 一次按住拖曳的瞄準狀態。角度單位是弧度,以右方為 0、正上方為 90 度 */
export interface AimDrag {
  /** 目前的瞄準角度;null 表示取消中 */
  angle: number | null;
}

/**
 * 直接瞄準:發射方向是從發射點指向手指(或滑鼠)的位置。
 * 指標太靠近發射點或在發射點下方時視為取消;太接近水平時套用角度下限。
 */
export function moveAim(drag: AimDrag, origin: Point, pointer: Point): void {
  const dx = pointer.x - origin.x;
  const up = origin.y - pointer.y;
  if (up < 0 || Math.hypot(dx, up) < AIM_DEAD_ZONE) {
    drag.angle = null;
    return;
  }
  drag.angle = Math.min(Math.max(Math.atan2(up, dx), MIN_ANGLE), Math.PI - MIN_ANGLE);
}

export function directionOf(angle: number): Point {
  return { x: Math.cos(angle), y: -Math.sin(angle) };
}

export interface AimPath {
  /** 虛線的折點,依序為發射點、各個反彈點、終點(都是球心位置) */
  points: Point[];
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
    if (hit.block || hit.floor) break;
    heading = reflect(heading, hit.normal);
  }
  return { points };
}
