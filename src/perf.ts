/** ?debug 的效能觀察:FPS 與每個影格主迴圈(更新 + 繪製)花的 JavaScript 時間 */
import { PERF_WINDOW } from './config';

export interface Perf {
  /** 上一個影格的耗時(毫秒) */
  lastMs: number;
  /** 目前統計區間內累積的值 */
  seconds: number;
  frames: number;
  sumMs: number;
  maxMs: number;
  /** 上一個完整區間的結果,每個區間才組一次字串 */
  summary: string;
}

export function createPerf(): Perf {
  return { lastMs: 0, seconds: 0, frames: 0, sumMs: 0, maxMs: 0, summary: 'FPS - / 平均 - 最大 -' };
}

/**
 * interval:與上一個影格的間隔(秒,未套上限)。畫面靜止後的第一個影格沒有間隔,傳 null,
 * 只記錄單格耗時,不列入 FPS 統計。
 */
export function recordFrame(perf: Perf, interval: number | null, workMs: number): void {
  perf.lastMs = workMs;
  if (interval === null) return;
  perf.seconds += interval;
  perf.frames += 1;
  perf.sumMs += workMs;
  perf.maxMs = Math.max(perf.maxMs, workMs);
  if (perf.seconds < PERF_WINDOW) return;
  const fps = Math.round(perf.frames / perf.seconds);
  const average = (perf.sumMs / perf.frames).toFixed(1);
  perf.summary = `FPS ${fps} / 平均 ${average} 最大 ${perf.maxMs.toFixed(1)}`;
  perf.seconds = perf.frames = perf.sumMs = perf.maxMs = 0;
}
