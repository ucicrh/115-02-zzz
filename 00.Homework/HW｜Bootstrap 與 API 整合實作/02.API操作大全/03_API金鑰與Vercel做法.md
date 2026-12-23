# API 操作大全 03｜遇到需要 API Key 的 API 怎麼辦？（以 TMDB 為例）

[⬅ 回目錄與症狀速查表](./00_目錄與症狀速查表.md)

> 純前端專案**優先**使用免金鑰 API 或自建 JSON。這一節寫給「真的很想用某個需要金鑰的 API」的同學：先弄懂原因，再從下面兩種做法選一種：**做法 A 維持純前端；做法 B 要用 Vercel，就必須自己寫一支後端程式。**

### 為什麼純前端藏不住金鑰？

前端的 HTML／CSS／JS 會被完整下載到使用者的瀏覽器，按 `F12` 就看得到。把金鑰寫在 JS 裡，就像把家裡鑰匙貼在大門上——不管有沒有推上 GitHub，網站一上線，任何人都拿得到。

- **哪裡看得到？** 前端 JavaScript 按 `F12`（Sources，或 Network 的 Request Headers）就人人看得到。**就算不推上 GitHub，網站一上線，金鑰也會跟著網頁被下載到別人的瀏覽器。**
- **不能放什麼？** 不論是 `API_KEY`、`BEARER_TOKEN`，甚至是被註解掉的金鑰，都**不可以寫進前端程式碼，也不可以 `git push` 上 GitHub**。
- **不小心推上去了？** 立刻到該服務後台重新產生新金鑰，讓舊的失效。只刪掉檔案不夠，GitHub 的歷史紀錄還看得到。

### 哪些東西都不能上傳到 GitHub？

不只 API Key，下面這些都算**機密**，一旦推上公開的 repo，任何人都看得到：

| 類型           | 例子                                                          | 為什麼危險                                 |
| :------------- | :------------------------------------------------------------ | :----------------------------------------- |
| 環境變數檔     | `.env`、`.env.local`                                          | 裡面通常集中放所有金鑰和密碼               |
| API Key、Token | `API_KEY`、`BEARER_TOKEN`、GitHub 個人存取權杖                | 別人可以用你的名義呼叫服務、用光你的額度   |
| 資料庫連線字串 | `mongodb+srv://帳號:密碼@...`                                 | 字串裡直接含有密碼，拿到就能進你的資料庫   |
| JWT Secret     | 之後學後端登入時用來簽發登入憑證的密鑰                        | 拿到的人可以偽造任何人的登入狀態           |
| 帳號密碼       | 寫死在程式裡的管理員密碼、帳密清單檔                          | 直接被登入                                 |
| 私鑰與憑證檔   | SSH 金鑰 `id_rsa`、`.pem`、`.key`                             | 可以冒充你連線到伺服器                     |
| 服務帳號檔     | Google／Firebase 的 `credentials.json`、`serviceAccount.json` | 等於整個雲端專案的管理權限                 |
| Webhook 網址   | Discord、Slack 的 Webhook 網址                                | 網址本身就是密碼，拿到就能用你的名義發訊息 |
| 個人資料       | 學員名單、電話、身分證字號                                    | 洩漏他人隱私                               |

**怎麼防：三個習慣**

1. **把機密檔列進 `.gitignore`**，Git 就不會追蹤它們。在專案根目錄建立 `.gitignore`：

   ```gitignore
   # 機密檔案：絕對不上傳
   .env
   .env.*
   !.env.example
   *.pem
   *.key
   credentials.json
   serviceAccount*.json

   # 不需要上傳的檔案
   node_modules/
   ```

   `!.env.example` 的意思是「`.env.example` 例外，要上傳」。

2. **只上傳 `.env.example`**：裡面只寫變數名稱、值留空，讓別人知道要設定哪些變數，但看不到真正的值：

   ```text
   TMDB_TOKEN=
   ```

