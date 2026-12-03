import './style.css';
import { aimDirection, predictPath, type AimPath } from './aim';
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
/** 目前的拖曳狀態;pointermove 只更新這裡,預測留到繪製時才算 */
let aim: { start: Point; current: Point } | null = null;
let frameRequested = false;
let lastFrameTime: number | null = null;
let ctx: CanvasRenderingContext2D | undefined;

function currentAimPath(): AimPath | null {
  if (!aim) return null;
  const dir = aimDirection(aim.start, aim.current);
  return dir && predictPath(launchPoint(game), dir, game.blocks);
}

function draw(): void {
  if (ctx) render(ctx, game, currentAimPath(), debug);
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
  if (game.over) gameOver.show(game.round, game.score.total);
  if (game.volley) requestFrame();
  else lastFrameTime = null;
}

function setAim(next: typeof aim): void {
  aim = next;
  requestFrame();
}

preventBrowserGestures();
// 改變尺寸會清空畫布,立即重畫以免閃爍
ctx = setupCanvas(canvas, stage, draw);
draw();
setupDrag(canvas, {
  onStart: () => canAim(game),
  onMove: (start, current) => setAim({ start, current }),
  onRelease: (start, current) => {
    const dir = aimDirection(start, current);
    if (dir) fire(game, dir);
    setAim(null);
  },
  onCancel: () => setAim(null),
});
