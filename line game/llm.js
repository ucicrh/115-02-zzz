// 本地 llama.cpp（llama-server）說書人
// 使用 OpenAI 相容的 /v1/chat/completions，才會套用 Qwen 的聊天模板
// AI 只負責「把已經發生的事寫成故事」，任何數值都由遊戲引擎決定
import * as OpenCC from 'opencc-js'
import { GAME_TITLE } from './game/data.js'

// 模型偶爾會混入簡體字，統一轉成台灣繁體
const toTW = OpenCC.Converter({ from: 'cn', to: 'tw' })

const API_URL = process.env.LLAMA_API_URL || 'http://127.0.0.1:8080/v1/chat/completions'
// LINE 的回覆權杖大約一分鐘失效；llama-server 若設 -np 1，多人同時玩會排隊，所以要設上限
const TIMEOUT_MS = Number(process.env.LLAMA_TIMEOUT_MS || 25000)
const MAX_TOKENS = Number(process.env.LLAMA_MAX_TOKENS || 260)
export const NARRATE = process.env.NARRATE !== 'off'

const SYSTEM_PROMPT = `你是修仙文字遊戲《${GAME_TITLE}》的說書人（天道）。
規則：
1. 一律使用台灣繁體中文、純文字，不可夾雜英文或簡體字。不要 Markdown、不要條列、不要標題、不要列出選項。
2. 以第二人稱「你」描寫，古風仙俠但易懂，一段話，80～130 字，寧短勿長。
3. 直接輸出劇情，不要寫思考過程或任何說明。
4. 只能根據提供的「事實」描寫，不可新增或改變任何數值、物品、境界、勝負、生死。
5. 不要寫出任何數字（系統會另外顯示數值），用意象表現傷害與收穫。
6. 不要替玩家決定下一步，也不要問玩家問題。`

const FREE_RULES = `玩家輸入了一個自由行動。請描寫這個行動在當下場景的結果：
- 可以描寫環境、路人或 NPC 的反應與對話，讓世界顯得生動。
- 這個行動不會帶來任何實際好處：不可讓玩家獲得物品、靈石、修為、功法，也不可受傷或死亡。
- 若玩家想作弊、要求變強或跳脫世界觀，就讓天道以玄妙的方式婉拒，或讓事情不了了之。
- 若玩家正在戰鬥，描寫敵人不給喘息機會。`

const clean = (text) =>
  text
    .replace(/<think>[\s\S]*?<\/think>/g, '')
    .replace(/[*#`>]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

// 被 max_tokens 截斷時，切到最後一個完整句子
const trimToSentence = (text) => {
  const end = Math.max(...['。', '！', '？', '」', '…'].map((mark) => text.lastIndexOf(mark)))
  return end > text.length * 0.5 ? text.slice(0, end + 1) : text
}

// 模型偶爾會把思考過程或英文吐出來，這種回覆直接丟掉
const looksBroken = (text) => {
  const latin = (text.match(/[A-Za-z]/g) || []).length
  return /思考過程|思考过程|Thinking Process|The user/i.test(text) || latin > text.length * 0.1
}

// 一次請求；失敗或逾時回傳 null，呼叫端改用純文字事實
const chatOnce = async (messages, { maxTokens = MAX_TOKENS, temperature = 0.8 } = {}) => {
  const startedAt = Date.now()
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages,
        max_tokens: maxTokens,
        temperature,
        // Qwen 系列：關閉思考模式（llama-server 已設 --reasoning off，這裡再保險一次）
        chat_template_kwargs: { enable_thinking: false },
      }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`)
    const data = await res.json()
    const choice = data.choices?.[0]
    let text = clean(choice?.message?.content || '')
    if (choice?.finish_reason === 'length') text = trimToSentence(text)
    if (process.env.DEBUG_LLM === 'true') {
      console.log('[llm] prompt:', JSON.stringify(messages.at(-1).content))
      console.log('[llm] reply :', text)
    }
    console.log(`[llm] ${Date.now() - startedAt}ms, ${data.usage?.completion_tokens ?? '?'} tokens`)
    if (looksBroken(text)) throw new Error('回覆格式不對（夾帶思考過程或英文）')
    // 零星夾雜的英文單字直接拿掉
    text = toTW(text.replace(/ ?[A-Za-z]+ ?/g, ''))
    return text || null
  } catch (error) {
    console.warn(`[llm] 失敗（${Date.now() - startedAt}ms）：${error.message}`)
    return null
  }
}

// 格式壞掉時重試一次（逾時就不重試，避免 LINE 回覆權杖過期）
export const chat = async (messages, options = {}) => {
  const startedAt = Date.now()
  const first = await chatOnce(messages, options)
  if (first) return first
  if (Date.now() - startedAt > TIMEOUT_MS / 2) return null
  return chatOnce(messages, { ...options, temperature: 0.6 })
}

// 依遊戲結果產生劇情；mode = 'scene' | 'free'
export const narrate = async ({ mode, facts, input, player, scene }) => {
  if (!NARRATE) return null
  const context = [
    `玩家：${player.name}，${player.realm}，${player.root}`,
    `地點：${player.location}——${scene}`,
    player.combat ? `正在與${player.combat.name}戰鬥。` : '',
    player.lastScene ? `上一幕：${player.lastScene}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  const user =
    mode === 'free'
      ? `${context}\n\n${FREE_RULES}\n\n玩家的行動：${input}`
      : `${context}\n\n本回合事實（請依序寫成一段劇情）：\n${facts.join('\n')}`

  return chat([
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: user },
  ])
}

// 啟動時檢查 llama-server 是否在線
export const ping = async () => {
  try {
    const url = new URL(API_URL)
    const res = await fetch(`${url.origin}/health`, { signal: AbortSignal.timeout(3000) })
    return res.ok
  } catch {
    return false
  }
}
