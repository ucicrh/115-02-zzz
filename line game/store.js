// 玩家存檔：每位 LINE 使用者一份，存在 data/players.json
// LINE 後端和終端機試玩可能同時開著，所以不在記憶體快取：
// 每次都從檔案讀最新內容，寫入時只改自己那一位玩家，並用鎖檔避免兩個程式同時寫
// 寫入時先寫暫存檔再改名，避免寫到一半當機把存檔弄壞
import fs from 'node:fs'
import path from 'node:path'

const FILE = path.resolve(process.env.SAVE_FILE || 'data/players.json')
const LOCK = `${FILE}.lock`
// 鎖檔超過這個時間還在，視為上次當機留下來的
const STALE_MS = 5000

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)

const withLock = (work) => {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  for (;;) {
    try {
      fs.closeSync(fs.openSync(LOCK, 'wx'))
      break
    } catch (error) {
      // Windows 上鎖檔正在被刪除時會回 EPERM
      if (error.code !== 'EEXIST' && error.code !== 'EPERM') throw error
      try {
        if (Date.now() - fs.statSync(LOCK).mtimeMs > STALE_MS) fs.rmSync(LOCK, { force: true })
      } catch {
        // 鎖剛好被放掉了，直接重試
      }
      sleep(20)
    }
  }
  try {
    return work()
  } finally {
    fs.rmSync(LOCK, { force: true })
  }
}

// 檔案不存在代表還沒有任何存檔；讀不懂就丟出錯誤，絕不能當成空存檔再蓋回去
const readAll = () => {
  let raw
  try {
    raw = fs.readFileSync(FILE, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return {}
    throw error
  }
  try {
    const saved = JSON.parse(raw)
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw new Error('內容不是存檔格式')
    return saved
  } catch (error) {
    throw new Error(`[store] 存檔損毀：${FILE}（${error.message}）。請先修好或把檔案移走，程式不會覆蓋它。`)
  }
}

// 啟動時就檢查一次，存檔壞掉就停止啟動
console.log(`[store] 讀取 ${Object.keys(withLock(readAll)).length} 位玩家存檔`)

export const getPlayer = (id) => withLock(readAll)[id]

export const setPlayer = (id, player) =>
  withLock(() => {
    const players = readAll()
    players[id] = player
    const tmp = `${FILE}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(players, null, 2))
    fs.renameSync(tmp, FILE)
  })
