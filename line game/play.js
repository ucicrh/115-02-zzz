// LINE 與終端機共用的遊戲入口：讀存檔 → 引擎結算 → AI 說書 → 存檔
import { LOCATIONS } from './game/data.js'
import { handle, newPlayer, profile, profileText } from './game/engine.js'
import { narrate } from './llm.js'
import { getPlayer, setPlayer } from './store.js'

// 同一位玩家上一步還在處理時，不接受新指令（避免連點造成數值錯亂）
const busy = new Set()

// 回傳 { text, status, buttons, busy }
//   text：要顯示的文字；status：要顯示狀態面板時是 profile 物件；buttons：[{ label, text }]
export const play = async (userId, input) => {
  if (busy.has(userId)) {
    return { text: '天機尚在推演，請稍候片刻再行動……', buttons: [], busy: true }
  }
  busy.add(userId)
  try {
    const player = getPlayer(userId) || newPlayer(userId)
    const out = handle(player, input)

    let story = null
    if (out.narrate) {
      story = await narrate({
        mode: out.narrate,
        facts: out.facts,
        input: out.input,
        player: profile(player),
        scene: out.scene || LOCATIONS[player.location].desc,
      })
    }
    // 只記住劇情的開頭，讓下一幕能接得上，又不會讓提示詞越來越長
    if (story) player.lastScene = story.replace(/\s+/g, '').slice(0, 120)
    player.updatedAt = new Date().toISOString()
    setPlayer(userId, player)

    const body = story || out.facts.join('\n')
    const parts = [`【${out.title}】`, body, out.notes.length ? `\n${out.notes.join('\n')}` : '']
    return {
      text: parts.filter(Boolean).join('\n').trim(),
      status: out.card === 'status' ? profile(player) : null,
      statusText: out.card === 'status' ? profileText(player) : null,
      buttons: out.buttons,
    }
  } finally {
    busy.delete(userId)
  }
}
