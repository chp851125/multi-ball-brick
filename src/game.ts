import { damageBlock, type Block } from './blocks';
import {
  BALL_COUNT,
  BALL_REST_Y,
  BALL_SPEED,
  LAUNCH_INTERVAL,
  LAUNCHER_MOVE_SPEED,
  LOGICAL_WIDTH,
  MAX_BOUNCES_PER_STEP,
  MAX_SIM_STEP,
} from './config';
import type { Point } from './geometry';
import { castBall, reflect } from './physics';

export interface Ball {
  position: Point;
  dir: Point;
  landed: boolean;
}

interface Round {
  origin: Point;
  dir: Point;
  /** 回合開始至今的時間(秒) */
  elapsed: number;
  launched: number;
  /** 第一顆落地球的 x,也就是下一回合的發射點 */
  nextX: number | null;
}

export interface Game {
  blocks: Block[];
  balls: Ball[];
  /** 發射點圓點目前的 x */
  launcherX: number;
  /** null 表示可以瞄準 */
  round: Round | null;
}

export function createGame(blocks: Block[]): Game {
  return { blocks, balls: [], launcherX: LOGICAL_WIDTH / 2, round: null };
}

export function launchPoint(game: Game): Point {
  return { x: game.launcherX, y: BALL_REST_Y };
}

export function fire(game: Game, dir: Point): void {
  if (game.round) return;
  game.balls = [];
  game.round = { origin: launchPoint(game), dir, elapsed: 0, launched: 0, nextX: null };
}

export function update(game: Game, deltaTime: number): void {
  const steps = Math.ceil(deltaTime / MAX_SIM_STEP);
  for (let i = 0; i < steps && game.round; i++) step(game, game.round, deltaTime / steps);
}

function step(game: Game, round: Round, dt: number): void {
  round.elapsed += dt;
  for (const ball of game.balls) moveBall(game, round, ball, dt);

  // 依固定間隔發射;晚於預定時間的部分立即補走,讓球距一致
  while (round.launched < BALL_COUNT && round.elapsed >= round.launched * LAUNCH_INTERVAL) {
    const ball: Ball = { position: { ...round.origin }, dir: { ...round.dir }, landed: false };
    game.balls.push(ball);
    moveBall(game, round, ball, Math.min(dt, round.elapsed - round.launched * LAUNCH_INTERVAL));
    round.launched += 1;
  }

  if (round.launched < BALL_COUNT || round.nextX === null) return;
  const gap = round.nextX - game.launcherX;
  const move = LAUNCHER_MOVE_SPEED * dt;
  game.launcherX = Math.abs(gap) <= move ? round.nextX : game.launcherX + Math.sign(gap) * move;

  if (game.launcherX === round.nextX && game.balls.every((ball) => ball.landed)) {
    game.balls = [];
    game.round = null;
  }
}

function moveBall(game: Game, round: Round, ball: Ball, dt: number): void {
  let remaining = BALL_SPEED * dt;
  for (let i = 0; i < MAX_BOUNCES_PER_STEP && remaining > 0 && !ball.landed; i++) {
    const hit = castBall(ball.position, ball.dir, remaining, game.blocks);
    const travel = hit ? hit.distance : remaining;
    ball.position.x += ball.dir.x * travel;
    ball.position.y += ball.dir.y * travel;
    remaining -= travel;
    if (!hit) break;

    if (hit.floor) {
      ball.landed = true;
      ball.position.y = BALL_REST_Y;
      round.nextX ??= ball.position.x;
    } else {
      ball.dir = reflect(ball.dir, hit.normal);
      if (hit.block) damageBlock(game.blocks, hit.block);
    }
  }
}
