/** 音效開關按鈕(HTML),疊在畫布底線下方的左側 */
export function setupMuteButton(onToggle: () => boolean): void {
  const button = document.querySelector<HTMLButtonElement>('#mute');
  if (!button) throw new Error('找不到音效開關按鈕');

  button.addEventListener('click', () => {
    button.textContent = onToggle() ? '音效:關' : '音效:開';
  });
}
