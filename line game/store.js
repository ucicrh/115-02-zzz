// 玩家存檔：每位 LINE 使用者一份，存在 data/players.json
// 寫入時先寫暫存檔再改名，避免寫到一半當機把存檔弄壞
import fs from 'node:fs'
import path from 'node:path'

const FILE = path.resolve(process.env.SAVE_FILE || 'data/players.json')
const players = new Map()

try {
  const saved = JSON.parse(fs.readFileSync(FILE, 'utf8'))
  for (const [id, player] of Object.entries(saved)) players.set(id, player)
  console.log(`[store] 讀取 ${players.size} 位玩家存檔`)
} catch (error) {
  if (error.code !== 'ENOENT') console.warn(`[store] 存檔讀取失敗：${error.message}`)
}

let timer = null

export const saveNow = () => {
  clearTimeout(timer)
  timer = null
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  const tmp = `${FILE}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(players), null, 2))
  fs.renameSync(tmp, FILE)
}

// 短時間內多次變更只寫一次
export const save = () => {
  if (!timer) timer = setTimeout(saveNow, 500)
}

export const getPlayer = (id) => players.get(id)
export const setPlayer = (id, player) => {
  players.set(id, player)
  save()
}

// 關閉程式時把還沒寫的存檔寫完
const flush = () => {
  if (timer) saveNow()
}
process.on('exit', flush)
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    flush()
    process.exit(0)
  })
}
