// api.js：負責「拿資料、存資料」，不碰畫面

const STORAGE_KEY = 'my-bookshelf'

// 讀書單：localStorage 有存檔就用存檔，沒有才用 Axios 讀範例資料
async function getBooks() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved) return JSON.parse(saved)

  const res = await axios.get('./data/books.json')
  saveBooks(res.data)
  return res.data
}

// 存書單：localStorage 只能存字串，所以要先用 JSON.stringify 轉換
function saveBooks(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}