3. **每次 commit 前先看一次**：用 `git status` 看有哪些檔案要上傳，用 `git diff` 看改了什麼內容，確認沒有混進機密。

> ⚠️ **`.gitignore` 只對「還沒被 Git 追蹤」的檔案有效。** 如果 `.env` 已經 commit 過，之後才加進 `.gitignore`，Git 還是會繼續追蹤它。這時要先執行 `git rm --cached .env`（只從 Git 移除、不刪電腦上的檔案），再 commit。而且舊的 commit 裡仍然留著金鑰，一樣要到服務後台換新的。

### 先判斷：該用哪一種做法？

```mermaid
flowchart TD
  A{"想用的 API<br/>需要金鑰嗎？"} -- 不需要 --> B["直接用 Axios 串接<br/>（先做 02 的 CORS 測試）"]
  A -- 需要 --> C{"有免金鑰的替代 API 嗎？<br/>（例如影集改用 TVmaze）"}
  C -- 有 --> B
  C -- 沒有 --> D{"資料一定要即時更新嗎？"}
  D -- 不用 --> E["做法 A：抓下來存成 JSON<br/>照常部署到 GitHub Pages"]
  D -- 一定要 --> F["做法 B：Vercel Function 代管金鑰<br/>要自己寫後端程式・改交 Vercel 網址"]
```

### 先申請金鑰（以 TMDB 為例）

1. 到 TMDB（https://www.themoviedb.org/）註冊免費帳號。
2. 在帳號設定的 API 頁面申請，會拿到兩種憑證：**API Key（v3）** 和 **API Read Access Token（v4）**，權限相同，選一種用即可。
3. 金鑰只留在自己電腦：**不要貼進專案程式碼，也不要貼到群組或截圖給別人**。
4. TMDB 規定使用它的資料要標註來源：在網站的「關於」或「資料來源（Credits）」區塊（一頁式網站可放在頁尾的資料來源區）放上 TMDB 官方 logo，並寫上 `This product uses the TMDB API but is not endorsed or certified by TMDB.`

### 做法 A：先把資料抓下來存成 JSON（推薦，維持純前端）

適合**不常變動**的資料，例如熱門電影清單、電影圖鑑。

1. 在瀏覽器網址列貼上（把 `你的金鑰` 換成自己的 v3 API Key）：
   `https://api.themoviedb.org/3/movie/popular?language=zh-TW&api_key=你的金鑰`
2. 畫面出現 JSON 後，全選複製，存成專案的 `./data/movies.json`（也可以用 Postman 送出請求後存檔）。
3. 網站改用 `axios.get('./data/movies.json')` 讀取——**專案裡完全沒有金鑰**，照常部署到 GitHub Pages。
4. 小提醒：TMDB 回傳的海報欄位 `poster_path` 只有後半段路徑，要接上圖片網址才會顯示，例如 `https://image.tmdb.org/t/p/w500` ＋ `poster_path`。

缺點：資料不會自動更新，想要新資料就重做一次步驟 1～2。

### 做法 B：用 Vercel Function 代管金鑰（進階挑戰：要自己寫後端程式）

適合一定要**即時**資料的功能，例如即時搜尋電影。

> ⚠️ **先知道：做法 B 要自己寫一支後端程式。** 除了前端，還要新增 `api/movies.js`（約 10 行）。它在 **Vercel 的伺服器上執行，不在瀏覽器裡**，所以寫法和前端不同，會用到 `export default`、`process.env`。這已經超出純前端的範圍，卡住時先退回做法 A 完成作業就好。

**一句話看懂做法 B：自己寫後端，也自己寫前端，再用前端去串自己寫好的後端。**

1. **自己寫後端**：`api/movies.js`，負責帶著金鑰去問 TMDB。
2. **自己寫前端**：`js/api.js`，用 `axios.get('/api/movies')` 呼叫自己寫的後端。
3. **兩個都放在同一個 GitHub repo**，由 Vercel 一起部署。

