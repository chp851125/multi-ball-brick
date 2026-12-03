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
/** 第 1 回合的球數 */
export const INITIAL_BALL_COUNT = 1;
/** 一排球之間的發射間隔(秒) */
export const LAUNCH_INTERVAL = 0.08;
/** 球落地與發射時的球心高度 */
export const BALL_REST_Y = FLOOR_Y - BALL_RADIUS;

/** 瞄準:拖曳距離小於此值視為取消(邏輯像素) */
export const MIN_DRAG_DISTANCE = 8;
/** 發射角度下限:與水平線的夾角(度) */
export const MIN_LAUNCH_ANGLE_DEG = 10;
/** 反彈後角度下限(度):避免撞到方塊角後在兩側牆間近乎水平地彈不下來 */
export const MIN_BOUNCE_ANGLE_DEG = 5;
/** 瞄準虛線最多畫幾次撞牆反彈;超過就停在最後一段的終點 */
export const AIM_MAX_BOUNCES = 4;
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

/** 網格欄數 */
export const GRID_COLUMNS = 7;
/** 網格列數(含貼著底線的最下面一格;方塊進到那一格即結束) */
export const GRID_ROWS = 10;
/** 網格頂端的 y 座標,上方留給回合數、總分與球數 */
export const GRID_TOP = 60;
export const CELL_WIDTH = LOGICAL_WIDTH / GRID_COLUMNS;
export const CELL_HEIGHT = (FLOOR_Y - GRID_TOP) / GRID_ROWS;
/** 相鄰方塊之間的空隙,需小於球的直徑,球才不會鑽過去 */
export const BLOCK_GAP = 4;

/** 平衡:新增一排時,道具以外的每一格出現方塊的機率(0~1) */
export const BLOCK_SPAWN_CHANCE = 0.5;
/** 平衡:方塊血量 = 回合數 × 此倍率 */
export const BLOCK_HP_PER_ROUND = 1;
/** 平衡:方塊血量加倍的機率(0~1) */
export const DOUBLE_HP_CHANCE = 0.2;
/** 平衡:加倍方塊的血量倍率 */
export const DOUBLE_HP_MULTIPLIER = 2;

/** 特效球:每幾回合把該排的「+」改成特效「+」 */
export const SPECIAL_ITEM_INTERVAL = 5;
/** 特效「+」出現的固定順序,走完一輪從頭開始 */
export const SPECIAL_BALL_CYCLE = ['heavy', 'adjacent', 'column', 'row'] as const;
/** 第 1 輪的效果值。重擊:撞到的方塊受到的傷害;其他:波及方塊受到的額外傷害 */
export const SPECIAL_BASE_POWER = { heavy: 2, adjacent: 1, column: 1, row: 1 } as const;
/** 每循環一輪,效果值增加多少 */
export const SPECIAL_POWER_GROWTH = 1;
/** 球與「+」道具的顏色 */
export const BALL_TYPE_COLORS = {
  normal: '#FFFFFF',
  heavy: '#FFE94A',
  adjacent: '#FF3B4E',
  column: '#B45CFF',
  row: '#1E6BFF',
} as const;

/** 加球道具 */
export const ITEM_RADIUS = 11;
export const ITEM_LINE_WIDTH = 2;
/** 道具中「+」從中心伸出的長度 */
export const ITEM_PLUS_SIZE = 5;
/** 特效道具符號從中心伸出的長度與箭頭大小 */
export const ITEM_SYMBOL_SIZE = 6;
export const ITEM_ARROW_SIZE = 3;

/** 技能(消除最下方一排方塊)每局可用次數 */
export const SKILL_USES = 2;

export const BLOCK_LINE_WIDTH = 2;
export const BLOCK_FONT = 'bold 16px system-ui, sans-serif';

/** HUD 分三欄(回合、總分、球數),每欄上方小標籤、下方大數字 */
export const HUD_LABEL_FONT = '13px system-ui, sans-serif';
export const HUD_VALUE_FONT = 'bold 22px system-ui, sans-serif';
export const HUD_MARGIN = 12;
export const HUD_LABEL_Y = 13;
export const HUD_VALUE_Y = 34;
export const DEBUG_FONT = '12px monospace';
export const DEBUG_Y = 53;
/** 球種除錯資訊畫在底線下方左側,避免蓋住方塊 */
export const DEBUG_BALLS_Y = FLOOR_Y + 18;
export const DEBUG_LINE_HEIGHT = 15;

export const COLORS = {
  background: '#0B0F2A',
  floorLine: '#22E6FF',
  launcher: '#FFE94A',
  aimLine: '#22E6FF',
  blockStroke: '#FF4FA3',
  blockFill: '#2A1640',
  blockText: '#D8F7FF',
  hudText: '#D8F7FF',
  hudScore: '#FFE94A',
  debugText: '#FFB347',
} as const;
