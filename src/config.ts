/** 邏輯解析度:所有遊戲座標都以此為準,與實際螢幕大小無關 */
export const LOGICAL_WIDTH = 360;
export const LOGICAL_HEIGHT = 640;

/** devicePixelRatio 上限,避免高密度螢幕的畫布過大拖慢低階手機 */
export const MAX_DEVICE_PIXEL_RATIO = 3;

/** 底線的 y 座標(邏輯座標) */
export const FLOOR_Y = 580;
export const FLOOR_LINE_WIDTH = 2;

/** 球 */
export const BALL_RADIUS = 5;
/** 球速(邏輯像素/秒),飛行中固定 */
export const BALL_SPEED = 620;
/** 每回合球數(本階段先寫死) */
export const BALL_COUNT = 10;
/** 一排球之間的發射間隔(秒) */
export const LAUNCH_INTERVAL = 0.08;
/** 球落地與發射時的球心高度 */
export const BALL_REST_Y = FLOOR_Y - BALL_RADIUS;

/** 瞄準:拖曳距離小於此值視為取消(邏輯像素) */
export const MIN_DRAG_DISTANCE = 24;
/** 發射角度下限:與水平線的夾角(度) */
export const MIN_LAUNCH_ANGLE_DEG = 10;
/** 反彈後角度下限(度):避免撞到方塊角後在兩側牆間近乎水平地彈不下來 */
export const MIN_BOUNCE_ANGLE_DEG = 5;
/** 瞄準虛線反彈後那一段的最大長度 */
export const AIM_REFLECT_LENGTH = 120;
export const AIM_DASH = [4, 7];
export const AIM_LINE_WIDTH = 2;

/** 單一模擬步長上限(秒),讓多顆球的撞擊順序接近真實 */
export const MAX_SIM_STEP = 1 / 120;
/** 每個影格最多補算的時間(秒),避免切回分頁時一次跳太遠 */
export const MAX_FRAME_TIME = 0.05;
/** 單顆球在一個步長內最多處理的反彈次數 */
export const MAX_BOUNCES_PER_STEP = 16;

/** 發射點圓點(暫代角色) */
export const LAUNCHER_RADIUS = 9;
/** 發射點移到新位置的速度(邏輯像素/秒) */
export const LAUNCHER_MOVE_SPEED = 900;

export const BLOCK_LINE_WIDTH = 2;
export const BLOCK_FONT = 'bold 16px system-ui, sans-serif';

export const COLORS = {
  background: '#0B0F2A',
  floorLine: '#22E6FF',
  ball: '#D8F7FF',
  launcher: '#FFE94A',
  aimLine: '#22E6FF',
  blockStroke: '#FF4FA3',
  blockFill: '#2A1640',
  blockText: '#D8F7FF',
} as const;
