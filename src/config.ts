/** 邏輯解析度:所有遊戲座標都以此為準,與實際螢幕大小無關 */
export const LOGICAL_WIDTH = 360;
export const LOGICAL_HEIGHT = 640;

/** devicePixelRatio 上限,避免高密度螢幕的畫布過大拖慢低階手機 */
export const MAX_DEVICE_PIXEL_RATIO = 2;

/** 底線的 y 座標(邏輯座標) */
export const FLOOR_Y = 580;
export const FLOOR_LINE_WIDTH = 2;

/** HUD(回合、總分、球數)的高度,下緣就是遊戲區的上邊界 */
export const HUD_HEIGHT = 60;
/** 遊戲區:球與瞄準虛線都不可超出。左右為畫布邊,下邊為底線 */
export const PLAY_LEFT = 0;
export const PLAY_RIGHT = LOGICAL_WIDTH;
export const PLAY_TOP = HUD_HEIGHT;
export const PLAY_BOTTOM = FLOOR_Y;

/** 球 */
export const BALL_RADIUS = 6;
/** 球心在遊戲區內可到達的範圍;實際飛行、瞄準預測與位置保險都用這組值 */
export const BALL_MIN_X = PLAY_LEFT + BALL_RADIUS;
export const BALL_MAX_X = PLAY_RIGHT - BALL_RADIUS;
export const BALL_MIN_Y = PLAY_TOP + BALL_RADIUS;
/** 球速(邏輯像素/秒),飛行中固定 */
export const BALL_SPEED = 620;
/** 第 1 回合的球數 */
export const INITIAL_BALL_COUNT = 1;
/** 一排球之間的發射間隔(秒) */
export const LAUNCH_INTERVAL = 0.08;
/** 球落地與發射時的球心高度 */
export const BALL_REST_Y = PLAY_BOTTOM - BALL_RADIUS;
/**
 * 卡住保險:連續這麼久(秒)沒有打到任何方塊、也沒有新球射出,剩餘的球直接視為落地。
 * 需大於球以最小反彈角度上下各飛一趟的時間(約 19 秒),正常下落中的球才不會被切掉。
 */
export const STALL_TIMEOUT = 25;

/** 瞄準死區:指標離發射點小於此距離不顯示虛線,放開也不發射(邏輯像素) */
export const AIM_DEAD_ZONE = 30;
/** 發射角度下限:與水平線的夾角(度) */
export const MIN_LAUNCH_ANGLE_DEG = 10;
/** 反彈後角度下限(度,撞牆與撞方塊都套用):避免在左右牆間近乎水平地彈不下來 */
export const MIN_BOUNCE_ANGLE_DEG = 5;
/** 瞄準虛線最多畫幾次撞牆反彈;超過就停在最後一段的終點 */
export const AIM_MAX_BOUNCES = 1;
export const AIM_DASH = [4, 7];
export const AIM_LINE_WIDTH = 2;

/** 單一模擬步長上限(秒),讓多顆球的撞擊順序接近真實 */
export const MAX_SIM_STEP = 1 / 120;
/** 每個影格的時間差上限(秒,0.05 = 50ms):卡頓或切回分頁時不會一次跳太遠 */
export const MAX_FRAME_TIME = 0.05;
/** 單顆球在一個步長內最多處理的反彈次數 */
export const MAX_BOUNCES_PER_STEP = 16;

/** 發射點圓點(暫代角色) */
export const LAUNCHER_RADIUS = 9;
/** 發射點移到新位置的速度(邏輯像素/秒) */
export const LAUNCHER_MOVE_SPEED = 900;

/** 發射點上方的球數:字型、與發射點圓點的距離、中心離畫布左右邊的最小距離 */
export const BALL_COUNT_FONT = 'bold 13px system-ui, sans-serif';
export const BALL_COUNT_GAP = 10;
export const BALL_COUNT_MARGIN = 18;

/** 網格欄數 */
export const GRID_COLUMNS = 7;
/** 網格列數(含貼著底線的最下面一格;方塊進到那一格即結束) */
export const GRID_ROWS = 10;
/** 網格頂端的 y 座標,緊接在 HUD 下方 */
export const GRID_TOP = PLAY_TOP;
export const CELL_WIDTH = LOGICAL_WIDTH / GRID_COLUMNS;
export const CELL_HEIGHT = (FLOOR_Y - GRID_TOP) / GRID_ROWS;
/** 相鄰方塊之間的空隙,需小於球的直徑,球才不會鑽過去 */
export const BLOCK_GAP = 4;

/**
 * 平衡:新增一排的方塊數量(不含道具),依回合分段。weights 由 min 起依序是各數量的相對權重,
 * 例如 min: 3、weights: [1, 2] 代表 3 個與 4 個的機率比為 1:2。
 * 取回合數 >= fromRound 的最後一段;最大數量不可超過 GRID_COLUMNS - 1。
 */
