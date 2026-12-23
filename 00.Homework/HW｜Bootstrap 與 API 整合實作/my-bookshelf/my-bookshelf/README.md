# 我的書架

> 搜尋書籍、加入自己的書架，並記錄每本書讀到第幾頁。

- **線上網址**：（部署到 GitHub Pages 後填入）

### 畫面預覽

![桌機畫面](./images/preview-desktop.png)

![手機畫面](./images/preview-mobile.png)

## 一、專案簡介與動機（WHAT & WHY）

- **目標使用者**：同時讀好幾本書、常忘記自己讀到哪裡的人。
- **解決的問題**：想讀的書散落在各處，讀到一半的書也容易忘記進度。這個作品把找書、書單和閱讀進度放在同一頁，打開就看得到每本書的狀態。

## 二、核心功能（MVP）

- [x] 搜尋書籍：依書名或作者查詢
- [x] 加入書單：已加入的書會標示「已在書單」，不會重複加入
- [x] 更新進度：修改閱讀狀態（想讀、閱讀中、讀完）與頁數
- [x] 評分、心得與刪除
- [x] 依閱讀狀態篩選書單
- [x] 書架畫面：書背寬度代表頁數，黃色書籤長度代表進度

## 三、資料來源與 API 說明

- **資料來源**：
  - 公開 API：[Open Library Search API](https://openlibrary.org/dev/docs/api/search)（免金鑰），網址為 `https://openlibrary.org/search.json`
  - 封面圖片：`https://covers.openlibrary.org`
  - 自建本地 JSON：`./data/books.json`，第一次開啟時的 3 本範例書
- **使用到的資料欄位**：編號（`key`）、書名（`title`）、作者（`author_name`）、封面編號（`cover_i`）、初版年份（`first_publish_year`）、頁數中位數（`number_of_pages_median`）
- **資料串接方式**：使用 Axios（`async / await` ＋ `try / catch`）取得資料，並處理載入中、查無資料、連線失敗三種狀態
- **存檔方式**：書單存在瀏覽器的 `localStorage`，重新整理後資料還在；換瀏覽器或裝置則看不到

## 四、使用技術與工具

- **前端技術**：HTML5、CSS3、JavaScript（ES6+）、Bootstrap 5（Tabs、Card、Modal、Toast、Progress、Spinner、Alert）、Axios
- **開發與除錯工具**：VS Code（Live Server）、Chrome DevTools（F12）
- **版本控制與部署**：Git、GitHub、GitHub Pages

## 五、專案目錄結構

```text
my-bookshelf/
├── index.html          # 主頁面
├── css/
│   └── style.css       # 自訂樣式與配色
├── js/
│   ├── api.js          # 拿資料與存資料：Axios、localStorage（第 1 個載入）
│   ├── ui.js           # 畫面：書架、卡片、狀態提示（第 2 個載入）
│   └── main.js         # 入口：開頁流程與按鈕事件（最後載入）
├── data/
│   └── books.json      # 第一次開啟時的範例書單
├── images/             # README 預覽截圖
└── README.md
```

## 六、本機啟動方式

1. 下載或 Clone 本專案：`git clone <專案網址>`
2. 使用 VS Code 開啟專案資料夾
3. 右鍵點選 `index.html`，選擇 **Open with Live Server**

## 七、回答以下問題

（待填，每題 200 字以內）

- **什麼是 CORS（跨來源資源共用）？遇到時該如何處理？**
- **什麼是同步與非同步？在 Axios 串接資料時有什麼差別？**
- **為什麼 API Key／Bearer Token 不能寫在前端程式碼或上傳到 GitHub？**
- **什麼是職責分離？為什麼要把 JS 拆成多個檔案？**
- **資料、資料處理與資訊之間有什麼關係？請以你的作品為例說明。**
- **在這次與 AI 協作的過程中，你把哪些事交給 AI？哪些決定與檢查是由你自己完成的？**
