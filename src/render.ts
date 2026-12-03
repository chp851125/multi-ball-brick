import {
  COLORS,
  FLOOR_LINE_WIDTH,
  FLOOR_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  POINTER_DOT_RADIUS,
} from './config';
import type { Point } from './input';

export function render(ctx: CanvasRenderingContext2D, pointer: Point): void {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.strokeStyle = COLORS.floorLine;
  ctx.lineWidth = FLOOR_LINE_WIDTH;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(LOGICAL_WIDTH, FLOOR_Y);
  ctx.stroke();

  ctx.fillStyle = COLORS.pointerDot;
  ctx.beginPath();
  ctx.arc(pointer.x, pointer.y, POINTER_DOT_RADIUS, 0, Math.PI * 2);
  ctx.fill();
}
