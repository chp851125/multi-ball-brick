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

/*
 * castBall 每個步長、每顆球都會呼叫,所以查詢狀態與結果都放在模組層級重複使用,
 * 不在每次呼叫時配置物件或閉包。
 */
const result: Hit = { distance: 0, normal: { x: 0, y: 0 }, block: null, floor: false };
let found = false;
let limit = 0;
let originX = 0;
let originY = 0;
let dirX = 0;
let dirY = 0;

/**
 * 找出球從 origin 沿單位向量 dir 前進 maxDistance 內的第一個碰撞。
 * 回傳的物件是共用的,下一次呼叫就會被覆寫,要保留的值需自行複製。
 */
export function castBall(
  origin: Point,
  dir: Point,
  maxDistance: number,
  blocks: readonly Block[],
): Hit | null {
  found = false;
  limit = maxDistance;
  originX = origin.x;
  originY = origin.y;
  dirX = dir.x;
  dirY = dir.y;

  // 左牆、右牆、上牆、地面
  if (dirX < 0) consider((BALL_MIN_X - originX) / dirX, 1, 0, null, false);
  if (dirX > 0) consider((BALL_MAX_X - originX) / dirX, -1, 0, null, false);
  if (dirY < 0) consider((BALL_MIN_Y - originY) / dirY, 0, 1, null, false);
  if (dirY > 0) consider((BALL_REST_Y - originY) / dirY, 0, -1, null, true);

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const left = block.x;
    const right = block.x + block.width;
    const top = block.y;
    const bottom = block.y + block.height;

    // 四個邊
    if (dirX > 0) verticalFace(left - BALL_RADIUS, -1, block);
    if (dirX < 0) verticalFace(right + BALL_RADIUS, 1, block);
    if (dirY > 0) horizontalFace(top - BALL_RADIUS, -1, block);
    if (dirY < 0) horizontalFace(bottom + BALL_RADIUS, 1, block);

    // 四個角,後兩個參數是該角朝外的方向
    corner(left, top, -1, -1, block);
    corner(left, bottom, -1, 1, block);
    corner(right, top, 1, -1, block);
    corner(right, bottom, 1, 1, block);
  }

  return found ? result : null;
}

function consider(
  distance: number,
  nx: number,
  ny: number,
  block: Block | null,
  floor: boolean,
): void {
  // 只算正在靠近該面的撞擊
  if (distance < -EPSILON || distance > limit || dirX * nx + dirY * ny >= 0) return;
  limit = Math.max(distance, 0);
  found = true;
  result.distance = limit;
  result.normal.x = nx;
  result.normal.y = ny;
  result.block = block;
  result.floor = floor;
}

/** 左右邊:交點必須落在邊的範圍內 */
function verticalFace(faceX: number, nx: number, block: Block): void {
  const t = (faceX - originX) / dirX;
  const y = originY + dirY * t;
  if (y >= block.y && y <= block.y + block.height) consider(t, nx, 0, block, false);
}

/** 上下邊 */
function horizontalFace(faceY: number, ny: number, block: Block): void {
  const t = (faceY - originY) / dirY;
  const x = originX + dirX * t;
  if (x >= block.x && x <= block.x + block.width) consider(t, 0, ny, block, false);
}

/** 角:射線與半徑等於球半徑的圓求交,法線由角指向球心 */
function corner(cx: number, cy: number, outX: number, outY: number, block: Block): void {
  const ox = originX - cx;
  const oy = originY - cy;
  const b = ox * dirX + oy * dirY;
  const discriminant = b * b - (ox * ox + oy * oy - BALL_RADIUS * BALL_RADIUS);
  if (discriminant <= 0) return;
  const t = -b - Math.sqrt(discriminant);
  const nx = (ox + dirX * t) / BALL_RADIUS;
  const ny = (oy + dirY * t) / BALL_RADIUS;
  if (nx * outX >= 0 && ny * outY >= 0) consider(t, nx, ny, block, false);
}

/**
 * 位置保險:球心超出遊戲區的左、右、上邊界時拉回邊界上,
 * position 與 dir 都直接就地修正。底線不在此處理,落地由 castBall 判定。
 */
export function containBall(position: Point, dir: Point): void {
  if (position.x < BALL_MIN_X) {
    position.x = BALL_MIN_X;
    pushBack(dir, 1, 0);
  } else if (position.x > BALL_MAX_X) {
    position.x = BALL_MAX_X;
    pushBack(dir, -1, 0);
  }
  if (position.y < BALL_MIN_Y) {
    position.y = BALL_MIN_Y;
    pushBack(dir, 0, 1);
  }
}

const wallNormal: Point = { x: 0, y: 0 };

/** 只有還在往外飛時才反射,已經朝內的方向保持不變 */
function pushBack(dir: Point, nx: number, ny: number): void {
  if (dir.x * nx + dir.y * ny >= 0) return;
  wallNormal.x = nx;
  wallNormal.y = ny;
  reflect(dir, wallNormal, dir);
}

/** 依法線反射方向,並套用反彈角度下限。結果寫進 out(可以就是 dir 本身) */
export function reflect(dir: Point, normal: Point, out: Point): Point {
  const dot = dir.x * normal.x + dir.y * normal.y;
  const x = dir.x - 2 * dot * normal.x;
  const y = dir.y - 2 * dot * normal.y;
  const length = Math.hypot(x, y);
  if (Math.abs(y / length) >= MIN_BOUNCE_SIN) {
    out.x = x / length;
    out.y = y / length;
  } else {
    // 太接近水平:拉開到下限角度,完全水平時讓它往下
    out.x = x < 0 ? -MIN_BOUNCE_COS : MIN_BOUNCE_COS;
    out.y = y < 0 ? -MIN_BOUNCE_SIN : MIN_BOUNCE_SIN;
  }
  return out;
}
