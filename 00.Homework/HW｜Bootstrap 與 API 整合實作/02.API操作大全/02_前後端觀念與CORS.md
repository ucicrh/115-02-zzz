# API 操作大全 02｜前後端觀念與 CORS 跨網域

[⬅ 回目錄與症狀速查表](./00_目錄與症狀速查表.md)

### 先搞懂：前端、後端與網域的關係

- **前端**：在使用者的**瀏覽器**裡執行（HTML／CSS／JavaScript），負責畫面和互動。
- **後端**：在**伺服器**上執行，負責資料、商業邏輯，以及保管金鑰這類不能給使用者看到的東西，再透過 **API**（通常回傳 JSON）把資料提供給前端。
- **前後端分離**：前端只管畫面，後端只管資料，兩邊**只透過 API 溝通**（也就是「關注點分離」，和單一職責的精神相同）。分離的是**職責**，跟兩邊放在哪裡無關，所以前後端可以放在**同一個網域**，也可以放在**不同網域**。

**「伺服器」有兩種，別搞混：**

| 角色                   | 做什麼                                                                    | 例子                                |
| :--------------------- | :------------------------------------------------------------------------ | :---------------------------------- |
| **網頁伺服器（靜態）** | 只把檔案（HTML、CSS、JS、JSON、圖片）原封不動傳給瀏覽器，**不會執行程式** | Live Server、GitHub Pages           |
| **後端伺服器**         | **會執行程式**，處理資料、保管金鑰後才回傳結果                            | Vercel Function、之後會學的 Express |
| **瀏覽器**             | 收到檔案後，執行裡面的前端 JavaScript                                     | Chrome、Edge                        |

這就是為什麼 `./data/products.json` 放在 Live Server 或 GitHub Pages 讀得到（它只是一個檔案），但做法 B 的 `api/movies.js` 放在那裡就沒有用：它是要「被執行」的後端程式，只有 Vercel 這類後端伺服器才會執行它。

### Client／Server 架構：一次請求的來回

**Client（用戶端）和 Server（伺服器）是「角色」，不是某一種機器**：發出請求的一方是 Client，接收請求、回應資料的一方是 Server。上面兩種伺服器都算 Server；平常說「伺服器端」，多半指後端伺服器。

前端用 Axios 抓資料時，每一次都是下面這個來回：

```mermaid
sequenceDiagram
  participant C as Client（用戶端）<br/>瀏覽器＋你的 JS（Axios）
  participant S as Server（伺服器）<br/>網頁伺服器或 API 伺服器
  C->>S: ① Request 請求<br/>方法：GET（讀取）／POST（新增）<br/>網址：https://api.tvmaze.com/search/shows?q=batman<br/>標頭 Headers：Origin（跨來源時瀏覽器自動帶上）、Authorization（有金鑰時）<br/>內容 Body：POST 才有，例如 JSON 資料
  Note over S: ② 處理請求<br/>靜態網頁伺服器：找到檔案<br/>後端伺服器：執行程式、查資料
  S-->>C: ③ Response 回應<br/>狀態碼：200 成功／201 新增成功／404 找不到／500 伺服器錯誤<br/>標頭 Headers：Content-Type、Access-Control-Allow-Origin<br/>內容 Body：JSON 資料
  Note over C: ④ 瀏覽器先檢查 CORS<br/>通過：交給 JS，進 then 或 try（res.data、res.status）<br/>失敗或狀態碼錯誤：進 catch（err.message、err.response?.status）
```

**Request 和 Response 裡的東西，在 Axios 怎麼對應？**

|              | 組成                  | 意思                                     | 在 Axios 怎麼寫／怎麼看                                     |
| :----------- | :-------------------- | :--------------------------------------- | :---------------------------------------------------------- |
| **Request**  | 方法（Method）        | 要做什麼：GET 讀取、POST 新增            | `axios.get(...)`、`axios.post(...)`                         |
|              | 網址（URL）＋查詢參數 | 要找誰、帶什麼條件（`?q=batman`）        | 第一個參數；參數也可寫成 `{ params: { q: 'batman' } }`      |
|              | 標頭（Headers）       | 附加資訊，例如金鑰 `Authorization`       | `{ headers: { ... } }`；`Origin` 在跨來源時由瀏覽器自動帶上 |
|              | 內容（Body）          | 要送出的資料（POST 才有）                | `axios.post(網址, 資料)` 的第二個參數                       |
| **Response** | 狀態碼（Status）      | 結果：200 成功、404 找不到、500 伺服器錯 | 成功看 `res.status`；失敗看 `err.response?.status`          |
|              | 標頭（Headers）       | 附加資訊，例如 CORS 名單、資料格式       | `res.headers`                                               |
|              | 內容（Body）          | 真正的資料，通常是 JSON                  | `res.data`（Axios 已自動轉成陣列／物件）                    |

