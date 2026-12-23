// ui.js：負責「畫面」，把資料變成看得到的東西
// 書名、作者、心得都用 textContent 填入，避免外部資料被當成 HTML 執行

const shelfEl = document.querySelector('#shelf')
const summaryEl = document.querySelector('#summary')
const listStatusEl = document.querySelector('#listStatus')
const bookListEl = document.querySelector('#bookList')
const searchStatusEl = document.querySelector('#searchStatus')
const searchResultsEl = document.querySelector('#searchResults')

const STATUS_TEXT = { want: '想讀', reading: '閱讀中', done: '讀完' }

// ---------- 共用的提示 ----------

// 載入中
function showLoading(el) {
  el.innerHTML = `
    <div class="d-flex align-items-center gap-2 py-3">
      <div class="spinner-border text-success" aria-hidden="true"></div>
      <span>載入中，請稍候</span>
    </div>`
}

// 文字提示：type 用 Bootstrap 的顏色名稱，例如 danger（紅）、secondary（灰）
function showMessage(el, type, text) {
  const box = document.createElement('div')
  box.className = `alert alert-${type}`
  box.textContent = text
  el.replaceChildren(box)
}

function clearMessage(el) {
  el.replaceChildren()
}

// 右下角的小提示
function showToast(text) {
  document.querySelector('#toastText').textContent = text
  bootstrap.Toast.getOrCreateInstance('#toast').show()
}

// ---------- 小工具 ----------

// 算出讀了百分之幾（沒有總頁數時，讀完算 100，其他算 0）
function getPercent(book) {
  if (book.status === 'done') return 100
  if (book.totalPages === 0) return 0
  return Math.round((book.currentPage / book.totalPages) * 100)
}

// 放封面圖；沒有封面或圖片載入失敗時，改顯示文字
function fillCover(coverEl, book) {
  coverEl.textContent = '無封面'
  if (!book.coverId) return

  const img = document.createElement('img')
  img.src = `https://covers.openlibrary.org/b/id/${book.coverId}-M.jpg`
  img.alt = `${book.title} 的封面`
  img.addEventListener('error', () => {
    coverEl.textContent = '無封面'
  })
  coverEl.replaceChildren(img)
}

// ---------- 書架 ----------

function renderShelf(books) {
  const doneCount = books.filter((book) => book.status === 'done').length
  const readingCount = books.filter((book) => book.status === 'reading').length
  summaryEl.textContent = books.length
    ? `共 ${books.length} 本書，正在讀 ${readingCount} 本，讀完 ${doneCount} 本。`
    : '書架還是空的，找一本想讀的書放上來吧。'

  shelfEl.replaceChildren(...books.map(createSpine))
}

// 產生一個書背
function createSpine(book) {
  const percent = getPercent(book)

  const spine = document.createElement('button')
  spine.type = 'button'
  spine.className = `spine status-${book.status}`
  spine.dataset.id = book.id
  spine.title = book.title
  spine.setAttribute('aria-label', `${book.title}，${STATUS_TEXT[book.status]}，進度 ${percent}%`)
  // 每 10 頁 1px，最窄 38px、最寬 80px
  spine.style.width = `${Math.min(80, Math.max(38, book.totalPages / 10))}px`

  const title = document.createElement('span')
  title.className = 'spine-title'
  title.textContent = book.title

  const bookmark = document.createElement('span')
  bookmark.className = 'spine-bookmark'
  bookmark.style.height = `${percent}%`

  spine.append(title, bookmark)
  return spine
}

// ---------- 我的書單 ----------

function renderBookList(books) {
  bookListEl.replaceChildren(...books.map(createBookCard))

  if (books.length === 0) {
    showMessage(listStatusEl, 'secondary', '這裡還沒有書。到「找書」分頁搜尋，把書加進來。')
  } else {
    clearMessage(listStatusEl)
  }
}

// 複製 index.html 裡的樣板，填入一本書的資料
function createBookCard(book) {
  const card = document.querySelector('#bookTemplate').content.cloneNode(true)
  const percent = getPercent(book)

  fillCover(card.querySelector('.cover'), book)
  card.querySelector('.book-card').dataset.id = book.id
  card.querySelector('.book-title').textContent = book.title
  card.querySelector('.book-author').textContent = book.author

  const badge = card.querySelector('.book-status')
  badge.textContent = STATUS_TEXT[book.status]
  badge.classList.add(`status-${book.status}`)

  card.querySelector('.book-pages').textContent = book.totalPages
    ? `第 ${book.currentPage} 頁，共 ${book.totalPages} 頁（${percent}%）`
    : `第 ${book.currentPage} 頁，總頁數未填`

  card.querySelector('.progress').setAttribute('aria-valuenow', percent)
  const bar = card.querySelector('.progress-bar')
  bar.style.width = `${percent}%`
  bar.classList.add(`status-${book.status}`)

  const ratingEl = card.querySelector('.book-rating')
  ratingEl.textContent = book.rating ? '★'.repeat(book.rating) + '☆'.repeat(5 - book.rating) : ''
  card.querySelector('.book-note').textContent = book.note

  return card
}

// 更新篩選按鈕：標出目前選的分類，並顯示各分類的數量
function renderFilters(books, currentFilter) {
  document.querySelectorAll('[data-filter]').forEach((btn) => {
    const filter = btn.dataset.filter
    const count = filter === 'all' ? books.length : books.filter((book) => book.status === filter).length
    const text = filter === 'all' ? '全部' : STATUS_TEXT[filter]
    btn.textContent = `${text} ${count}`
    btn.classList.toggle('active', filter === currentFilter)
    btn.setAttribute('aria-pressed', filter === currentFilter)
  })
}

// ---------- 搜尋結果 ----------

// myBooks 是目前的書單，用來判斷這本書是不是已經加過
function renderResults(results, myBooks) {
  const cards = results.map((book) => {
    const isAdded = myBooks.some((myBook) => myBook.id === book.id)
    return createResultCard(book, isAdded)
  })
  searchResultsEl.replaceChildren(...cards)
}

function createResultCard(book, isAdded) {
  const card = document.querySelector('#resultTemplate').content.cloneNode(true)

  fillCover(card.querySelector('.cover'), book)
  card.querySelector('.book-card').dataset.id = book.id
  card.querySelector('.book-title').textContent = book.title
  card.querySelector('.book-author').textContent = book.author

  const year = book.year ? `${book.year} 年初版` : '出版年不詳'
  const pages = book.totalPages ? `約 ${book.totalPages} 頁` : '頁數不詳'
  card.querySelector('.book-meta').textContent = `${year}，${pages}`

  const addBtn = card.querySelector('[data-action="add"]')
  addBtn.disabled = isAdded
  addBtn.textContent = isAdded ? '已在書單' : '加入書單'

  return card
}

// ---------- 更新進度的彈窗 ----------

function fillEditForm(book) {
  document.querySelector('#editTitle').textContent = book.title
  document.querySelector('#editStatus').value = book.status
  document.querySelector('#editPage').value = book.currentPage
  document.querySelector('#editTotal').value = book.totalPages
  document.querySelector('#editRating').value = book.rating
  document.querySelector('#editNote').value = book.note
  clearMessage(document.querySelector('#editError'))
}
