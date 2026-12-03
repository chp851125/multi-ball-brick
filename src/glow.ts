/** 發光開關。狀態不保存,重新整理後回到預設值 */
import { GLOW_DEFAULT } from './config';

export interface Glow {
  readonly enabled: boolean;
}

export function setupGlowToggle(onChange: () => void): Glow {
  const button = document.querySelector<HTMLButtonElement>('#glow');
  if (!button) throw new Error('找不到發光開關');

  let enabled: boolean = GLOW_DEFAULT;
  const apply = (): void => {
    button.textContent = `發光:${enabled ? '開' : '關'}`;
    button.setAttribute('aria-pressed', String(enabled));
    // HTML 元件(按鈕、結算畫面)的發光由 CSS 依這個 class 決定
    document.body.classList.toggle('glow', enabled);
  };
  button.addEventListener('click', () => {
    enabled = !enabled;
    apply();
    onChange();
  });
  apply();
  return {
    get enabled() {
      return enabled;
    },
  };
}
