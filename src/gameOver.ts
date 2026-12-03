/** 遊戲結束畫面(HTML 覆蓋層) */
export function setupGameOver(onRestart: () => void): {
  show: (score: number) => void;
  hide: () => void;
} {
  const panel = document.querySelector<HTMLDivElement>('#game-over');
  const score = document.querySelector<HTMLParagraphElement>('#score');
  const restart = document.querySelector<HTMLButtonElement>('#restart');
  if (!panel || !score || !restart) throw new Error('找不到遊戲結束畫面的元素');

  restart.addEventListener('click', onRestart);
  return {
    show: (value) => {
      score.textContent = String(value);
      panel.hidden = false;
    },
    hide: () => {
      panel.hidden = true;
    },
  };
}
