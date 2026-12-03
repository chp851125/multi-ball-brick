/** 選單頁(HTML 覆蓋層):遊戲名稱、開始遊戲、遊戲規則 */
export function setupMenu(onStart: () => void): { isOpen: () => boolean } {
  const find = <T extends HTMLElement>(selector: string): T => {
    const element = document.querySelector<T>(selector);
    if (!element) throw new Error(`找不到選單元素 ${selector}`);
    return element;
  };
  const menu = find('#menu');
  const stage = find('#stage');
  const home = find('#menu-home');
  const rules = find('#menu-rules');

  const showRules = (show: boolean): void => {
    home.hidden = show;
    rules.hidden = !show;
  };
  // 選單開著時,鍵盤焦點也不能跑到後面的遊戲按鈕
  stage.inert = true;
  find('#show-rules').addEventListener('click', () => showRules(true));
  find('#hide-rules').addEventListener('click', () => showRules(false));
  find('#start').addEventListener('click', () => {
    menu.hidden = true;
    stage.inert = false;
    onStart();
  });
  return { isOpen: () => !menu.hidden };
}
