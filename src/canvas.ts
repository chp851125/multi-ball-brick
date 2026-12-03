import { LOGICAL_HEIGHT, LOGICAL_WIDTH, MAX_DEVICE_PIXEL_RATIO } from './config';

/**
 * 讓畫布等比例縮放到容器內,並依 devicePixelRatio 設定實際像素數。
 * 之後的繪圖一律使用邏輯座標。每次尺寸改變後會呼叫 onResize 重畫。
 */
export function setupCanvas(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
  onResize: () => void,
): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('無法取得 Canvas 2D context');

  const resize = (): void => {
    const { clientWidth, clientHeight } = container;
    const scale = Math.min(clientWidth / LOGICAL_WIDTH, clientHeight / LOGICAL_HEIGHT);
    const cssWidth = LOGICAL_WIDTH * scale;
    const cssHeight = LOGICAL_HEIGHT * scale;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);

    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    canvas.width = Math.max(1, Math.round(cssWidth * dpr));
    canvas.height = Math.max(1, Math.round(cssHeight * dpr));
    // 改變 canvas 尺寸會重置 transform,所以每次都要重設
    ctx.setTransform(canvas.width / LOGICAL_WIDTH, 0, 0, canvas.height / LOGICAL_HEIGHT, 0, 0);
    onResize();
  };

  new ResizeObserver(resize).observe(container);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);

  // 視窗拖到不同密度的螢幕時,尺寸不一定改變,需另外監聽 DPR
  const watchPixelRatio = (): void => {
    window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
      'change',
      () => {
        resize();
        watchPixelRatio();
      },
      { once: true },
    );
  };
  watchPixelRatio();

  resize();
  return ctx;
}
