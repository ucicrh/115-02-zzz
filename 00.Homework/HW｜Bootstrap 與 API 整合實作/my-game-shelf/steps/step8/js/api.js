// api.js：負責「拿資料、存資料」，不碰畫面
// 這是前端程式，在瀏覽器執行。和根目錄的 api/games.js（後端）是不同的檔案

const STORAGE_KEY = 'my-game-shelf'

// 讀遊戲清單：localStorage 有存檔就用存檔，沒有才用 Axios 讀範例資料
async function getGames() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved) return JSON.parse(saved)

  const res = await axios.get('./data/games.json')
  saveGames(res.data)
  return res.data
}

// 存遊戲清單：localStorage 只能存字串，所以要先用 JSON.stringify 轉換
function saveGames(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

const PAGE_SIZE = 24 // 一次拿幾款，要和後端 api/games.js 的數字一樣

// 搜尋遊戲：呼叫自己寫的後端 /api/games，金鑰由後端保管，這裡看不到
// platform 是平台編號（空字串代表所有平台），page 從 1 開始
async function searchGames(keyword, platform, page) {
  const res = await axios.get('/api/games', {
    params: { search: keyword, platform: platform, page: page },
    timeout: 15000, // 超過 15 秒沒回應就當作失敗
  })
  return res.data // { total: 總數, games: [...] }
}
