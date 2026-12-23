// main.js：入口。負責開頁流程與所有按鈕事件（最後載入）

let myGames = [] // 目前的遊戲清單

// ---------- 開頁 ----------

async function init() {
  showLoading(listStatusEl)
  try {
    myGames = await getGames()
    renderAll()
  } catch (err) {
    console.error(err)
    showMessage(listStatusEl, 'danger', '遊戲清單載入失敗。請確認是用 Live Server 開啟，再重新整理頁面。')
  }
}

// 遊戲清單有變動時，把相關畫面全部重畫一次
function renderAll() {
  renderShelf(myGames)
  renderGameList(myGames)
}

// 按「找遊戲來加入」：切換到找遊戲分頁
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
