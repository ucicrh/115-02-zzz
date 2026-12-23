// main.js：入口。負責開頁流程與所有按鈕事件（最後載入）

let myBooks = [] // 目前的書單
let searchResults = [] // 最近一次的搜尋結果

// ---------- 開頁 ----------

async function init() {
  showLoading(listStatusEl)
  try {
    myBooks = await getBooks()
    renderAll()
  } catch (err) {
    console.error(err)
    showMessage(listStatusEl, 'danger', '書單載入失敗。請確認是用 Live Server 開啟，再重新整理頁面。')
  }
}

// 書單有變動時，把相關畫面全部重畫一次
function renderAll() {
  renderShelf(myBooks)
  renderBookList(myBooks)
}

// 按「找書來加入」：切換到找書分頁
document.querySelector('#goSearchBtn').addEventListener('click', () => {
  bootstrap.Tab.getOrCreateInstance('#searchTab').show()
  document.querySelector('#keyword').focus()
})
document.querySelector('#searchTab').addEventListener('shown.bs.tab', () => {
  document.querySelector('#keyword').focus()
})

// ---------- 搜尋 ----------

document.querySelector('#searchForm').addEventListener('submit', async (e) => {
  e.preventDefault() // 不要讓表單重新整理頁面

  const type = document.querySelector('#searchType').value
  const keyword = document.querySelector('#keyword').value.trim()
  const searchBtn = document.querySelector('#searchBtn')

  searchResults = []
  searchResultsEl.replaceChildren()

  if (keyword === '') {
    showMessage(searchStatusEl, 'warning', '請先輸入書名或作者。')
    return
  }

  searchBtn.disabled = true // 避免連續按好幾次
  showLoading(searchStatusEl)

  try {
    const result = await searchBooks(type, keyword)
    searchResults = result.books

    if (searchResults.length === 0) {
      showMessage(searchStatusEl, 'secondary', `查無資料：找不到「${keyword}」。可以換個關鍵字，或改用英文、簡體字試試。`)
    } else {
      showMessage(searchStatusEl, 'light', `找到 ${result.total} 本，顯示前 ${searchResults.length} 本。`)
      renderResults(searchResults)
    }
  } catch (err) {
    console.error(err)
    showMessage(searchStatusEl, 'danger', '連線失敗，沒有拿到書籍資料。請檢查網路，稍等一下再按一次搜尋。')
  } finally {
    searchBtn.disabled = false // 不管成功或失敗，都要讓按鈕恢復
  }
})

init()
