/** 技能按鈕(HTML),疊在畫布底線下方的右側 */
export function setupSkillButton(onPress: () => void): {
  update: (usesLeft: number, enabled: boolean) => void;
} {
  const button = document.querySelector<HTMLButtonElement>('#skill');
  const count = document.querySelector<HTMLSpanElement>('#skill-count');
  if (!button || !count) throw new Error('找不到技能按鈕的元素');

  button.addEventListener('click', onPress);
  return {
    update: (usesLeft, enabled) => {
      button.disabled = !enabled;
      const text = String(usesLeft);
      // 飛行中每個影格都會呼叫,內容沒變就不改 DOM
      if (count.textContent !== text) count.textContent = text;
    },
  };
}
