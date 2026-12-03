# multi-ball-brick

仿 BBTAN 玩法的網頁小遊戲。Vite + TypeScript + Canvas 2D,部署在 GitHub Pages。

目前進度:選單頁與遊戲規則、發射點上方的球數、網頁 icon、按住指向瞄準、連續發射與碰撞、回合與方塊系統、加球道具與四種特效球、結束與重新開始、清除最下方一排的技能(每局 2 次)、總分、霓虹風格與碰撞粒子、特效球命中閃色、Web Audio 合成音效(左下角可開關)。

網址加上 `?debug` 可顯示回合、球數、剩餘方塊數、下一個特效「+」、各球種持有數量、FPS 與每個影格的耗時,以及拖曳中的瞄準角度。平衡數值在 `src/config.ts`。

## 開發

需要 Node.js 20.19+ 或 22.12+。

```sh
npm install
npm run dev      # 本機開發
npm run build    # 型別檢查 + 建置到 dist/
npm run preview  # 預覽建置結果
```

手機實測:`npm run dev -- --host`,用同一網路的手機開啟顯示的區網網址。

## 部署

push 到 `main` 後由 GitHub Actions 建置並發佈。首次需到 repo 的 Settings → Pages,把 Source 設為 **GitHub Actions**。
