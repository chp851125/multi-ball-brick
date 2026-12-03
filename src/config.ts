/** 邏輯解析度:所有遊戲座標都以此為準,與實際螢幕大小無關 */
export const LOGICAL_WIDTH = 360;
export const LOGICAL_HEIGHT = 640;

/** devicePixelRatio 上限,避免高密度螢幕的畫布過大拖慢低階手機 */
export const MAX_DEVICE_PIXEL_RATIO = 3;

/** 底線的 y 座標(邏輯座標) */
export const FLOOR_Y = 580;
export const FLOOR_LINE_WIDTH = 2;

/** 驗證觸控座標用的圓點半徑 */
export const POINTER_DOT_RADIUS = 8;

export const COLORS = {
  background: '#0B0F2A',
  floorLine: '#22E6FF',
  pointerDot: '#FFE94A',
} as const;
