// main.js：入口。負責開頁流程與所有按鈕事件（最後載入）

let myGames = [] // 目前的遊戲清單
let searchResults = [] // 最近一次的搜尋結果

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

// ---------- 搜尋 ----------

document.querySelector('#searchForm').addEventListener('submit', async (e) => {
  e.preventDefault() // 不要讓表單重新整理頁面

  const keyword = document.querySelector('#keyword').value.trim()
  const searchBtn = document.querySelector('#searchBtn')

  searchResults = []
  searchResultsEl.replaceChildren()

  if (keyword === '') {
    showMessage(searchStatusEl, 'warning', '請先輸入遊戲名稱。')
    return
  }

  searchBtn.disabled = true // 避免連續按好幾次
  showLoading(searchStatusEl)

  try {
    const result = await searchGames(keyword)
    searchResults = result.games

    if (searchResults.length === 0) {
      showMessage(searchStatusEl, 'secondary', `查無資料：找不到「${keyword}」。請改用英文名稱，或換個關鍵字試試。`)
    } else {
      showMessage(searchStatusEl, 'light', `找到 ${result.total} 款，顯示前 ${searchResults.length} 款。`)
      renderResults(searchResults)
    }
  } catch (err) {
    console.error(err)
    showMessage(searchStatusEl, 'danger', getErrorText(err))
  } finally {
    searchBtn.disabled = false // 不管成功或失敗，都要讓按鈕恢復
  }
})

init()
