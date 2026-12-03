import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './config';

export interface Point {
  x: number;
  y: number;
}

const clamp = (value: number, max: number): number => Math.min(Math.max(value, 0), max);

/** 把螢幕座標換算成邏輯座標,超出畫布(黑邊)時夾在邊界上 */
export function toLogicalPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number): Point {
  const rect = canvas.getBoundingClientRect();
  return {
    x: clamp(((clientX - rect.left) * LOGICAL_WIDTH) / rect.width, LOGICAL_WIDTH),
    y: clamp(((clientY - rect.top) * LOGICAL_HEIGHT) / rect.height, LOGICAL_HEIGHT),
  };
}

/** 觸控與滑鼠統一用 Pointer Events 處理 */
export function setupPointer(canvas: HTMLCanvasElement, onMove: (point: Point) => void): void {
  const handle = (event: PointerEvent): void => {
    if (!event.isPrimary) return;
    onMove(toLogicalPoint(canvas, event.clientX, event.clientY));
  };
  window.addEventListener('pointerdown', handle);
  window.addEventListener('pointermove', handle);
}

/** CSS 擋不住的瀏覽器手勢(主要是 iOS Safari 的下拉、雙指與雙擊縮放) */
export function preventBrowserGestures(): void {
  const block = (event: Event): void => event.preventDefault();
  const options: AddEventListenerOptions = { passive: false };
  for (const type of ['touchmove', 'gesturestart', 'dblclick', 'contextmenu']) {
    document.addEventListener(type, block, options);
  }
}
