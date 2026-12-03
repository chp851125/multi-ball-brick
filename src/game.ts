import { NORMAL_BALL, type BallSpec, type BallType } from './ballTypes';
import { shiftDown, spawnRow, touchesFloor, type Block, type Board } from './blocks';
import {
  BALL_MAX_X,
  BALL_MIN_X,
  BALL_RADIUS,
  BALL_REST_Y,
  BALL_SPEED,
  INITIAL_BALL_COUNT,
  LAUNCH_INTERVAL,
  LAUNCHER_MOVE_SPEED,
  LOGICAL_WIDTH,
  MAX_BOUNCES_PER_STEP,
  MAX_SIM_STEP,
  STALL_TIMEOUT,
} from './config';
import { applyHit } from './effects';
import type { Point } from './geometry';
import { collectItems } from './items';
import { castBall, containBall, reflect } from './physics';
import { addDestroyed, createScore, type Score } from './score';

export interface Ball {
  position: Point;
  dir: Point;
  landed: boolean;
  spec: BallSpec;
}

/** 給畫面特效與音效用的事件,不影響玩法 */
export type Impact =
  | { kind: 'hit'; block: Block; x: number; y: number; type: BallType; affected: Block[] }
  | { kind: 'destroy'; block: Block }
  | { kind: 'pickup'; type: BallType };

/** 一次發射到所有球落地的過程 */
interface Volley {
  origin: Point;
  dir: Point;
  /** 發射開始至今的時間(秒) */
  elapsed: number;
  launched: number;
  /** 最後一次射出球或打到方塊的時間(與 elapsed 同一時間軸) */
  lastProgress: number;
  /** 第一顆落地球的 x,也就是下一回合的發射點 */
  nextX: number | null;
}

export interface Game extends Board {
  balls: Ball[];
  /** 發射點圓點目前的 x */
  launcherX: number;
  /** 目前回合數 */
  round: number;
  score: Score;
  /** 持有的球,依取得順序,也是發射順序 */
  queue: BallSpec[];
  /** 本回合吃到的球,回合結束時才加進球隊列 */
  pickedUp: BallSpec[];
  /** null 表示沒有球在飛 */
  volley: Volley | null;
  over: boolean;
  /** 尚未被畫面取走的撞擊事件 */
  impacts: Impact[];
}

export function createGame(): Game {
  const game: Game = {
    blocks: [],
    items: [],
    rowsSinceSparse: 0,
    balls: [],
    launcherX: LOGICAL_WIDTH / 2,
    round: 1,
    score: createScore(),
    queue: Array<BallSpec>(INITIAL_BALL_COUNT).fill(NORMAL_BALL),
    pickedUp: [],
    volley: null,
    over: false,
    impacts: [],
  };
  spawnRow(game, game.round);
  return game;
}

/** 原地重設成新的一局 */
export function resetGame(game: Game): void {
  Object.assign(game, createGame());
}

export function canAim(game: Game): boolean {
  return !game.volley && !game.over;
}

export function launchPoint(game: Game, out: Point = { x: 0, y: 0 }): Point {
  out.x = game.launcherX;
  out.y = BALL_REST_Y;
  return out;
}

export function fire(game: Game, dir: Point): void {
  if (!canAim(game)) return;
  game.balls = [];
  game.volley = { origin: launchPoint(game), dir, elapsed: 0, launched: 0, lastProgress: 0, nextX: null };
}

export function update(game: Game, deltaTime: number): void {
  const steps = Math.ceil(deltaTime / MAX_SIM_STEP);
  for (let i = 0; i < steps && game.volley; i++) step(game, game.volley, deltaTime / steps);
}

