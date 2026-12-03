import './style.css';
import { beginAim, directionOf, moveAim, predictPath, type AimDrag } from './aim';
import { createAudio, playImpacts, playSound, setMuted } from './audio';
import { setupCanvas } from './canvas';
import { MAX_FRAME_TIME } from './config';
import { canAim, createGame, fire, launchPoint, resetGame, update } from './game';
import { setupGameOver } from './gameOver';
import type { Point } from './geometry';
import { addHitEffects, clearHitEffects, updateHitEffects, type HitEffects } from './hitEffects';
import { preventBrowserGestures, setupDrag } from './input';
import { setupMuteButton } from './muteButton';
import { clearParticles, createParticles, emitImpacts, updateParticles } from './particles';
import { render } from './render';
import { canUseSkill, createSkill, resetSkill, useSkill } from './skill';
import { setupSkillButton } from './skillButton';

const stage = document.querySelector<HTMLDivElement>('#stage');
const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!stage || !canvas) throw new Error('找不到 #stage 或 #game');

const game = createGame();
// 要比拖曳與按鈕的監聽更早建立,第一次互動時音訊才會先啟動
const audio = createAudio();
setupMuteButton(() => {
  setMuted(audio, !audio.muted);
  return audio.muted;
});
const debug = new URLSearchParams(window.location.search).has('debug');
const gameOver = setupGameOver(() => {
  resetGame(game);
  resetSkill(skill);
  clearParticles(particles);
  clearHitEffects(hitEffects);
  gameOver.hide();
  requestFrame();
});
const skill = createSkill();
const skillButton = setupSkillButton(() => {
  const removed = useSkill(skill, game, canAim(game));
  if (removed.length > 0) playSound(audio, 'skill');
  emitImpacts(particles, removed.map((block) => ({ kind: 'destroy', block })));
  requestFrame();
});
const particles = createParticles();
const hitEffects: HitEffects = [];
/** 目前的拖曳狀態;pointermove 只更新這裡,預測留到繪製時才算 */
let aim: AimDrag | null = null;
/** 畫面上虛線目前顯示的發射方向;放開時就用它發射 */
let shownDir: Point | null = null;
let frameRequested = false;
let lastFrameTime: number | null = null;
let ctx: CanvasRenderingContext2D | undefined;

function draw(): void {
  shownDir = aim && aim.angle !== null ? directionOf(aim.angle) : null;
  const path = shownDir && predictPath(launchPoint(game), shownDir, game.blocks);
  if (ctx) render(ctx, game, path, particles, hitEffects, debug ? { aim } : null);
  skillButton.update(skill.usesLeft, canUseSkill(skill, game, canAim(game)));
}

/** 只在畫面需要更新時才畫;回合進行中或還有粒子、命中特效時會自己要求下一個影格 */
function requestFrame(): void {
  if (frameRequested) return;
  frameRequested = true;
  requestAnimationFrame(frame);
}

function frame(now: number): void {
  frameRequested = false;
  const deltaTime =
    lastFrameTime === null ? 0 : Math.min((now - lastFrameTime) / 1000, MAX_FRAME_TIME);
  updateParticles(particles, deltaTime);
  updateHitEffects(hitEffects, deltaTime);
  const wasOver = game.over;
  if (game.volley) update(game, deltaTime);
  const impacts = game.impacts.splice(0);
  emitImpacts(particles, impacts);
  addHitEffects(hitEffects, impacts);
  playImpacts(audio, impacts);
  if (game.over && !wasOver) playSound(audio, 'gameOver');
  draw();
  if (game.over) gameOver.show(game.round, game.score.total);
  if (game.volley || particles.alive > 0 || hitEffects.length > 0) {
    lastFrameTime = now;
    requestFrame();
  } else {
    lastFrameTime = null;
  }
}

function endAim(): void {
  aim = null;
  requestFrame();
}

preventBrowserGestures();
// 改變尺寸會清空畫布,立即重畫以免閃爍
ctx = setupCanvas(canvas, stage, draw);
draw();
setupDrag(canvas, {
  onStart: (start, time) => {
    if (!canAim(game)) return false;
    aim = beginAim(start, time);
    return true;
  },
  onMove: (current, time) => {
    if (!aim) return;
    moveAim(aim, current, time);
    requestFrame();
  },
  onRelease: () => {
    // 已拖回死區(即使畫面還沒重畫)就是取消;否則照畫面上的角度發射
    if (aim && aim.angle !== null && shownDir) {
      fire(game, shownDir);
      playSound(audio, 'launch');
    }
    endAim();
  },
  onCancel: endAim,
});
