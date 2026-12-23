# 開啟、申請金鑰、部署與分步 commit

## 1. 先看畫面（不需要金鑰）

1. 解壓縮 zip，用 VS Code 開啟裡面的 `my-game-shelf` 資料夾。
2. 右鍵點 `index.html`，選 **Open with Live Server**。

這時可以操作 3 款範例遊戲，但不能搜尋，因為 Live Server 不會執行後端。

## 2. 申請 RAWG 金鑰

1. 到 https://rawg.io/apidocs 按 **Get API Key**，註冊並取得金鑰。
2. 金鑰只留在自己這裡。不要貼進程式碼、不要傳給 AI，也不要截圖給別人。

## 3. 分 8 步放進自己的 repo

`steps` 裡有 8 個資料夾，每一個都是做到那一步為止的完整專案。每一步都這樣做：

1. 把該步資料夾裡的所有檔案（包括 `.gitignore`、`.env.example`）複製到自己的 repo，選擇覆蓋。
2. 照下表測試。
3. 在 VS Code 的原始檔控制面板看這一步改了哪幾行，看懂了再 commit、push。

| 步驟 | 完成的事 | 怎麼測 | commit 訊息範例 |
| --- | --- | --- | --- |
| step1 | 版面骨架、`.gitignore` | 兩個分頁可以切換 | `建立頁面骨架與 Bootstrap 版面` |
| step2 | 讀取範例資料，顯示遊戲櫃 | 看到 3 款遊戲，重新整理還在 | `讀取遊戲清單並顯示遊戲櫃` |
| step3 | 後端 `api/games.js` 與搜尋 | 做完第 4 節，在 Vercel 網址搜尋 Zelda；再搜亂打的字；再斷網搜尋 | `新增後端並串接 RAWG 搜尋` |
| step4 | 加入遊戲櫃 | 加入一款，按 F5 後還在 | `新增加入遊戲櫃功能` |
| step5 | 更新狀態、完成度、評分、心得 | 完成度改成 100，狀態會變「玩完」 | `新增遊玩進度、評分與心得` |
| step6 | 刪除 | 刪除一款，按 F5 後沒有回來 | `新增刪除功能` |
| step7 | 依狀態篩選 | 按「遊玩中」只剩正在玩的遊戲 | `新增狀態篩選` |
| step8 | 平台篩選、載入更多、README | 搜尋後按「載入更多」，數量增加 | `新增平台篩選與載入更多` |

`step8` 和 `my-game-shelf` 的內容相同。

## 4. 部署到 Vercel（做到 step3 時設定一次）

1. 到 https://vercel.com 用 GitHub 帳號登入，匯入這個 repo。授權時選 **Only select repositories**，只勾這個 repo。
2. 在 **Environment Variables** 新增一個變數，名稱是 `RAWG_KEY`，值貼上你的金鑰。
3. 部署。如果是部署之後才加變數，要重新部署一次才會生效。
4. 之後每次 push 到 `main`，網站都會自動更新。

確認金鑰沒有外洩：打開網站按 F12，到 Network 點 `games?search=...`，網址和回傳內容裡都不應該出現金鑰。

## 常見狀況

| 畫面訊息 | 原因 |
| --- | --- |
| 找不到後端程式 | 你在用 Live Server，請改用 Vercel 網址 |
| 後端還沒設定 RAWG_KEY | 變數名稱打錯，或加了之後沒有重新部署 |
| 遊戲資料來源暫時無法使用 | 金鑰貼錯，或 RAWG 當下有問題；到 Vercel 的 Logs 看狀態碼 |
