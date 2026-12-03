import './style.css';
import { createAimPath, directionOf, moveAim, predictPath, type AimDrag } from './aim';
import { createAudio, playImpacts, playSound, setMuted } from './audio';
import { setupCanvas } from './canvas';
import { MAX_FRAME_TIME } from './config';
import { canAim, createGame, fire, launchPoint, resetGame, update } from './game';
import { setupGameOver } from './gameOver';
import type { Point } from './geometry';
import { addHitEffects, clearHitEffects, updateHitEffects, type HitEffects } from './hitEffects';
import { preventBrowserGestures, setupDrag } from './input';
import { setupLeaveGuard } from './leaveGuard';
import { setupMenu } from './menu';
import { setupMuteButton } from './muteButton';
import { clearParticles, createParticles, emitImpacts, updateParticles } from './particles';
import { createPerf, recordFrame } from './perf';
import { render, type DebugInfo } from './render';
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
/** null 表示未開 ?debug */
const debug: DebugInfo | null = new URLSearchParams(window.location.search).has('debug')
  ? { aim: null, perf: createPerf() }
  : null;
const gameOver = setupGameOver(() => {
  resetGame(game);
  resetSkill(skill);
  clearParticles(particles);
  clearHitEffects(hitEffects);
  gameOver.hide();
  leaveGuard.arm();
  requestFrame();
});
const skill = createSkill();
const skillButton = setupSkillButton(() => {
  const removed = useSkill(skill, game, canAim(game));
  if (removed.length > 0) playSound(audio, 'skill');
  emitImpacts(particles, removed.map((block) => ({ kind: 'destroy', block })));
  requestFrame();
});
const menu = setupMenu(() => {
  leaveGuard.arm();
  requestFrame();
});
const leaveGuard = setupLeaveGuard({
  inProgress: () => !menu.isOpen() && !game.over,
  onOpen: () => endAim(),
  onResume: () => requestFrame(),
});
const particles = createParticles();
const hitEffects: HitEffects = [];
/** 目前的拖曳狀態;pointermove 只更新這裡,預測留到繪製時才算 */
let aim: AimDrag | null = null;
let frameRequested = false;
let lastFrameTime: number | null = null;
let ctx: CanvasRenderingContext2D | undefined;


/** 繪製時重複使用的暫存物件,避免每個影格配置 */
const aimOrigin: Point = { x: 0, y: 0 };
const aimDir: Point = { x: 0, y: 0 };
const aimPath = createAimPath();

function draw(): void {
  const path =
    aim && aim.angle !== null
      ? predictPath(launchPoint(game, aimOrigin), directionOf(aim.angle, aimDir), game.blocks, aimPath)
      : null;
  if (debug) debug.aim = aim;
  if (ctx) render(ctx, game, path, particles, hitEffects, debug);
  skillButton.update(skill.usesLeft, canUseSkill(skill, game, canAim(game)));
}

/** 只在畫面需要更新時才畫;回合進行中或還有粒子、命中特效時會自己要求下一個影格 */
function requestFrame(): void {
  if (frameRequested) return;
  frameRequested = true;
  requestAnimationFrame(frame);
}

function frame(now: number): void {
  const workStart = debug ? performance.now() : 0;
  frameRequested = false;
  const interval = lastFrameTime === null ? null : (now - lastFrameTime) / 1000;
  // 離開確認畫面開著時遊戲暫停
  const paused = leaveGuard.isOpen();
  const deltaTime = paused ? 0 : Math.min(interval ?? 0, MAX_FRAME_TIME);
  updateParticles(particles, deltaTime);
  updateHitEffects(hitEffects, deltaTime);
  const wasOver = game.over;
  if (game.volley && !paused) update(game, deltaTime);
  if (game.impacts.length > 0) {
    emitImpacts(particles, game.impacts);
    addHitEffects(hitEffects, game.impacts);
    playImpacts(audio, game.impacts);
    // 清空重用同一個陣列
    game.impacts.length = 0;
  }
  const justEnded = game.over && !wasOver;
  if (justEnded) playSound(audio, 'gameOver');
  draw();
  if (justEnded) gameOver.show(game.round, game.score.total);
  if (debug) recordFrame(debug.perf, interval, performance.now() - workStart);
  if (!paused && (game.volley || particles.alive > 0 || hitEffects.length > 0)) {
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

// 分頁切到背景時 requestAnimationFrame 會停住;切走時丟掉上一格時間,回來從 0 開始算
document.addEventListener('visibilitychange', () => {
  if (document.hidden) lastFrameTime = null;
});

preventBrowserGestures();
// 改變尺寸會清空畫布,立即重畫以免閃爍
ctx = setupCanvas(canvas, stage, draw);
draw();
setupDrag(canvas, {
  onStart: (start) => {
    if (menu.isOpen() || leaveGuard.isOpen() || !canAim(game)) return false;
    // 按下的當下就朝那個位置瞄準
    aim = { angle: null };
    moveAim(aim, launchPoint(game), start);
    requestFrame();
    return true;
  },
  onMove: (current) => {
    if (!aim) return;
    moveAim(aim, launchPoint(game), current);
    requestFrame();
  },
  onRelease: () => {
    // 指標在取消區就是取消;否則朝瞄準角度發射
    if (aim && aim.angle !== null) {
      fire(game, directionOf(aim.angle));
      playSound(audio, 'launch');
    }
    endAim();
  },
  onCancel: endAim,
});
