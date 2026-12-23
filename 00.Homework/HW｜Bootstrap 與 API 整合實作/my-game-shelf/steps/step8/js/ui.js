// ui.js：負責「畫面」，把資料變成看得到的東西
// 遊戲名稱和心得都用 textContent 填入，避免外部資料被當成 HTML 執行

const shelfEl = document.querySelector('#shelf')
const summaryEl = document.querySelector('#summary')
const listStatusEl = document.querySelector('#listStatus')
const gameListEl = document.querySelector('#gameList')
const searchStatusEl = document.querySelector('#searchStatus')
const searchResultsEl = document.querySelector('#searchResults')
const moreStatusEl = document.querySelector('#moreStatus')
const moreBtn = document.querySelector('#moreBtn')

const STATUS_TEXT = { want: '想玩', playing: '遊玩中', done: '玩完' }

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

// 放遊戲圖片；沒有圖片或載入失敗時，改顯示文字
function fillCover(coverEl, game) {
  coverEl.textContent = '無圖片'
  if (!game.image) return

  const img = document.createElement('img')
  img.src = game.image
  img.alt = `${game.title} 的遊戲圖片`
  img.addEventListener('error', () => {
    coverEl.textContent = '無圖片'
  })
  coverEl.replaceChildren(img)
}

// ---------- 遊戲櫃 ----------

function renderShelf(games) {
  const doneCount = games.filter((game) => game.status === 'done').length
  const playingCount = games.filter((game) => game.status === 'playing').length
  summaryEl.textContent = games.length
    ? `共 ${games.length} 款遊戲，正在玩 ${playingCount} 款，玩完 ${doneCount} 款。`
    : '遊戲櫃還是空的，找一款想玩的遊戲放上來吧。'

  shelfEl.replaceChildren(...games.map(createSpine))
}

// 產生一個遊戲盒
function createSpine(game) {
  const spine = document.createElement('button')
  spine.type = 'button'
  spine.className = `spine status-${game.status}`
  spine.dataset.id = game.id
  spine.title = game.title
  spine.setAttribute('aria-label', `${game.title}，${STATUS_TEXT[game.status]}，進度 ${game.progress}%`)
  // 平均時數越長越寬，最窄 38px、最寬 80px
  spine.style.width = `${Math.min(80, 38 + game.playtime)}px`

  const title = document.createElement('span')
  title.className = 'spine-title'
  title.textContent = game.title

  const level = document.createElement('span')
  level.className = 'spine-level'
  level.style.height = `${game.progress}%`

  spine.append(title, level)
  return spine
}

// ---------- 我的遊戲 ----------

function renderGameList(games) {
  gameListEl.replaceChildren(...games.map(createGameCard))

  if (games.length === 0) {
    showMessage(listStatusEl, 'secondary', '這裡還沒有遊戲。到「找遊戲」分頁搜尋，把遊戲加進來。')
  } else {
    clearMessage(listStatusEl)
  }
}

// 複製 index.html 裡的樣板，填入一款遊戲的資料
function createGameCard(game) {
  const card = document.querySelector('#gameTemplate').content.cloneNode(true)

  fillCover(card.querySelector('.cover'), game)
  card.querySelector('.game-card').dataset.id = game.id
  card.querySelector('.game-title').textContent = game.title
  card.querySelector('.game-genres').textContent = game.genres.join('、')

  const badge = card.querySelector('.game-status')
  badge.textContent = STATUS_TEXT[game.status]
  badge.classList.add(`status-${game.status}`)

  card.querySelector('.game-progress').textContent = `完成度 ${game.progress}%`

  card.querySelector('.progress').setAttribute('aria-valuenow', game.progress)
  const bar = card.querySelector('.progress-bar')
  bar.style.width = `${game.progress}%`
  bar.classList.add(`status-${game.status}`)

  const ratingEl = card.querySelector('.game-rating')
  ratingEl.textContent = game.rating ? '★'.repeat(game.rating) + '☆'.repeat(5 - game.rating) : ''
  card.querySelector('.game-note').textContent = game.note

  return card
}

// 更新篩選按鈕：標出目前選的分類，並顯示各分類的數量
function renderFilters(games, currentFilter) {
  document.querySelectorAll('[data-filter]').forEach((btn) => {
    const filter = btn.dataset.filter
    const count = filter === 'all' ? games.length : games.filter((game) => game.status === filter).length
    const text = filter === 'all' ? '全部' : STATUS_TEXT[filter]
    btn.textContent = `${text} ${count}`
    btn.classList.toggle('active', filter === currentFilter)
    btn.setAttribute('aria-pressed', filter === currentFilter)
  })
}

// ---------- 搜尋結果 ----------

// 依照錯誤的種類，決定要顯示什麼文字
function getErrorText(err) {
  if (!err.response) return '連線失敗，沒有拿到遊戲資料。請檢查網路，稍等一下再試一次。'
  if (err.response.status === 404) return '找不到後端程式。Live Server 不能執行後端，請改用部署到 Vercel 的網址搜尋。'
  return `搜尋失敗：${err.response.data.message || '後端發生錯誤'}。請稍後再試一次。`
}

// myGames 是目前的遊戲清單，用來判斷這款遊戲是不是已經加過
function renderResults(results, myGames) {
  const cards = results.map((game) => {
    const isAdded = myGames.some((myGame) => myGame.id === game.id)
    return createResultCard(game, isAdded)
  })
  searchResultsEl.replaceChildren(...cards)
}

function createResultCard(game, isAdded) {
  const card = document.querySelector('#resultTemplate').content.cloneNode(true)

  fillCover(card.querySelector('.cover'), game)
  card.querySelector('.game-card').dataset.id = game.id
  card.querySelector('.game-title').textContent = game.title
  card.querySelector('.game-genres').textContent = game.genres.join('、')

  const info = [game.released ? `${game.released} 上市` : '上市日期不詳']
  if (game.metacritic) info.push(`媒體評分 ${game.metacritic}`)
  if (game.platforms.length) info.push(game.platforms.slice(0, 4).join('、'))
  card.querySelector('.game-meta').textContent = info.join('，')

  const addBtn = card.querySelector('[data-action="add"]')
  addBtn.disabled = isAdded
  addBtn.textContent = isAdded ? '已在遊戲櫃' : '加入遊戲櫃'

  return card
}

// ---------- 更新進度的彈窗 ----------

function fillEditForm(game) {
  document.querySelector('#editTitle').textContent = game.title
  document.querySelector('#editStatus').value = game.status
  document.querySelector('#editProgress').value = game.progress
  document.querySelector('#editRating').value = game.rating
  document.querySelector('#editNote').value = game.note
  clearMessage(document.querySelector('#editError'))
}
