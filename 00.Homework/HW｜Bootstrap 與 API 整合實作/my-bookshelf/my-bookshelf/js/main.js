// main.js：入口。負責開頁流程與所有按鈕事件（最後載入）

let myBooks = [] // 目前的書單
let searchResults = [] // 最近一次的搜尋結果
let editingId = null // 正在編輯哪一本
let deletingId = null // 正準備刪除哪一本
let currentFilter = 'all' // 目前的篩選：all、want、reading、done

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
  renderFilters(myBooks, currentFilter)
  const visibleBooks = currentFilter === 'all'
    ? myBooks
    : myBooks.filter((book) => book.status === currentFilter)
  renderBookList(visibleBooks)
  renderResults(searchResults, myBooks)
}

// 存檔並更新畫面：新增、修改、刪除之後都呼叫這個
function saveAndRender() {
  saveBooks(myBooks)
  renderAll()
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
      renderResults(searchResults, myBooks)
    }
  } catch (err) {
    console.error(err)
    showMessage(searchStatusEl, 'danger', '連線失敗，沒有拿到書籍資料。請檢查網路，稍等一下再按一次搜尋。')
  } finally {
    searchBtn.disabled = false // 不管成功或失敗，都要讓按鈕恢復
  }
})

// ---------- 加入書單 ----------

// 卡片是程式產生的，所以把監聽綁在外層（事件委派）
searchResultsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action="add"]')
  if (!btn) return

  const id = btn.closest('.book-card').dataset.id
  const book = searchResults.find((item) => item.id === id)

  // ...book 會複製書籍資料，後面再補上閱讀紀錄的欄位
  myBooks.unshift({ ...book, status: 'want', currentPage: 0, rating: 0, note: '' })
  saveAndRender()
  showToast(`已加入《${book.title}》`)
})

// ---------- 更新進度、評分、心得 ----------

const editStatusEl = document.querySelector('#editStatus')
const editPageEl = document.querySelector('#editPage')
const editTotalEl = document.querySelector('#editTotal')

function openEdit(id) {
  editingId = id
  fillEditForm(myBooks.find((book) => book.id === id))
  bootstrap.Modal.getOrCreateInstance('#editModal').show()
}

// 點書背，也可以打開編輯
shelfEl.addEventListener('click', (e) => {
  const spine = e.target.closest('.spine')
  if (spine) openEdit(spine.dataset.id)
})

// 改狀態時，頁數跟著調整
editStatusEl.addEventListener('change', () => {
  const total = Number(editTotalEl.value)
  if (editStatusEl.value === 'want') editPageEl.value = 0
  if (editStatusEl.value === 'done') editPageEl.value = total
  if (editStatusEl.value === 'reading' && Number(editPageEl.value) >= total) editPageEl.value = 0
})

// 改頁數時，狀態跟著調整
editPageEl.addEventListener('input', () => {
  const page = Number(editPageEl.value)
  const total = Number(editTotalEl.value)
  if (total > 0 && page >= total) editStatusEl.value = 'done'
  else if (page > 0) editStatusEl.value = 'reading'
})

document.querySelector('#editForm').addEventListener('submit', (e) => {
  e.preventDefault()

  const status = editStatusEl.value
  const totalPages = Number(editTotalEl.value)
  // 讀完的書，頁數直接等於總頁數
  const currentPage = status === 'done' ? totalPages : Number(editPageEl.value)

  const isValid = Number.isInteger(totalPages) && Number.isInteger(currentPage) && totalPages >= 0 && currentPage >= 0
  if (!isValid) {
    showMessage(document.querySelector('#editError'), 'danger', '頁數請填 0 以上的整數。')
    return
  }
  if (totalPages > 0 && currentPage > totalPages) {
    showMessage(document.querySelector('#editError'), 'danger', '讀到的頁數不能超過總頁數。')
    return
  }

  const book = myBooks.find((item) => item.id === editingId)
  book.status = status
  book.currentPage = currentPage
  book.totalPages = totalPages
  book.rating = Number(document.querySelector('#editRating').value)
  book.note = document.querySelector('#editNote').value.trim()

  saveAndRender()
  bootstrap.Modal.getOrCreateInstance('#editModal').hide()
  showToast(`已儲存《${book.title}》`)
})

// 書單卡片上的按鈕
bookListEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]')
  if (!btn) return
  const id = btn.closest('.book-card').dataset.id
  if (btn.dataset.action === 'edit') openEdit(id)
  if (btn.dataset.action === 'delete') openDelete(id)
})

// ---------- 刪除 ----------

function openDelete(id) {
  deletingId = id
  document.querySelector('#deleteName').textContent = myBooks.find((book) => book.id === id).title
  bootstrap.Modal.getOrCreateInstance('#deleteModal').show()
}

document.querySelector('#confirmDeleteBtn').addEventListener('click', () => {
  // 留下 id 不一樣的書，等於把這一本拿掉
  myBooks = myBooks.filter((book) => book.id !== deletingId)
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
