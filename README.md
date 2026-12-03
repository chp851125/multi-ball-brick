# multi-ball-brick

仿 BBTAN 玩法的網頁小遊戲。Vite + TypeScript + Canvas 2D,部署在 GitHub Pages。

目前進度:彈弓式瞄準、連續發射與碰撞(固定測試方塊)。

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