export const BLOCKS_PER_ROW = [
  { fromRound: 1, min: 2, weights: [1, 1, 1] }, // 2~4
  { fromRound: 20, min: 3, weights: [1, 1] }, // 3~4
  { fromRound: 50, min: 3, weights: [1, 1, 1] }, // 3~5
  { fromRound: 100, min: 3, weights: [15, 45, 40] }, // 3~5,3 個較少見
] as const;
/**
 * 平衡:稀疏排。這一排只放少量方塊,留出缺口讓球有機會打到上方連續反彈。
 * 取回合數 >= fromRound 的最後一段:每排有 chance 的機率是稀疏排;連續 maxGap 排都不是時,下一排一定是。
 * 早於第一段的回合沒有稀疏排。
 */
export const SPARSE_ROWS = [
  { fromRound: 20, chance: 0.2, maxGap: 4 },
  { fromRound: 100, chance: 0.1, maxGap: 9 },
] as const;
/** 平衡:稀疏排的方塊數量 */
export const SPARSE_ROW_BLOCKS = 2;
/** 平衡:方塊基礎血量 = 回合數 × 此值 */
export const BLOCK_HP_PER_ROUND = 1;
/** 平衡:超過這個回合後,血量改用下面的分級倍率 */
export const LATE_HP_START_ROUND = 20;
/**
 * 平衡:超過 LATE_HP_START_ROUND 後,每個方塊依 chance 抽一個等級,血量 = 基礎血量 × min~max 間的隨機倍率。
 * 各級 chance 合計需為 1。倍率不低於 1。
 */
export const LATE_HP_TIERS = [
  { chance: 0.1, min: 1, max: 1.4 }, // 低
  { chance: 0.2, min: 1.4, max: 1.8 }, // 較低
  { chance: 0.4, min: 1.8, max: 2.2 }, // 一般
  { chance: 0.2, min: 2.2, max: 2.6 }, // 較高
  { chance: 0.1, min: 2.6, max: 3 }, // 高
] as const;
/** 平衡:LATE_HP_START_ROUND 以前,方塊血量加倍的機率(0~1) */
export const DOUBLE_HP_CHANCE = 0.2;
/** 平衡:加倍方塊的血量倍率 */
export const DOUBLE_HP_MULTIPLIER = 2;

/** 特效球:每幾回合把該排的「+」改成特效「+」 */
export const SPECIAL_ITEM_INTERVAL = 5;
/** 特效「+」出現的固定順序,走完一輪從頭開始 */
export const SPECIAL_BALL_CYCLE = ['heavy', 'adjacent', 'column', 'row'] as const;
/** 第 1 輪的效果值。重擊:撞到的方塊受到的最低傷害;其他:波及方塊受到的額外傷害 */
export const SPECIAL_BASE_POWER = { heavy: 2, adjacent: 1, column: 1, row: 1 } as const;
/** 每循環一輪,效果值增加多少(重擊球除外) */
export const SPECIAL_POWER_GROWTH = 1;
/** 重擊球傷害隨目前回合成長:回合數 ÷ 此值(捨去小數)+ 1,不低於 SPECIAL_BASE_POWER.heavy */
export const HEAVY_ROUNDS_PER_DAMAGE = 10;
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
export const BLOCK_FONT = 'bold 17px system-ui, sans-serif';
/** 方塊依目前血量區間換色:血量 <= maxHp 的第一個區間 */
export const BLOCK_TIERS = [
  { maxHp: 5, stroke: '#FF4FA3', fill: '#35123A' },
  { maxHp: 10, stroke: '#B45CFF', fill: '#25134A' },
  { maxHp: 20, stroke: '#FF8A2A', fill: '#3A1E12' },
  { maxHp: 40, stroke: '#3DFF8F', fill: '#0E3328' },
  { maxHp: 80, stroke: '#22E6FF', fill: '#0C2C48' },
  { maxHp: Infinity, stroke: '#FF3B6B', fill: '#440F24' },
] as const;
export function blockTier(hp: number): (typeof BLOCK_TIERS)[number] {
  // 每個影格、每個方塊都會呼叫,用迴圈避免配置閉包
  for (let i = 0; i < BLOCK_TIERS.length; i++) {
    if (hp <= BLOCK_TIERS[i].maxHp) return BLOCK_TIERS[i];
  }
  return BLOCK_TIERS[BLOCK_TIERS.length - 1];
}

/** 特效球命中表現:持續時間(秒)、閃色與色條的起始不透明度(之後線性淡出) */
export const HIT_EFFECT_DURATION = 0.15;
export const HIT_FLASH_ALPHA = 0.75;
export const HIT_BAR_ALPHA = 0.4;
/** 同時存在的命中特效上限(一次特效球撞擊算一個),超過時丟掉最舊的 */
export const MAX_HIT_EFFECTS = 20;

/** 粒子總數上限 */
export const MAX_PARTICLES = 120;
export const PARTICLE_SIZE = 3;
/** 每秒速度衰減比例 */
export const PARTICLE_DRAG = 3;
/** 撞擊與消除各噴幾顆、初速(邏輯像素/秒)、壽命(秒) */
export const PARTICLE_BURSTS = {
  hit: { count: 3, speed: 90, life: 0.22 },
  destroy: { count: 10, speed: 150, life: 0.4 },
} as const;

