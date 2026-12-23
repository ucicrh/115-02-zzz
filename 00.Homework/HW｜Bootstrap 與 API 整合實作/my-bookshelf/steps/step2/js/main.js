// main.js：入口。負責開頁流程與所有按鈕事件（最後載入）

let myBooks = [] // 目前的書單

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
document.querySelector('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault() // 搜尋功能下一步才做，先避免頁面重新整理
})

init()
