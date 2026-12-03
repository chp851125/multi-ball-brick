import type { Block } from './blocks';
import {
  AIM_DEAD_ZONE,
  AIM_FAST_SPEED,
  AIM_FINE_GAIN,
  AIM_MAX_BOUNCES,
  AIM_SLOW_SPEED,
  AIM_SPEED_MAX_INTERVAL,
  AIM_SPEED_SMOOTHING,
  MIN_LAUNCH_ANGLE_DEG,
} from './config';
import type { Point } from './geometry';
import { castBall, reflect } from './physics';

const MIN_ANGLE = (MIN_LAUNCH_ANGLE_DEG * Math.PI) / 180;

/** 一次拖曳的瞄準狀態。角度單位是弧度,以右方為 0、正上方為 90 度 */
export interface AimDrag {
  start: Point;
  last: Point;
  /** 上一次指標事件的時間(毫秒) */
  lastTime: number;
  /** 平滑後的手指速度(邏輯像素/秒) */
  speed: number;
  /** 拖曳起點到目前位置直接換算的角度;null 表示取消中 */
  raw: number | null;
  /** 實際瞄準角度(累加變化量而來);null 表示取消中 */
  angle: number | null;
}

export function beginAim(start: Point, time: number): AimDrag {
  return { start, last: start, lastTime: time, speed: 0, raw: null, angle: null };
}

/**
 * 依指標的新位置更新瞄準角度。
 * 離開死區的第一刻直接採用原始角度,之後只累加原始角度的變化量,手指越慢增益越小。
 */
export function moveAim(drag: AimDrag, current: Point, time: number): void {
  updateSpeed(drag, current, time);
  const raw = rawAngle(drag.start, current);
  if (raw === null) drag.angle = null;
  else if (drag.raw === null || drag.angle === null) drag.angle = clampAngle(raw);
  else drag.angle = clampAngle(drag.angle + (raw - drag.raw) * gainFor(drag.speed));
  drag.raw = raw;
}

export function directionOf(angle: number): Point {
  return { x: Math.cos(angle), y: -Math.sin(angle) };
}

/**
 * 彈弓式瞄準:發射方向是拖曳的反方向。
 * 拖曳在死區內,或手指往上拖(等於要往下射)時回傳 null 表示取消。
 */
function rawAngle(start: Point, current: Point): number | null {
  const dx = start.x - current.x;
  const dy = start.y - current.y;
  if (Math.hypot(dx, dy) < AIM_DEAD_ZONE || dy > 0) return null;
  // 此時 -dy >= 0;取絕對值避免 -0 讓 atan2 回傳負角度
  return Math.atan2(Math.abs(dy), dx);
}

/** 套用發射角度下限 */
function clampAngle(angle: number): number {
  return Math.min(Math.max(angle, MIN_ANGLE), Math.PI - MIN_ANGLE);
}

function updateSpeed(drag: AimDrag, current: Point, time: number): void {
  // 下限 1 毫秒:同一時間戳的事件也要算進速度,且不能除以 0
  const dt = Math.min(Math.max((time - drag.lastTime) / 1000, 0.001), AIM_SPEED_MAX_INTERVAL);
  const speed = Math.hypot(current.x - drag.last.x, current.y - drag.last.y) / dt;
  drag.speed += (speed - drag.speed) * (1 - Math.exp(-dt / AIM_SPEED_SMOOTHING));
  drag.last = current;
  drag.lastTime = time;
}

/** 慢速用精調增益,快速為 1,中間線性過渡 */
function gainFor(speed: number): number {
  const t = (speed - AIM_SLOW_SPEED) / (AIM_FAST_SPEED - AIM_SLOW_SPEED);
  return AIM_FINE_GAIN + (1 - AIM_FINE_GAIN) * Math.min(Math.max(t, 0), 1);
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