> 💡 F12 的 **Network** 面板點開任一個請求，就能看到這些東西：Headers 分頁看方法、網址、狀態碼和標頭，Response（或 Preview）分頁看回傳的資料。Postman 下方的 Response 區也是同樣的內容。

**角色會隨情況改變**：以 [03](./03_API金鑰與Vercel做法.md) 的做法 B 為例，Vercel Function 對瀏覽器來說是 Server，但它去問 TMDB 的時候，自己就變成了 Client：

```text
瀏覽器（Client）──▶ Vercel Function（Server）
                    Vercel Function（Client）──▶ TMDB（Server）
```

### 瀏覽器怎麼判斷「是不是同一個網站」？看來源（Origin）的三要素

瀏覽器不是看「網站名字像不像」，而是看網址的**來源（Origin）**，由三個要素組成：

| 要素                   | 說明                              | 例子                                             |
| :--------------------- | :-------------------------------- | :----------------------------------------------- |
| ① **協定**（scheme）   | 網址開頭                          | `http`、`https`                                  |
| ② **主機名稱**（host） | 網域或 IP，**子網域不同也算不同** | `127.0.0.1`、`www.tvmaze.com`、`api.tvmaze.com`  |
| ③ **連接埠**（port）   | 冒號後面的數字，沒寫就用預設值    | `5500`、`3000`；`http` 預設 80、`https` 預設 443 |

拆一個網址來看：`https://api.tvmaze.com/search/shows?q=batman`

- 協定 `https`＋主機 `api.tvmaze.com`＋連接埠 `443`（沒寫，用 https 預設）＝ 這個網址的來源。
- 後面的路徑 `/search/shows` 和參數 `?q=batman` **不算在來源裡**。

**三個要素完全一樣，才是「同源」（Same-Origin），瀏覽器直接放行；只要有一個不同，就是「跨來源」，要看對方有沒有開放 CORS。**

以 Live Server 開啟的網頁 `http://127.0.0.1:5500/index.html` 為例：

| 網頁裡用 Axios 請求的網址                   | 同源嗎？ | 原因                                                            |
| :------------------------------------------ | :------: | :-------------------------------------------------------------- |
| `http://127.0.0.1:5500/data/products.json`  |    ✅    | 三要素都一樣，只有路徑不同                                      |
| `https://127.0.0.1:5500/data/products.json` |    ❌    | **協定**不同（http ≠ https）                                    |
| `http://localhost:5500/data/products.json`  |    ❌    | **主機名稱**不同（`localhost` 和 `127.0.0.1` 字面不同就算不同） |
| `http://127.0.0.1:3000/api/products`        |    ❌    | **連接埠**不同（5500 ≠ 3000）                                   |
| `https://api.tvmaze.com/search/shows?q=a`   |    ❌    | 三個要素都不同                                                  |

> 💡 之後學 Vue＋Express 時，前端在 `localhost:5173`、後端在 `localhost:3000`，就是「連接埠不同」的跨來源，所以後端要開放 CORS 才能串接。

### 跨來源時，誰決定放不放行？

**由後端（提供 API 的那一方）決定。** 後端在回應裡加上 `Access-Control-Allow-Origin` 這個標頭，寫出允許哪些來源讀取；瀏覽器收到回應後，看到你的網頁來源在名單上，才把資料交給你的 JavaScript。

這也說明了一件重要的事：**CORS 只能由後端開放，前端程式怎麼改都解決不了。** 所以對方 API 沒開放時，你只有三條路：換一個有開放的 API、把資料存成自己的 JSON（變成同源），或自己寫後端去轉發（[03](./03_API金鑰與Vercel做法.md) 做法 B）。

### 前後端放在哪裡？兩種部署情況

|              | 同一個網域（同源）                                         | 不同網域（跨來源）                                                                          |
| :----------- | :--------------------------------------------------------- | :------------------------------------------------------------------------------------------ |
| 例子         | 03 做法 B：網頁和 `/api/movies` 都在 `你的專案.vercel.app` | 前端放 GitHub Pages、後端放 Vercel；或 Vue（`localhost:5173`）＋Express（`localhost:3000`） |
| 前端怎麼呼叫 | 相對路徑，例如 `axios.get('/api/movies')`                  | 完整網址，例如 `axios.get('https://後端網址/api/movies')`                                   |
| CORS         | 不用處理                                                   | **後端要開放 CORS**，把前端的來源列進名單                                                   |

