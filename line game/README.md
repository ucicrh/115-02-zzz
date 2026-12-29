# 問仙錄：LINE 修仙文字遊戲（本地 Qwen 說書）

在 LINE 上玩的修仙文字遊戲。數值、戰鬥、存檔都由程式計算；本機 llama.cpp 跑的 Qwen4-35B-A3B 只負責把「已經發生的事」寫成仙俠風劇情。AI 沒開或回應太慢時，遊戲照樣能玩，只是改顯示純文字。

```
LINE App ──HTTPS──▶ ngrok ──▶ index.js（Express :3000）
                                  │
                                  ├─ game/engine.js   規則與數值（裁判）
                                  ├─ store.js         存檔 data/players.json
                                  └─ llm.js ─────────▶ llama-server :8080（說書人）
```

## 一、第一次設定

1. **安裝套件**（已裝過可跳過）
   ```bash
   npm install
   ```
2. **建立 LINE Channel**：到 [LINE Developers](https://developers.line.biz/console/) 建立 Messaging API Channel，記下：
   - Basic settings → **Channel secret**
   - Messaging API → **Channel access token**（按 Issue 產生）
3. **填寫 .env**：把 `.env.example` 複製成 `.env`，填入上面兩個值。
4. **安裝 ngrok**（只需一次）
   ```bash
   winget install ngrok.ngrok
   ngrok config add-authtoken <到 ngrok 官網註冊後拿到的 token>
   ```
5. **關掉 LINE 官方帳號的自動回覆**：LINE Official Account Manager → 回應設定 → 關閉「自動回應訊息」與「加入好友的歡迎訊息」，否則會和遊戲回覆混在一起。

## 二、每次啟動（VS Code）

按 **Ctrl+Shift+B**，會執行「全部啟動」，同時開三個終端機：

| 終端機 | 內容 |
|---|---|
| 1. llama-server（Qwen4） | 執行 `..\llama\qwen4.bat`，看到 `server is listening` 才算好 |
| 2. LINE 後端（自動重啟） | `npm run dev`，改程式存檔後會自動重啟 |
| 3. ngrok 對外公開 3000 | 畫面上的 `https://xxxx.ngrok-free.app` 就是公開網址 |

如果 llama-server 已經開著，就改用 Ctrl+Shift+P → **Tasks: Run Task**，只跑 2 和 3。

**ngrok 免費版每次重開網址都會變**，記得回 LINE Developers → Messaging API → Webhook URL 更新：

```
https://xxxx.ngrok-free.app/webhook
```

按 **Verify** 出現 Success，並確認 **Use webhook** 已開啟。接著用手機加 Bot 好友，就會開始遊戲。

### 不接 LINE，先在終端機試玩

```bash
npm run cli
```

或從 Tasks 選「終端機試玩（不用 LINE）」。輸入數字等於按按鈕，也可以直接打字，輸入 `exit` 離開。存檔和 LINE 共用，玩家 ID 是 `cli-local`。

### 除錯

按 **F5**，選「除錯 LINE 後端」或「除錯 終端機試玩」，就能在 `game/engine.js` 下中斷點。
`.env` 設 `DEBUG_LLM=true` 會印出每次送給 AI 的提示詞和回覆；設 `NARRATE=off` 則完全不呼叫 AI，方便快速測數值。

## 三、遊戲玩法

開局取道號、測靈根（可重擲 3 次），然後從煉氣期開始修煉：

**煉氣 → 築基 → 金丹 → 元嬰 → 化神 → 渡劫 → 飛升**

每個境界分前期、中期、後期、圓滿。小境界的修為滿了會自動晉升；到了圓滿要自己「突破」，有機率失敗。渡劫圓滿之後要渡三重天劫，撐過去就能飛升。

| 指令 | 說明 |
|---|---|
| 修煉 | 花半年，增加修為、恢復少許生命。到瓶頸時改成療傷、穩固心境 |
| 閉關 | 花三年並消耗靈石（境界越高越貴），大量修為，生命全滿 |
| 探索 | 花三個月，可能遇到妖獸、靈草、陷阱或奇遇（功法、靈泉…） |
| 突破 | 大境界圓滿、且本境界「歷練」滿 5（擊敗 5 隻同境界以上妖獸）才能衝擊；身上有破境丹會自動服用 |
| 秘境 | 花一年與靈石闖「古修洞府」（跑團模式，見下方） |
| 攻擊／防禦／逃跑 | 戰鬥中使用 |
| 使用 回春丹 | 回春丹、聚氣丹、清心丹可以使用 |
| 地圖／前往 天元城 | 移動，共 8 個地區，越後面越危險 |
| 商店／買 回春丹 3／賣 獸核 全部 | 只有青雲村、天元城有商店 |
| 狀態／背包／說明 | 狀態會用 Flex 卡片顯示 |
| 重新開始 | 轉世重修 |
| 其他任何文字 | 自由行動，例如「向老漢打聽消息」，由 AI 描寫結果，不會影響任何數值 |

### 秘境（跑團模式）

花一年和一筆靈石（和閉關同價）闖「古修洞府」，共 5 幕，每幕三個行動擇一。程式擲 d20，加上修正值，達到難度就成功；擲出 20 是大成功（獎勵加倍），1 是大失敗（傷害加倍）。

- 修正值 = 境界熟練（煉氣 +1 … 渡劫 +6）+ 屬性加成。難度也隨境界提高。
- 屬性由現有資料換算：根骨（玄龜甲訣）、身法（斂息術）、悟性（靈根品級）、神識（清靜經）、道心（心境）、機緣（氣運），再加上職業加成。「狀態」可以查看。
- 第一次進秘境要選職業，轉世前不能改。職業只影響秘境檢定：

| 職業 | 主屬性 +3 | 副屬性 +1 | 弱項 -1 |
|---|---|---|---|
| 劍修 | 身法 | 道心 | 悟性 |
| 體修 | 根骨 | 道心 | 神識 |
| 丹修 | 悟性 | 機緣 | 身法 |
| 符修 | 神識 | 悟性 | 根骨 |

- 成功拿修為和靈石，失敗扣生命。秘境裡不會死，生命歸零只會被送出洞府。
- 每趟可「調息」一次；隨時可「退出秘境」。走完全程且成功 3 次以上，可開啟玉匣取得功法或破境丹，每個大境界限開一次。
- 檢定失敗扣 25% 生命，大失敗扣 50%。

**會死的情況**：戰鬥中生命歸零、突破失敗被反噬、渡劫失敗、壽元耗盡（年齡超過該境界的壽元上限）。

平衡參考：用自動玩家模擬 300 局，謹慎玩法大約 8 成能飛升，全破約需 350 則訊息。

## 四、檔案說明

```
line game/
├── index.js          LINE Webhook 伺服器（簽章驗證、輸入中動畫、快速按鈕）
├── cli.js            終端機試玩
├── play.js           LINE 和終端機共用：讀存檔 → 引擎 → AI 說書 → 存檔
├── llm.js            呼叫 llama-server、清理 AI 回覆（轉繁體、擋掉思考過程）
├── flex.js           狀態面板的 Flex Message
├── store.js          存檔（data/players.json，每位 LINE 使用者一份）
├── env.js            讀取 .env
├── game/
│   ├── dungeon.js    秘境劇本與 d20 檢定規則
│   ├── data.js       ★ 想調整遊戲內容就改這裡：境界、地點、敵人、物品、功法、時間花費
│   └── engine.js     遊戲規則與數值結算
├── .env.example      環境變數範本
└── .vscode/          一鍵啟動任務（tasks.json）與除錯設定（launch.json）
```

### 常見修改

- **加新地點／敵人**：在 `game/data.js` 的 `LOCATIONS` 加一筆，`levels` 是敵人等級範圍（0～23）。
- **加新物品**：在 `ITEMS` 加一筆；要能使用的話，到 `engine.js` 的 `useItem` 補上效果。
- **加新功法**：在 `TECHNIQUES` 加一筆，可用的加成有 `cultivate`、`atk`、`def`、`hp`、`escape`、`calm`。
- **調整 AI 文風**：改 `llm.js` 的 `SYSTEM_PROMPT`。
- **覺得難度不對**：改 `data.js` 的 `BREAKTHROUGH_RATES`、`LIFESPANS`、`TIME_COST`、`TRIAL_NEED`（歷練數）、`seclusionCost`（閉關花費）。

## 五、設計重點（為什麼這樣寫）

- **AI 不算數字**：數值全由 `engine.js` 結算，AI 只拿到「事實」去寫故事，數值摘要由程式另外附在劇情下面，所以 AI 寫錯也不會影響遊戲。
- **AI 失敗不影響遊戲**：llama-server 沒開、逾時（預設 25 秒）或回覆格式壞掉（夾帶思考過程或英文），就直接顯示程式產生的文字。
- **LINE 回覆權杖大約 1 分鐘就失效**：所以 webhook 先回 200，遊戲在背景處理，同時顯示「輸入中」動畫。
- **防連點**：同一位玩家上一步還在處理時，新的指令會被擋下，避免數值錯亂。
- **qwen4.bat 設定 `-np 1`**：多人同時玩會排隊。玩家多的話，可以把 `-np` 調成 2～4（每個 slot 的 context 會變小，這個遊戲一次只用約 1K token，影響不大）。

## 六、疑難排解

| 狀況 | 檢查 |
|---|---|
| LINE 完全沒反應 | ngrok 還開著嗎？Webhook URL 是不是最新網址、結尾有 `/webhook`？按 Verify 測試 |
| 後端終端機出現 `signature validation failed` | `.env` 的 `LINE_CHANNEL_SECRET` 填錯 |
| 出現 `Authentication failed` | `LINE_CHANNEL_ACCESS_TOKEN` 填錯或已重新產生 |
| 劇情只有一兩句、沒有文采 | AI 沒接上：瀏覽器開 http://localhost:3000/ 看 `llama` 是否為 `online` |
| 出現 `Invalid reply token` | 從收到訊息到回覆超過 1 分鐘，把 `LLAMA_TIMEOUT_MS` 調小 |
| 想重置某位玩家 | 讓他輸入「重新開始」，或停掉後端，再從 `data/players.json` 刪掉那一筆 |

## 七、之後可以做的

- Rich Menu（底部固定選單），可以參考 `..\20261111-line\richmenu.js`
- 排行榜（依境界排序 `data/players.json`）
- 群組模式：宗門、多人副本
- 把 ngrok 換成固定網址（ngrok 免費版有一個固定網域，或改用 Cloudflare Tunnel）