/** HUD 分三欄(回合、總分、球數),每欄上方小標籤、下方大數字 */
export const HUD_LABEL_FONT = '13px system-ui, sans-serif';
export const HUD_VALUE_FONT = 'bold 22px system-ui, sans-serif';
export const HUD_MARGIN = 12;
export const HUD_LABEL_Y = 13;
export const HUD_VALUE_Y = 34;
export const DEBUG_FONT = '11px monospace';
export const DEBUG_Y = 53;
/** 瞄準角度除錯資訊畫在底線上方:最下面那一格在遊戲進行中不會有方塊 */
export const DEBUG_AIM_Y = FLOOR_Y - 36;
/** 球種除錯資訊畫在底線下方左側,避免蓋住方塊 */
export const DEBUG_BALLS_Y = FLOOR_Y + 18;
export const DEBUG_LINE_HEIGHT = 15;
/** 效能資訊(FPS、耗時)畫在瞄準角度上方 */
export const DEBUG_PERF_Y = DEBUG_AIM_Y - DEBUG_LINE_HEIGHT;
/** FPS 與平均、最大耗時的統計區間(秒) */
export const PERF_WINDOW = 0.5;
/** 球種除錯資訊的左緣 */
export const DEBUG_BALLS_X = 108;

export const COLORS = {
  background: '#0B0F2A',
  floorLine: '#22E6FF',
  gridLine: '#1E6BFF',
  launcher: '#FFFFFF',
  aimLine: '#22E6FF',
  blockText: '#FFFFFF',
  itemFill: '#050818',
  hudLabel: '#22E6FF',
  hudText: '#D8F7FF',
  hudScore: '#FFE94A',
  debugText: '#FFB347',
} as const;

/** 音效:主音量(0~1)、同時發聲數上限、「球打方塊」音效的最短間隔(毫秒) */
export const AUDIO_MASTER_VOLUME = 0.25;
export const AUDIO_MAX_VOICES = 8;
export const AUDIO_TICK_MIN_INTERVAL_MS = 40;
/** 音量包絡:起音時間(秒)與衰減終點(指數衰減不能到 0) */
export const AUDIO_ATTACK = 0.004;
export const AUDIO_SILENCE = 0.0001;
/** 球打方塊的音高:剩餘血量越少越高,最多高出此比例;血量在此值以上不再變化 */
export const AUDIO_TICK_PITCH_RANGE = 0.35;
export const AUDIO_TICK_PITCH_MAX_HP = 40;

/** 一個音:頻率(Hz,有 to 時滑到該頻率)、長度(秒)、音量(相對主音量) */
export interface SoundNote {
  freq: number;
  to?: number;
  duration: number;
  gain: number;
}
export interface Sound {
  wave: OscillatorType;
  /** 依序播放,共用一個振盪器,所以一個音效只佔一個發聲數 */
  notes: readonly SoundNote[];
  /** 發聲數滿時,擠掉最舊的一般音效而不是被丟棄 */
  priority?: boolean;
}

const note = (freq: number, duration: number, gain: number, to?: number): SoundNote => ({
  freq,
  to,
  duration,
  gain,
});

export const SOUNDS = {
  launch: { wave: 'triangle', notes: [note(330, 0.07, 0.4, 520)] },
  tick: { wave: 'sine', notes: [note(1200, 0.025, 0.35)] },
  pop: { wave: 'sine', notes: [note(420, 0.08, 0.6, 160)] },
  pickup: { wave: 'triangle', notes: [note(520, 0.12, 0.55, 1040)], priority: true },
  pickupSpecial: {
    wave: 'square',
    notes: [note(660, 0.09, 0.28, 880), note(990, 0.2, 0.3, 1480)],
    priority: true,
  },
  /** 重擊:低沉的撞擊 */
  heavy: { wave: 'square', notes: [note(150, 0.11, 0.4, 60)] },
  /** 相鄰:兩下往下的短音 */
  adjacent: { wave: 'triangle', notes: [note(740, 0.04, 0.45), note(490, 0.06, 0.45)] },
  /** 直排:往上滑 */
  column: { wave: 'sawtooth', notes: [note(300, 0.1, 0.22, 1500)] },
  /** 橫排:同一高音快速兩下 */
  row: { wave: 'square', notes: [note(1760, 0.035, 0.18), note(1760, 0.06, 0.18)] },
  skill: {
    wave: 'sawtooth',
    notes: [note(120, 0.22, 0.35, 1600), note(1600, 0.18, 0.3, 200)],
    priority: true,
  },
  gameOver: {
    wave: 'triangle',
    notes: [note(440, 0.18, 0.6), note(330, 0.18, 0.6), note(220, 0.45, 0.6, 90)],
    priority: true,
  },
} satisfies Record<string, Sound>;

export type SoundName = keyof typeof SOUNDS;
