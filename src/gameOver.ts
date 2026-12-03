/** 遊戲結束畫面(HTML 覆蓋層) */
export function setupGameOver(onRestart: () => void): {
  show: (round: number, score: number) => void;
  hide: () => void;
} {
  const panel = document.querySelector<HTMLDivElement>('#game-over');
  const finalRound = document.querySelector<HTMLElement>('#final-round');
  const finalScore = document.querySelector<HTMLElement>('#final-score');
  const restart = document.querySelector<HTMLButtonElement>('#restart');
  if (!panel || !finalRound || !finalScore || !restart) throw new Error('找不到遊戲結束畫面的元素');

  restart.addEventListener('click', onRestart);
  return {
    show: (round, score) => {
      finalRound.textContent = String(round);
      finalScore.textContent = String(score);
      panel.hidden = false;
    },
    hide: () => {
      panel.hidden = true;
    },
  };
}
