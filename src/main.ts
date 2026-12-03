import './style.css';
import { setupCanvas } from './canvas';
import { FLOOR_Y, LOGICAL_WIDTH } from './config';
import { preventBrowserGestures, setupPointer, type Point } from './input';
import { render } from './render';

const stage = document.querySelector<HTMLDivElement>('#stage');
const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!stage || !canvas) throw new Error('找不到 #stage 或 #game');

let pointer: Point = { x: LOGICAL_WIDTH / 2, y: FLOOR_Y };
let frameRequested = false;
let ctx: CanvasRenderingContext2D | undefined;

/** 只在畫面需要更新時才畫,同一影格內的多次要求合併成一次 */
function requestRender(): void {
  if (frameRequested) return;
  frameRequested = true;
  requestAnimationFrame(() => {
    frameRequested = false;
    if (ctx) render(ctx, pointer);
  });
}

preventBrowserGestures();
ctx = setupCanvas(canvas, stage, () => {
  // 改變尺寸會清空畫布,立即重畫以免閃爍
  if (ctx) render(ctx, pointer);
});
render(ctx, pointer);
setupPointer(canvas, (point) => {
  pointer = point;
  requestRender();
});