function step(game: Game, volley: Volley, dt: number): void {
  volley.elapsed += dt;
  for (const ball of game.balls) moveBall(game, volley, ball, dt);

  // 依固定間隔發射;晚於預定時間的部分立即補走,讓球距一致
  while (volley.launched < game.queue.length && volley.elapsed >= volley.launched * LAUNCH_INTERVAL) {
    const ball: Ball = {
      position: { ...volley.origin },
      dir: { ...volley.dir },
      landed: false,
      spec: game.queue[volley.launched],
    };
    game.balls.push(ball);
    moveBall(game, volley, ball, Math.min(dt, volley.elapsed - volley.launched * LAUNCH_INTERVAL));
    volley.launched += 1;
    volley.lastProgress = volley.elapsed;
  }

  const inFlight = volley.launched < game.queue.length || !allLanded(game.balls);
  if (inFlight && volley.elapsed - volley.lastProgress >= STALL_TIMEOUT) {
    forceLand(game, volley);
    return;
  }

  if (volley.launched < game.queue.length || volley.nextX === null) return;
  const gap = volley.nextX - game.launcherX;
  const move = LAUNCHER_MOVE_SPEED * dt;
  game.launcherX = Math.abs(gap) <= move ? volley.nextX : game.launcherX + Math.sign(gap) * move;

  if (game.launcherX === volley.nextX && allLanded(game.balls)) {
    endRound(game);
  }
}

/** 每個步長都會呼叫,用迴圈避免每次配置閉包 */
function allLanded(balls: readonly Ball[]): boolean {
  for (let i = 0; i < balls.length; i++) if (!balls[i].landed) return false;
  return true;
}

/** 卡住超時:剩下的球直接落在目前的 x(尚未發射的不再發射),並結束回合 */
function forceLand(game: Game, volley: Volley): void {
  for (const ball of game.balls) {
    if (ball.landed) continue;
    ball.landed = true;
    volley.nextX ??= Math.min(Math.max(ball.position.x, BALL_MIN_X), BALL_MAX_X);
  }
  game.launcherX = volley.nextX ?? game.launcherX;
  endRound(game);
}

/** 所有球落地後:結算道具、方塊下移,沒有碰到底線才進入下一回合 */
function endRound(game: Game): void {
  game.balls = [];
  game.volley = null;
  game.queue.push(...game.pickedUp);
  game.pickedUp = [];
  shiftDown(game);
  if (touchesFloor(game.blocks)) {
    game.over = true;
    return;
  }
  game.round += 1;
  spawnRow(game, game.round);
}

function moveBall(game: Game, volley: Volley, ball: Ball, dt: number): void {
  let remaining = BALL_SPEED * dt;
  for (let i = 0; i < MAX_BOUNCES_PER_STEP && remaining > 0 && !ball.landed; i++) {
    const hit = castBall(ball.position, ball.dir, remaining, game.blocks);
    const travel = hit ? hit.distance : remaining;
    const fromX = ball.position.x;
    const fromY = ball.position.y;
    ball.position.x += ball.dir.x * travel;
    ball.position.y += ball.dir.y * travel;
    const pickedBefore = game.pickedUp.length;
    collectItems(game.items, fromX, fromY, ball.position, game.pickedUp);
    for (let k = pickedBefore; k < game.pickedUp.length; k++) {
      game.impacts.push({ kind: 'pickup', type: game.pickedUp[k].type });
    }
    remaining -= travel;
    if (!hit) break;

    if (hit.floor) {
      ball.landed = true;
      ball.position.y = BALL_REST_Y;
      volley.nextX ??= ball.position.x;
    } else {
      reflect(ball.dir, hit.normal, ball.dir);
      if (hit.block) {
        volley.lastProgress = volley.elapsed;
        const { affected, destroyed } = applyHit(game.blocks, hit.block, ball.spec, game.round);
        addDestroyed(game.score, destroyed);
        game.impacts.push({
          kind: 'hit',
          block: hit.block,
          x: ball.position.x - hit.normal.x * BALL_RADIUS,
          y: ball.position.y - hit.normal.y * BALL_RADIUS,
          type: ball.spec.type,
          affected,
        });
        for (const block of destroyed) game.impacts.push({ kind: 'destroy', block });
      }
    }
  }
  if (!ball.landed) containBall(ball.position, ball.dir);
}
