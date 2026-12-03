import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './config';
import type { Point } from './geometry';

/** 把螢幕座標換算成邏輯座標。不夾在畫布內,手指拖到黑邊上仍然有效 */
export function toLogicalPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number): Point {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) * LOGICAL_WIDTH) / rect.width,
    y: ((clientY - rect.top) * LOGICAL_HEIGHT) / rect.height,
  };
}

export interface DragHandlers {
  /** 回傳 false 表示現在不接受拖曳 */
  onStart: () => boolean;
  onMove: (start: Point, current: Point) => void;
  onRelease: (start: Point, current: Point) => void;
  onCancel: () => void;
}

/** 觸控與滑鼠統一用 Pointer Events 處理 */
export function setupDrag(canvas: HTMLCanvasElement, handlers: DragHandlers): void {
  let drag: { id: number; start: Point } | null = null;
  const pointOf = (event: PointerEvent): Point =>
    toLogicalPoint(canvas, event.clientX, event.clientY);

  const cancel = (): void => {
    if (!drag) return;
    drag = null;
    handlers.onCancel();
  };

  window.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    cancel();
    // 按在按鈕上是要按按鈕,不開始瞄準
    if (event.target instanceof Element && event.target.closest('button')) return;
    if (!handlers.onStart()) return;
    drag = { id: event.pointerId, start: pointOf(event) };
    // 滑鼠:擋掉瀏覽器自己的文字選取與拖放,避免中途搶走指標事件。觸控維持原行為
    if (event.pointerType === 'mouse') event.preventDefault();
    // 拖到畫布或視窗外仍持續收到事件
    canvas.setPointerCapture(event.pointerId);
  });
  window.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    // 滑鼠在視窗外放開時收不到 pointerup
    if (event.pointerType === 'mouse' && (event.buttons & 1) === 0) cancel();
    else handlers.onMove(drag.start, pointOf(event));
  });
  window.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return;
    const { start } = drag;
    drag = null;
    handlers.onRelease(start, pointOf(event));
  });
  window.addEventListener('pointercancel', (event) => {
    if (drag?.id === event.pointerId) cancel();
  });
  window.addEventListener('blur', cancel);
}

/** CSS 擋不住的瀏覽器手勢(主要是 iOS Safari 的下拉、雙指與雙擊縮放) */
export function preventBrowserGestures(): void {
  const block = (event: Event): void => event.preventDefault();
  const options: AddEventListenerOptions = { passive: false };
  for (const type of ['touchmove', 'gesturestart', 'dblclick', 'contextmenu']) {
    document.addEventListener(type, block, options);
  }
}