這就是「前後端分離」最小規模的版本：**前端只跟自己的後端要資料，後端才去跟 TMDB 要。** 不用 Vercel 的同學（做法 A、自建 JSON、免金鑰 API）則只需要寫前端。

原理就像銀行櫃台：客人（瀏覽器）只跟櫃台（Vercel Function）說要什麼，金庫鑰匙（金鑰）一直留在櫃台後面。

```mermaid
sequenceDiagram
  autonumber
  actor User as 使用者瀏覽器
  participant Static as Vercel 靜態前端<br/>（你的專案.vercel.app）
  participant Func as Vercel 後端 Function<br/>（/api/movies）
  participant Env as Vercel 環境變數
  participant TMDB as TMDB 外部 API

  User->>Static: 打開 https://你的專案.vercel.app
  Static-->>User: 回傳 index.html、CSS、JS（裡面完全沒有金鑰）
  Note over User: 瀏覽器執行 js/api.js，呼叫 axios.get('/api/movies')
  User->>Func: GET /api/movies（同網域，無 CORS、請求裡沒有金鑰）
  Func->>Env: 讀取 process.env.TMDB_TOKEN
  Env-->>Func: 回傳真實 Bearer Token
  Func->>TMDB: 帶著金鑰請求 TMDB<br/>（Header: Authorization: Bearer 真實金鑰）
  Note over Func,TMDB: 伺服器對伺服器請求，沒有瀏覽器 CORS 限制
  TMDB-->>Func: 回傳原始電影 JSON 資料
  Func-->>User: 只把電影資料轉回給瀏覽器（不送金鑰）
  Note over User: F12 只看得到 /api/movies，完全看不到金鑰
```

**先搞懂三個角色：GitHub repo、Vercel、GitHub Pages**

做法 B 的程式碼一樣放在 GitHub，但**網站改由 Vercel 負責**。這三個名字各自做不同的事：

| 角色             | 負責什麼                                                               | 做法 B 有用到嗎？ |
| :--------------- | :--------------------------------------------------------------------- | :---------------- |
| **GitHub repo**  | 存放程式碼的倉庫（前端檔案＋`api/movies.js`，**沒有金鑰**）            | ✅ 用到           |
| **Vercel**       | 從 repo 抓程式碼部署成網站、執行 `api/` 裡的程式、保管金鑰（環境變數） | ✅ 用到           |
| **GitHub Pages** | GitHub 自己的網站空間，只能放靜態檔案，**不會執行程式**                | ❌ 沒用到         |

```mermaid
flowchart LR
  subgraph DEV["1. 你的電腦（本機開發）"]
    CODE["專案程式碼<br/>index.html / js/<br/>api/movies.js"]
    ENV[".env（本機測試用金鑰）<br/>列進 .gitignore，不上傳"]
  end

  subgraph GH["2. GitHub（只存程式碼）"]
    REPO["GitHub repo<br/>存放程式碼（沒有金鑰）"]
  end

  subgraph VC["3. Vercel（同一個網域：你的專案.vercel.app）"]
    STATIC["靜態前端<br/>/index.html, /js/"]
    FUNC["後端 Function<br/>/api/movies"]
    V_ENV["Vercel 環境變數<br/>TMDB_TOKEN=真實金鑰"]
  end

  USER["4. 使用者的瀏覽器"]
  TMDB["5. TMDB 外部 API"]

  CODE -- "git push 到 main 分支" --> REPO
  REPO -- "偵測到新 commit<br/>自動部署" --> STATIC
  REPO -- "自動部署為 API 端點" --> FUNC
  ENV -. "手動貼到 Vercel 設定頁<br/>（不經過 GitHub）" .-> V_ENV
  V_ENV -. "透過 process.env 讀取" .-> FUNC

  USER <-- "同網域請求（無 CORS）" --> STATIC
  USER <-- "呼叫 /api/movies（同網域、無 CORS）" --> FUNC
  FUNC <-- "帶金鑰取資料（伺服器對伺服器、無 CORS）" --> TMDB
```

