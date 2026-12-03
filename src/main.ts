import './style.css';
import { aimDirection, predictPath } from './aim';
import { setupCanvas } from './canvas';
import { MAX_FRAME_TIME } from './config';
import { canAim, createGame, fire, launchPoint, resetGame, update } from './game';
import { setupGameOver } from './gameOver';
import type { Point } from './geometry';
import { preventBrowserGestures, setupDrag } from './input';
import { render } from './render';
import { canUseSkill, createSkill, resetSkill, useSkill } from './skill';
import { setupSkillButton } from './skillButton';

const stage = document.querySelector<HTMLDivElement>('#stage');
const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!stage || !canvas) throw new Error('找不到 #stage 或 #game');

const game = createGame();
const debug = new URLSearchParams(window.location.search).has('debug');
const gameOver = setupGameOver(() => {
  resetGame(game);
  resetSkill(skill);
  gameOver.hide();
  requestFrame();
});
const skill = createSkill();
const skillButton = setupSkillButton(() => {
  useSkill(skill, game, canAim(game));
  requestFrame();
});
let aimPath: Point[] | null = null;
let frameRequested = false;
let lastFrameTime: number | null = null;
let ctx: CanvasRenderingContext2D | undefined;

function draw(): void {
  if (ctx) render(ctx, game, aimPath, debug);
  skillButton.update(skill.usesLeft, canUseSkill(skill, game, canAim(game)));
}

/** 只在畫面需要更新時才畫;回合進行中會自己要求下一個影格 */
function requestFrame(): void {
  if (frameRequested) return;
  frameRequested = true;
  requestAnimationFrame(frame);
}

function frame(now: number): void {
  frameRequested = false;
  if (game.volley) {
    if (lastFrameTime !== null) {
      update(game, Math.min((now - lastFrameTime) / 1000, MAX_FRAME_TIME));
    }
    lastFrameTime = now;
  }
  draw();
  if (game.over) gameOver.show(game.round);
  if (game.volley) requestFrame();
  else lastFrameTime = null;
}

function setAim(path: Point[] | null): void {
  aimPath = path;
  requestFrame();
}

preventBrowserGestures();
// 改變尺寸會清空畫布,立即重畫以免閃爍
ctx = setupCanvas(canvas, stage, draw);
draw();
setupDrag(canvas, {
  onStart: () => canAim(game),
  onMove: (start, current) => {
    const dir = aimDirection(start, current);
    setAim(dir && predictPath(launchPoint(game), dir, game.blocks));
  },
  onRelease: (start, current) => {
    const dir = aimDirection(start, current);
    if (dir) fire(game, dir);
    setAim(null);
  },
  onCancel: () => setAim(null),
});