### CORS 是什麼？怎麼測？

- **是什麼？** CORS（跨來源資源共用）是瀏覽器的安全門禁，就像**大樓管理員**：
  - 當你**直接把 API 網址貼在瀏覽器網址列打開**，就像你本人直接走進 B 大樓，看得到整頁 JSON 資料；
  - 但當你**在自己的網頁（A 網站，例如 `http://127.0.0.1:5500`）裡用 `axios.get()` 去抓 B 網站的資料**，就變成「跨網站用 JavaScript 抓資料」——如果 B 網站沒把你的網站列進訪客名單，瀏覽器就會把已經收到的資料攔下來、不交給你的程式，並在 `F12` Console 噴出 `blocked by CORS policy` 紅字（詳見下方對照表）。
- **怎麼測？** 決定題目前，在**自己用 Live Server 開啟、已引入 Axios 的專案頁面**按 `F12` ➔ Console，貼上這 3 行：

  ```javascript
  axios
  	.get('https://想測試的API網址')
  	.then((res) => console.log('可用！資料如下：', res.data))
  	.catch((err) => console.error('被擋或失敗：', err))
  ```

  ⚠️ **一定要在「自己用 Live Server 開啟、已引入 Axios 的專案分頁（如 `http://127.0.0.1:5500`）」裡測**，以下兩種測法都會誤判或失敗：
  - ❌ **不要在空白分頁或隨便開的網站測**：那些頁面沒有載入 Axios，貼上去會直接報 `axios is not defined`。
  - ❌ **不要在「剛直接打開那個 API 網址的分頁」測**：例如你先在瀏覽器打開 `https://api.example.com/data` 看 JSON，然後順手在**同一個分頁**按 `F12` 測 `axios.get('https://api.example.com/data')`——因為當下分頁跟呼叫對象**都是 `api.example.com`（同一個網站，沒有跨網域）**，根本不會觸發 CORS 檢查，會害你誤以為「可以用」，結果一搬回自己的專案網頁卻立刻被 CORS 擋住！

- 🧪 **課堂示範：三種結果直接貼上比較**（在已引入 Axios 的專案頁 Console 依序貼上）：

  ```javascript
  // ✅ 成功：印出「可用！資料如下：」和 10 筆影集資料
  axios
  	.get('https://api.tvmaze.com/search/shows?q=batman')
  	.then((res) => console.log('可用！資料如下：', res.data))
  	.catch((err) => console.error('被擋或失敗：', err))
  ```

  ```javascript
  // ❌ 失敗一：被 CORS 擋住（一般網站不是 API，沒有開放跨網域）
  axios
  	.get('https://www.google.com/')
  	.then((res) => console.log('可用！資料如下：', res.data))
  	.catch((err) => console.error('被擋或失敗：', err))
  ```

  ```javascript
  // ❌ 失敗二：API 可以用，但這筆資料不存在（404）
  axios
  	.get('https://api.tvmaze.com/shows/999999999')
  	.then((res) => console.log('可用！資料如下：', res.data))
  	.catch((err) => console.error('被擋或失敗：', err))
  ```

  **怎麼分辨兩種失敗？**

  | 看 Console 的哪裡                | 被 CORS 擋住                                      | 404 找不到                            |
  | :------------------------------- | :------------------------------------------------ | :------------------------------------ |
  | 紅字內容                         | 有 `blocked by CORS policy`                       | 沒有 CORS 字樣                        |
  | Axios 錯誤訊息（`err.message`）  | `Network Error`                                   | `Request failed with status code 404` |
  | 狀態碼（`err.response?.status`） | 沒有（`undefined`），因為瀏覽器根本沒把回應交給你 | `404`                                 |
  | 該怎麼辦                         | 這個網址不能在前端直接用：換 API 或存成 JSON      | API 可以用，檢查網址或參數有沒有打錯  |

  其他實測可以成功的網址：
  - `https://fakestoreapi.com/products?limit=3`（商品）
  - `https://api.open-meteo.com/v1/forecast?latitude=25.03&longitude=121.56&current=temperature_2m`（台北目前氣溫）。

