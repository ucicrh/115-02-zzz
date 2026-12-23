// main.js：入口。負責開頁流程與所有按鈕事件（最後載入）

let myGames = [] // 目前的遊戲清單
let searchResults = [] // 目前已載入的搜尋結果
let lastSearch = { keyword: '', platform: '', page: 1 } // 最近一次搜尋的條件，「載入更多」會用到
let editingId = null // 正在編輯哪一款
let deletingId = null // 正準備刪除哪一款
let currentFilter = 'all' // 目前的篩選：all、want、playing、done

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
  renderFilters(myGames, currentFilter)
  const visibleGames = currentFilter === 'all'
    ? myGames
    : myGames.filter((game) => game.status === currentFilter)
  renderGameList(visibleGames)
  renderResults(searchResults, myGames)
}

// 存檔並更新畫面：新增、修改、刪除之後都呼叫這個
function saveAndRender() {
  saveGames(myGames)
  renderAll()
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

document.querySelector('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault() // 不要讓表單重新整理頁面

  const keyword = document.querySelector('#keyword').value.trim()
  const platform = document.querySelector('#platform').value

  // 清掉上一次的結果
  searchResults = []
  searchResultsEl.replaceChildren()
  clearMessage(moreStatusEl)
  moreBtn.hidden = true

  if (keyword === '') {
    showMessage(searchStatusEl, 'warning', '請先輸入遊戲名稱。')
    return
  }

  lastSearch = { keyword: keyword, platform: platform, page: 1 }
  loadResults()
})

// 載入更多：頁數加 1，再拿下一批
moreBtn.addEventListener('click', () => {
  lastSearch.page = searchResults.length / PAGE_SIZE + 1 // 例如已有 24 款，下一批就是第 2 頁
  loadResults()
})

// 依照 lastSearch 的條件拿一頁資料，接在目前的結果後面
async function loadResults() {
  const { keyword, platform, page } = lastSearch
  const searchBtn = document.querySelector('#searchBtn')
  // 第一頁的提示放在結果上方，載入更多的提示放在按鈕旁邊
  const statusEl = page === 1 ? searchStatusEl : moreStatusEl

  searchBtn.disabled = true // 避免連續按好幾次
  moreBtn.disabled = true
  showLoading(statusEl)

  try {
    const result = await searchGames(keyword, platform, page)
    searchResults = searchResults.concat(result.games)

    if (searchResults.length === 0) {
      showMessage(searchStatusEl, 'secondary', `查無資料：找不到「${keyword}」。請改用英文名稱，或換個關鍵字試試。`)
    } else {
      clearMessage(moreStatusEl)
      showMessage(searchStatusEl, 'light', `找到 ${result.total} 款，目前顯示 ${searchResults.length} 款。`)
      renderResults(searchResults, myGames)
    }
    // 還有沒顯示的遊戲，才出現「載入更多」
    moreBtn.hidden = result.games.length === 0 || searchResults.length >= result.total
  } catch (err) {
    console.error(err)
    showMessage(statusEl, 'danger', getErrorText(err))
  } finally {
    searchBtn.disabled = false // 不管成功或失敗，都要讓按鈕恢復
    moreBtn.disabled = false
  }
}

// ---------- 加入遊戲櫃 ----------

// 卡片是程式產生的，所以把監聽綁在外層（事件委派）
searchResultsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action="add"]')
  if (!btn) return

  const id = btn.closest('.game-card').dataset.id
  const game = searchResults.find((item) => item.id === id)

  // ...game 會複製遊戲資料，後面再補上遊玩紀錄的欄位
  myGames.unshift({ ...game, status: 'want', progress: 0, rating: 0, note: '' })
  saveAndRender()
  showToast(`已加入《${game.title}》`)
})

// ---------- 更新進度、評分、心得 ----------

const editStatusEl = document.querySelector('#editStatus')
const editProgressEl = document.querySelector('#editProgress')

function openEdit(id) {
  editingId = id
  fillEditForm(myGames.find((game) => game.id === id))
  bootstrap.Modal.getOrCreateInstance('#editModal').show()
}

// 點遊戲盒，也可以打開編輯
shelfEl.addEventListener('click', (e) => {
  const spine = e.target.closest('.spine')
  if (spine) openEdit(spine.dataset.id)
})

// 改狀態時，完成度跟著調整
editStatusEl.addEventListener('change', () => {
  if (editStatusEl.value === 'want') editProgressEl.value = 0
  if (editStatusEl.value === 'done') editProgressEl.value = 100
  if (editStatusEl.value === 'playing' && Number(editProgressEl.value) === 100) editProgressEl.value = 0
})

// 改完成度時，狀態跟著調整
editProgressEl.addEventListener('input', () => {
  const progress = Number(editProgressEl.value)
  if (progress >= 100) editStatusEl.value = 'done'
  else if (progress > 0) editStatusEl.value = 'playing'
})

document.querySelector('#editForm').addEventListener('submit', (e) => {
  e.preventDefault()

  const status = editStatusEl.value
  // 玩完的遊戲，完成度直接等於 100
  const progress = status === 'done' ? 100 : Number(editProgressEl.value)

  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    showMessage(document.querySelector('#editError'), 'danger', '完成度請填 0 到 100 的整數。')
    return
  }

  const game = myGames.find((item) => item.id === editingId)
  game.status = status
  game.progress = progress
  game.rating = Number(document.querySelector('#editRating').value)
  game.note = document.querySelector('#editNote').value.trim()

  saveAndRender()
  bootstrap.Modal.getOrCreateInstance('#editModal').hide()
  showToast(`已儲存《${game.title}》`)
})

// 遊戲卡片上的按鈕
gameListEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]')
  if (!btn) return
  const id = btn.closest('.game-card').dataset.id
  if (btn.dataset.action === 'edit') openEdit(id)
  if (btn.dataset.action === 'delete') openDelete(id)
})

// ---------- 刪除 ----------

function openDelete(id) {
  deletingId = id
  document.querySelector('#deleteName').textContent = myGames.find((game) => game.id === id).title
  bootstrap.Modal.getOrCreateInstance('#deleteModal').show()
}

document.querySelector('#confirmDeleteBtn').addEventListener('click', () => {
  // 留下 id 不一樣的遊戲，等於把這一款拿掉
  myGames = myGames.filter((game) => game.id !== deletingId)
  saveAndRender()
  bootstrap.Modal.getOrCreateInstance('#deleteModal').hide()
  showToast('已刪除')
})

// ---------- 依狀態篩選 ----------

document.querySelector('#filters').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-filter]')
  if (!btn) return
  currentFilter = btn.dataset.filter
  renderAll()
})

init()