- **使用者瀏覽的網頁與後端 API 在同一個 Vercel 網域上**：網址是 `vercel.app`，不是 `github.io`。上面循序圖裡的「使用者瀏覽器」，就是打開這個 Vercel 網址的瀏覽器。
- **為什麼兩段都沒有 CORS 跨域問題？** ① 瀏覽器打開網頁並呼叫 `/api/movies` 都在同一個 `vercel.app` 網域下（同源），不算跨域；② Vercel 後端再去呼叫 TMDB 是「伺服器對伺服器」，不受瀏覽器的 CORS 規則限制。
- **生活比喻**：GitHub 是放食材的倉庫，Vercel 是拿倉庫食材做菜的餐廳，金庫鑰匙也由餐廳保管；GitHub Pages 則是只能擺現成商品、不能開火的攤位。

**操作步驟：**

1. 在專案根目錄建立 `api/movies.js`：

   ```javascript
   export default {
   	async fetch(request) {
   		const res = await fetch('https://api.themoviedb.org/3/movie/popular?language=zh-TW', {
   			headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}` },
   		})
   		const data = await res.json()
   		return Response.json(data, { status: res.status })
   	},
   }
   ```

   > 💡 若部署或本機測試時遇到 `Unexpected token 'export'`，在專案根目錄新增 `package.json` 寫入 `{"type": "module"}`（或把檔案改名為 `api/movies.mjs`）即可。

2. 前端不直接呼叫 TMDB，改呼叫自己的網址：`axios.get('/api/movies')`。

   ⚠️ **兩個 api 別搞混**：

   ```text
   專案根目錄/
   ├── index.html
   ├── js/
   │   ├── api.js        ← 前端：在瀏覽器執行的前端程式，用 <script> 引入
   │   ├── ui.js
   │   └── main.js
   └── api/
       └── movies.js     ← 後端：在 Vercel 執行，要寫 export default，不能用 <script> 引入
   ```

   前端 `js/api.js` 的寫法和其他做法一樣，只是網址改成自己的 `/api/movies`：

   ```javascript
   async function getMovies() {
   	const res = await axios.get('/api/movies') // 呼叫自己的 Vercel Function
   	return res.data.results
   }
   ```

3. 把程式碼推上 GitHub（這時專案裡沒有金鑰，可以放心推）。
4. 到 Vercel（https://vercel.com/）用 GitHub 帳號登入 ➔ 匯入這個 repo ➔ 在專案設定的 **Environment Variables** 新增 `TMDB_TOKEN`，貼上 v4 API Read Access Token ➔ **重新部署一次**才會生效。
   - 第一次匯入時，GitHub 會請你授權 Vercel 讀取 repo，選「**Only select repositories（只選指定的 repo）**」，只勾這次作業的 repo 就好。
5. 繳交時，線上網址改交 Vercel 給你的**正式網址**，也就是短的那個，例如 `https://你的專案名稱.vercel.app`；不要交中間夾著一串亂碼的長網址，那只是某一次部署的版本，之後更新不會跟著變。GitHub repo 網址照交，給老師看程式碼。
6. **之後要更新作品**：照常 `git add`、`git commit`、`git push` 到 GitHub，Vercel 偵測到 repo 有新的 commit 就會**自動重新部署**，不用再手動上傳。
   - ⚠️ **只有推到 `main` 分支，正式網址才會更新。** 推到其他分支（例如 `feature/搜尋功能`）只會產生另一個預覽用的網址；要等分支合併回 `main` 再推上去，正式網址才會變成新版。

⚠️ **使用前先知道：**

- `api/` 裡的程式在 Live Server **跑不起來**：可以部署到 Vercel 後再測，或安裝 Vercel CLI 用 `vercel dev` 在本機測（需要 Node.js）。本機測試用的 `.env` 類檔案一定要列進 `.gitignore`。
- 只轉發**固定**的 API 路徑。不要寫成「前端傳什麼網址就幫忙轉發」，否則別人可以拿你的金鑰去呼叫任何東西。
