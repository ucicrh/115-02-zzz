// LINE Bot 入口：接收 Webhook → 遊戲 → 回覆
import './env.js'
import express from 'express'
import { messagingApi, middleware } from '@line/bot-sdk'
import { statusCard } from './flex.js'
import { ping } from './llm.js'
import { play } from './play.js'

const { LINE_CHANNEL_ACCESS_TOKEN, LINE_CHANNEL_SECRET } = process.env
if (!LINE_CHANNEL_ACCESS_TOKEN || !LINE_CHANNEL_SECRET) {
  console.error('缺少 LINE_CHANNEL_ACCESS_TOKEN 或 LINE_CHANNEL_SECRET，請先把 .env.example 複製成 .env 並填好。')
  console.error('想先在終端機試玩，可以執行 npm run cli')
  process.exit(1)
}

const client = new messagingApi.MessagingApiClient({ channelAccessToken: LINE_CHANNEL_ACCESS_TOKEN })
const app = express()

// 快速按鈕最多 13 個，標籤最多 20 字
const quickReply = (buttons) =>
  buttons?.length
    ? {
        items: buttons.slice(0, 13).map(({ label, text }) => ({
          type: 'action',
          action: { type: 'message', label: label.slice(0, 20), text },
        })),
      }
    : undefined

const toMessages = (out) => {
  const messages = []
  if (out.status) messages.push(statusCard(out.status))
  if (!out.status || out.text.replace(/^【.*?】\s*/, '')) {
    // LINE 單則文字上限 5000 字
    messages.push({ type: 'text', text: out.text.slice(0, 5000) })
  }
  const last = messages.at(-1)
  last.quickReply = quickReply(out.buttons)
  return messages
}

const handleEvent = async (event) => {
  const userId = event.source?.userId
  if (!userId) return

  let input = null
  if (event.type === 'follow') input = '開始'
  else if (event.type === 'message' && event.message.type === 'text') input = event.message.text
  else if (event.type === 'message') {
    await client.replyMessage({
      replyToken: event.replyToken,
      messages: [{ type: 'text', text: '天道只聽得懂文字，請用文字或下方按鈕行動。' }],
    })
    return
  }
  if (input === null) return

  // 一對一聊天時顯示「輸入中」動畫，等 AI 說書（群組不支援，失敗就忽略）
  if (event.source.type === 'user') {
    client.showLoadingAnimation({ chatId: userId, loadingSeconds: 30 }).catch(() => {})
  }

  const out = await play(userId, input)
  console.log(`[${userId.slice(-6)}] ${input} → ${out.text.split('\n')[0]}`)
  await client.replyMessage({ replyToken: event.replyToken, messages: toMessages(out) })
}

app.get('/', async (_req, res) => {
  res.json({ ok: true, llama: (await ping()) ? 'online' : 'offline' })
})

// LINE 的 middleware 要驗證簽章，必須拿到原始 body，所以這裡不能先掛 express.json()
app.post('/webhook', middleware({ channelSecret: LINE_CHANNEL_SECRET }), (req, res) => {
  // 先回 200，避免 LINE 等太久而重送；遊戲邏輯在背景處理
  res.sendStatus(200)
  for (const event of req.body.events) {
    handleEvent(event).catch((error) => {
      console.error('[webhook] 處理失敗：', error.body || error.message)
    })
  }
})

// 簽章錯誤等
app.use((error, _req, res, _next) => {
  console.error('[server]', error.message)
  res.status(error.name === 'SignatureValidationFailed' ? 401 : 500).end()
})

const port = Number(process.env.PORT || 3000)
app.listen(port, async () => {
  console.log(`🚀 修仙遊戲後端已啟動：http://localhost:${port}`)
  console.log(`   Webhook 路徑：/webhook（用 ngrok 對外公開後，填到 LINE Developers）`)
  console.log(`   llama-server：${(await ping()) ? '✅ 在線' : '❌ 連不到，劇情會改用純文字'}`)
})
