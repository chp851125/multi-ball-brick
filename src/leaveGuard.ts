/** 誤按「上一頁」防呆:遊戲進行中多墊一筆歷史紀錄,第一次上一頁只會跳出確認畫面 */
export function setupLeaveGuard(options: {
  inProgress: () => boolean;
  onOpen: () => void;
  onResume: () => void;
}): { arm: () => void; isOpen: () => boolean } {
  const panel = document.querySelector<HTMLDivElement>('#leave');
  const resume = document.querySelector<HTMLButtonElement>('#resume');
  const stage = document.querySelector<HTMLDivElement>('#stage');
  if (!panel || !resume || !stage) throw new Error('找不到離開確認畫面的元素');

  const isGuardState = (state: unknown): boolean =>
    typeof state === 'object' && state !== null && 'leaveGuard' in state;

  // 重新整理後可能還停在墊的那一筆上,不要再疊一筆
  const arm = (): void => {
    if (!isGuardState(history.state)) history.pushState({ leaveGuard: true }, '');
  };
  const close = (): void => {
    if (panel.hidden) return;
    panel.hidden = true;
    stage.inert = false;
    options.onResume();
  };

  // 瀏覽器會略過沒有使用者操作就加入的歷史紀錄,所以 arm 只在按鈕點擊時呼叫
  resume.addEventListener('click', () => {
    arm();
    close();
  });
  window.addEventListener('popstate', (event) => {
    if (isGuardState(event.state)) {
      close();
    } else if (!options.inProgress()) {
      // 沒有進行中的遊戲就不攔,直接再退一步
      history.back();
    } else {
      panel.hidden = false;
      stage.inert = true;
      options.onOpen();
    }
  });
  // 重新整理、關閉分頁也先確認;是否顯示由瀏覽器決定(iOS Safari 不支援)
  window.addEventListener('beforeunload', (event) => {
    if (options.inProgress()) event.preventDefault();
  });

  return { arm, isOpen: () => !panel.hidden };
}