- 💡 **為什麼網址列或 Postman 看得到，網頁卻被擋？** 因為 **CORS 只有瀏覽器在「跨網站執行 JavaScript 請求」時才會攔截**，不是對方伺服器不給資料。存成自己的 `./data/xxx.json` 後就變成同一個網站，瀏覽器一定放行：

  | 請求方式                                      | 發生什麼事？                                                                 | 拿得到資料嗎？           |
  | :-------------------------------------------- | :--------------------------------------------------------------------------- | :----------------------- |
  | 在自己網頁用 `axios.get('https://B網站/api')` | **A 網站的 JS** 想抓 **B 網站**資料 ➔ B 網站沒開門禁，**瀏覽器把資料攔下來** | ❌ 被瀏覽器擋住（CORS）  |
  | 直接把網址貼在「瀏覽器網址列」打開            | 是你本人直接拜訪 B 網站，不是別家網頁的 JS 在抓取 ➔ 不觸發 CORS              | ✅ 畫面直接顯示整頁 JSON |
  | 用 Postman 或後端／Vercel Function 呼叫       | **只有瀏覽器會檢查 CORS**，Postman 與伺服器不受瀏覽器門禁限制                | ✅ 直接拿到完整 JSON     |

- **被擋怎麼辦？** 先記住一件事：**被 CORS 擋住，不代表拿不到資料**，只是「不能讓你網頁裡的 JavaScript 直接去對方網站抓」。上面的表格已經說明，同一個網址貼到網址列或用 Postman 還是看得到資料，所以有兩個解法：

  **解法 1：換一個支援 CORS 的 API**（適合一定要即時資料的功能）

  到 Public APIs 清單挑 `CORS: Yes` 的項目，或改用同主題、有開放 CORS 的 API，挑好後一樣用上面的 3 行先測。

  **解法 2：把資料存成自己專案裡的 JSON 檔**（適合不常變動的資料，例如景點、商品、圖鑑）
  1. **先確認看得到資料**：把 API 網址貼到瀏覽器網址列（或用 Postman 送出）。畫面要出現 JSON，也就是開頭是 `[` 或 `{` 的資料。如果出現的是一般網頁畫面，代表這不是 API 網址，這招就不能用。
  2. **複製資料**：網址列打開的話，在畫面上全選（`Ctrl + A`）再複製（`Ctrl + C`）；用 Postman 的話，從下方 **Response** 區複製。
  3. **存成檔案**：在專案的 `data/` 資料夾新增檔案，例如 `stations.json`，貼上後存檔（編碼用 UTF-8）。
  4. **改程式**：把原本抓對方網址的那一行，改成讀自己的檔案：

     ```javascript
     // ❌ 改之前：直接抓對方的網址，被 CORS 擋住
     const res = await axios.get('https://對方的API網址')

     // ✅ 改之後：讀自己專案裡存下來的檔案
     const res = await axios.get('./data/stations.json')
     ```

  5. **確認讀得到**：用 Live Server 開啟，看 Console 沒有紅字、資料有出現在畫面上。
  6. **標示資料來源**：在頁尾或 README 寫上資料出處（原本 API 的名稱與網址）。

  **為什麼這樣就不會被擋？** 資料檔和網頁現在放在同一個網站：本機是 Live Server 的 `http://127.0.0.1:5500`，上線後是你的 GitHub Pages。同一個網站互相讀取，瀏覽器不會做 CORS 檢查。

  **這個做法的限制：**
  - **資料不會自動更新**：存下來的是當下的「快照」，想要新資料就重做一次步驟 1～3。所以即時天氣、即時比分這類一直在變的資料不適用，請用解法 1。
  - **資料太大先瘦身**：上萬筆或欄位很多的資料，只留作品用得到的部分，做法見 [04 資料轉換與整理](./04_資料轉換與整理.md)。
  - **不是 JSON 的資料**：如果對方給的是 CSV 或 XML，先轉成 JSON，做法也在 [04 資料轉換與整理](./04_資料轉換與整理.md)。

### 找到 API 之後，怎麼判斷能不能用？

```mermaid
flowchart TD
  A["找到想用的 API"] --> B{"需要申請金鑰？"}
  B -- 需要 --> K["看 03 API 金鑰與 Vercel 做法"]
  B -- 不需要 --> C["在 Live Server 開啟的專案頁<br/>F12 Console 貼上 3 行測試"]
  C --> D{"Console 印出資料了嗎？"}
  D -- 有 --> E["可以直接用 Axios 串接"]
  D -- 出現 CORS 紅字 --> F{"資料會一直變動嗎？<br/>（即時天氣、比分）"}
  F -- 不會 --> G["下載存成 ./data/xxx.json<br/>改讀自己的 JSON"]
  F -- 會 --> H["換一個支援 CORS 的 API"]
```
