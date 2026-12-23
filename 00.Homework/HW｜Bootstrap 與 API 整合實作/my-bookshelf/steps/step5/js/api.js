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

// 搜尋書籍：type 是 'title'（書名）或 'author'（作者）
async function searchBooks(type, keyword) {
  const res = await axios.get('https://openlibrary.org/search.json', {
    params: {
      [type]: keyword,
      limit: 12,
      fields: 'key,title,author_name,cover_i,first_publish_year,number_of_pages_median',
    },
    timeout: 15000, // 超過 15 秒沒回應就當作失敗
  })

  return {
    total: res.data.numFound,
    books: res.data.docs.map(toBook),
  }
}

// 把 API 的一筆資料，整理成我們自己要用的格式（有些書會缺作者、封面或頁數）
function toBook(doc) {
  return {
    id: doc.key,
    title: doc.title,
    author: doc.author_name ? doc.author_name.join('、') : '作者不詳',
    coverId: doc.cover_i || null,
    year: doc.first_publish_year || null,
    totalPages: doc.number_of_pages_median || 0,
  }
}
