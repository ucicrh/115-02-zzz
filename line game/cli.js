// 終端機試玩：不用 LINE、不用 ngrok，直接在 VS Code 終端機玩
// 存檔和 LINE 共用 data/players.json，玩家 ID 固定為 cli-local
import './env.js'
import readline from 'node:readline'
import { ping } from './llm.js'
import { play } from './play.js'
import { saveNow } from './store.js'

const USER_ID = process.env.CLI_USER || 'cli-local'
const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
// 立刻建立迭代器，等待 AI 時先打的字（或管線輸入）才不會遺失
const lines = rl[Symbol.asyncIterator]()

const show = (out) => {
  if (out.statusText) console.log(`\n${out.statusText}`)
  if (!out.statusText || out.text.replace(/^【.*?】\s*/, '')) console.log(`\n${out.text}`)
  if (out.buttons?.length) {
    console.log(`\n  ${out.buttons.map((b, i) => `[${i + 1}] ${b.label}`).join('  ')}`)
  }
}

console.log(`llama-server：${(await ping()) ? '✅ 在線' : '❌ 連不到，劇情改用純文字'}`)
console.log('輸入數字選按鈕，或直接打字；輸入 exit 離開。')

let out = await play(USER_ID, '開始')
show(out)

const prompt = () => process.stdout.write('\n> ')
prompt()
for (;;) {
  const { value: raw, done } = await lines.next()
  if (done) break
  const line = raw.trim()
  if (!line) {
    prompt()
    continue
  }
  if (line === 'exit' || line === 'quit') break
  if (!process.stdin.isTTY) console.log(line) // 管線輸入時把指令印出來，方便看測試紀錄
  const index = Number(line)
  const input = Number.isInteger(index) && out.buttons?.[index - 1] ? out.buttons[index - 1].text : line
  if (input !== line) console.log(`  → ${input}`)
  out = await play(USER_ID, input)
  show(out)
  prompt()
}

saveNow()
rl.close()
process.exit(0)
