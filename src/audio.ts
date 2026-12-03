/** 音效:AudioContext、主音量與靜音狀態。全部用 Web Audio 合成,不使用音檔 */
import {
  AUDIO_ATTACK,
  AUDIO_MASTER_VOLUME,
  AUDIO_MAX_VOICES,
  AUDIO_SILENCE,
  AUDIO_TICK_MIN_INTERVAL_MS,
  AUDIO_TICK_PITCH_MAX_HP,
  AUDIO_TICK_PITCH_RANGE,
  SOUNDS,
  type Sound,
  type SoundName,
} from './config';
import type { Impact } from './game';

interface Voice {
  oscillator: OscillatorNode;
  gain: GainNode;
  priority: boolean;
}

export interface GameAudio {
  /** 第一次使用者互動前是 null */
  context: AudioContext | null;
  master: GainNode | null;
  muted: boolean;
  /** 已要求 resume、尚未完成:這段時間排入的音效會在啟動後播出 */
  resuming: boolean;
  /** 正在發聲的音效,最舊的在最前面 */
  voices: Voice[];
  lastTickTime: number;
}

export function createAudio(): GameAudio {
  const audio: GameAudio = {
    context: null,
    master: null,
    muted: false,
    resuming: false,
    voices: [],
    lastTickTime: -Infinity,
  };

  // 瀏覽器只允許在使用者互動中啟動音訊。觸控裝置認的是放開(pointerup / touchend)而不是按下,
  // 所以兩邊都要掛;用 capture 讓它早於發射、按鈕等處理
  const unlock = (): void => {
    if (!audio.context) createContext(audio);
    resume(audio);
  };
  for (const type of ['pointerdown', 'pointerup', 'touchend']) {
    window.addEventListener(type, unlock, { capture: true });
  }

  // 分頁切到背景時暫停,回來再繼續
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audio.resuming = false;
      audio.context?.suspend().catch(ignore);
    } else {
      resume(audio);
    }
  });

  return audio;
}

const ignore = (): void => {};

function createContext(audio: GameAudio): void {
  try {
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = audio.muted ? 0 : AUDIO_MASTER_VOLUME;
    master.connect(context.destination);
    audio.context = context;
    audio.master = master;
  } catch {
    // 不支援 Web Audio 的環境:沒有聲音,遊戲照常
  }
}

function resume(audio: GameAudio): void {
  const { context } = audio;
  if (!context || context.state === 'running') return;
  audio.resuming = true;
  const done = (): void => {
    audio.resuming = false;
  };
  context.resume().then(done, done);
}

export function setMuted(audio: GameAudio, muted: boolean): void {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : AUDIO_MASTER_VOLUME;
}

/** pitch 是頻率倍率。尚未啟動、靜音、在背景或發聲數已滿時安靜忽略 */
export function playSound(audio: GameAudio, name: SoundName, pitch = 1): void {
  const { context, master } = audio;
  if (!context || !master || audio.muted || document.hidden) return;
  if (context.state !== 'running' && !audio.resuming) return;

  const sound: Sound = SOUNDS[name];
  const priority = sound.priority ?? false;
  if (audio.voices.length >= AUDIO_MAX_VOICES && !(priority && dropOldest(audio, context))) return;

  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = sound.wave;
  let time = context.currentTime;
  gain.gain.setValueAtTime(AUDIO_SILENCE, time);
  for (const { freq, to, duration, gain: volume } of sound.notes) {
    const end = time + duration;
    oscillator.frequency.setValueAtTime(freq * pitch, time);
    if (to !== undefined) oscillator.frequency.exponentialRampToValueAtTime(to * pitch, end);
    gain.gain.linearRampToValueAtTime(volume, time + AUDIO_ATTACK);
    gain.gain.exponentialRampToValueAtTime(AUDIO_SILENCE, end);
    time = end;
  }
  oscillator.connect(gain).connect(master);

  const voice: Voice = { oscillator, gain, priority };
  audio.voices.push(voice);
  oscillator.onended = () => {
    const index = audio.voices.indexOf(voice);
    if (index >= 0) audio.voices.splice(index, 1);
    gain.disconnect();
  };
  oscillator.start();
  oscillator.stop(time);
}

/** 停掉最舊的一般音效,騰出一個發聲數。全部都是重要音效時回傳 false */
function dropOldest(audio: GameAudio, context: AudioContext): boolean {
  const index = audio.voices.findIndex((voice) => !voice.priority);
  if (index < 0) return false;
  const [{ oscillator, gain }] = audio.voices.splice(index, 1);
  const now = context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setTargetAtTime(0, now, AUDIO_ATTACK);
  oscillator.stop(now + AUDIO_ATTACK * 4);
  return true;
}

/** 球打方塊:受最短間隔限制,剩餘血量越少音越高 */
function playTick(audio: GameAudio, hp: number): void {
  const now = performance.now();
  if (now - audio.lastTickTime < AUDIO_TICK_MIN_INTERVAL_MS) return;
  audio.lastTickTime = now;
  const ratio = Math.min(hp, AUDIO_TICK_PITCH_MAX_HP) / AUDIO_TICK_PITCH_MAX_HP;
  playSound(audio, 'tick', 1 + AUDIO_TICK_PITCH_RANGE * (1 - ratio));
}

/** 播放一個影格內的撞擊與道具事件。同一種音效一個影格只播一次,避免疊加成噪音 */
export function playImpacts(audio: GameAudio, impacts: readonly Impact[]): void {
  const sounds = new Set<SoundName>();
  let tickHp: number | null = null;
  for (const impact of impacts) {
    if (impact.kind === 'destroy') sounds.add('pop');
    else if (impact.kind === 'pickup') {
      sounds.add(impact.type === 'normal' ? 'pickup' : 'pickupSpecial');
    } else if (impact.type !== 'normal') sounds.add(impact.type);
    // 一般球把方塊打掉時只播消除音
    else if (impact.block.hp > 0) tickHp = impact.block.hp;
  }
  for (const name of sounds) playSound(audio, name);
  if (tickHp !== null) playTick(audio, tickHp);
}
