# 我的遊戲櫃

> 搜尋遊戲、加入自己的遊戲櫃，並記錄每款遊戲玩到哪裡。

- **線上網址**：（部署到 Vercel 後填入）

### 畫面預覽

![桌機畫面](./images/preview-desktop.png)

![手機畫面](./images/preview-mobile.png)

## 一、專案簡介與動機（WHAT & WHY）

- **目標使用者**：想玩的遊戲很多，常常玩到一半就忘記進度的人。
- **解決的問題**：想玩的清單和遊玩進度散落在不同平台。這個作品把找遊戲、收藏清單和進度放在同一頁，打開就看得到每款遊戲的狀態。

## 二、核心功能（MVP）

- [x] 搜尋遊戲：依名稱查詢，可選擇平台，也可以載入更多結果
- [x] 加入遊戲櫃：已加入的遊戲會標示「已在遊戲櫃」，不會重複加入
- [x] 更新進度：修改遊玩狀態（想玩、遊玩中、玩完）與完成度
- [x] 評分、心得與刪除
- [x] 依遊玩狀態篩選
- [x] 遊戲櫃畫面：盒子寬度代表平均遊玩時數，黃色線長度代表完成度

## 三、資料來源與 API 說明

- **資料來源**：
  - 公開 API：[RAWG Video Games Database API](https://rawg.io/apidocs)（需要金鑰）
  - 自建本地 JSON：`./data/games.json`，第一次開啟時的 3 款範例遊戲
- **使用到的資料欄位**：編號（`id`）、名稱（`name`）、類型（`genres`）、平台（`platforms`）、圖片（`background_image`）、上市日期（`released`）、平均遊玩時數（`playtime`）、媒體評分（`metacritic`）
- **資料串接方式**：前端使用 Axios（`async / await` ＋ `try / catch`）呼叫自己寫的後端 `/api/games`，後端再帶著金鑰向 RAWG 拿資料，並處理載入中、查無資料、連線失敗三種狀態
- **金鑰保護**：金鑰只放在 Vercel 的環境變數 `RAWG_KEY`，前端程式與這個 repo 都沒有金鑰
- **存檔方式**：遊戲清單存在瀏覽器的 `localStorage`，重新整理後資料還在；換瀏覽器或裝置則看不到

## 四、使用技術與工具

- **前端技術**：HTML5、CSS3、JavaScript（ES6+）、Bootstrap 5（Tabs、Card、Modal、Toast、Progress、Spinner、Alert）、Axios
- **後端技術**：Vercel Function（`api/games.js`）
- **開發與除錯工具**：VS Code（Live Server）、Chrome DevTools（F12）
- **版本控制與部署**：Git、GitHub、Vercel

## 五、專案目錄結構

```text
my-game-shelf/
├── index.html          # 主頁面
├── css/
│   └── style.css       # 自訂樣式與配色
├── js/
│   ├── api.js          # 前端拿資料與存資料：Axios、localStorage（第 1 個載入）
│   ├── ui.js           # 畫面：遊戲櫃、卡片、狀態提示（第 2 個載入）
│   └── main.js         # 入口：開頁流程與按鈕事件（最後載入）
├── api/
│   └── games.js        # 後端：在 Vercel 執行，帶著金鑰向 RAWG 拿資料
├── data/
│   └── games.json      # 第一次開啟時的範例資料
├── images/             # README 預覽截圖
├── .env.example        # 需要設定的環境變數名稱（不含金鑰）
├── .gitignore          # 不上傳的檔案
├── package.json        # 讓後端可以使用 export default
└── README.md
```

## 六、本機啟動方式

1. 下載或 Clone 本專案：`git clone <專案網址>`
2. 使用 VS Code 開啟專案資料夾
3. 右鍵點選 `index.html`，選擇 **Open with Live Server**

Live Server 不能執行後端，所以本機可以操作遊戲櫃，但搜尋功能要在 Vercel 的網址使用。

## 七、回答以下問題

（待填，每題 200 字以內）

- **什麼是 CORS（跨來源資源共用）？遇到時該如何處理？**
- **什麼是同步與非同步？在 Axios 串接資料時有什麼差別？**
- **為什麼 API Key／Bearer Token 不能寫在前端程式碼或上傳到 GitHub？**
- **什麼是職責分離？為什麼要把 JS 拆成多個檔案？**
- **資料、資料處理與資訊之間有什麼關係？請以你的作品為例說明。**
- **在這次與 AI 協作的過程中，你把哪些事交給 AI？哪些決定與檢查是由你自己完成的？**
