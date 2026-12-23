// ui.js：負責「畫面」，把資料變成看得到的東西
// 遊戲名稱和心得都用 textContent 填入，避免外部資料被當成 HTML 執行

const shelfEl = document.querySelector('#shelf')
const summaryEl = document.querySelector('#summary')
const listStatusEl = document.querySelector('#listStatus')
const gameListEl = document.querySelector('#gameList')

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
