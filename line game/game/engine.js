// 遊戲引擎：處理玩家指令、結算數值
// handle() 回傳 { title, facts, notes, buttons, card, narrate }
//   facts：這一步實際發生的事（給 AI 寫成故事；AI 失敗時直接顯示）
//   notes：程式產生的數值摘要，一定會原樣顯示，避免 AI 寫錯數字
//   narrate：'scene' 依 facts 寫劇情、'free' 回應玩家自由行動、null 不呼叫 AI
import {
  BREAKTHROUGH_RATES,
  ELEMENTS,
  ITEMS,
  LIFESPANS,
  LOCATIONS,
  MAX_LEVEL,
  REALMS,
  ROOT_GRADES,
  SPECIAL_ELEMENTS,
  STAGES,
  START_LOCATION,
  TECHNIQUES,
  TIME_COST,
  TRIAL_NEED,
  GAME_TITLE,
  seclusionCost,
  baseStat,
  dropFor,
  expNeed,
  realmIndex,
  realmName,
  stageIndex,
} from './data.js'
import {
  CLASSES,
  attrText,
  signed,
  DUNGEON,
  DUNGEON_MONTHS,
  ENTRY_MIN_HP,
  FAIL_DAMAGE,
  TREASURE_NEED,
  rollCheck,
  successRate,
} from './dungeon.js'

// ---------- 小工具 ----------
const rand = (min, max) => min + Math.random() * (max - min)
const randInt = (min, max) => Math.floor(rand(min, max + 1))
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const chance = (p) => Math.random() < p
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const pct = (p) => `${Math.round(p * 100)}%`
const fmt = (n) => Math.round(n).toLocaleString('en-US')

const weighted = (entries) => {
  const total = entries.reduce((sum, e) => sum + e.weight, 0)
  let roll = Math.random() * total
  for (const entry of entries) {
    roll -= entry.weight
    if (roll < 0) return entry
  }
  return entries[entries.length - 1]
}

const button = (label, text = label) => ({ label, text })

// ---------- 角色數值 ----------
const techBonus = (p, key) =>
  p.techniques.reduce((sum, name) => sum + (TECHNIQUES[name]?.[key] || 0), 0)

export const stats = (p) => {
  const base = baseStat(p.level)
  return {
    maxHp: Math.round(base * 10 * (1 + techBonus(p, 'hp'))),
    atk: Math.round(base * (1 + techBonus(p, 'atk'))),
    def: Math.round(base * 0.8 * (1 + techBonus(p, 'def'))),
    lifespan: LIFESPANS[realmIndex(p.level)],
    age: Math.floor(p.ageMonths / 12),
    need: expNeed(p.level),
  }
}

// 歷練：這個大境界擊敗了幾隻同境界以上的妖獸（舊存檔沒有這個欄位）
const trials = (p) => p.trials || 0
const trialsLeft = (p) => Math.max(0, TRIAL_NEED - trials(p))

const hasCalm = (p) => p.techniques.some((name) => TECHNIQUES[name].calm)

// 傷害公式：攻擊 × 攻擊 / (攻擊 + 防禦)，不同等級也不會出現負數
const damage = (atk, def) => Math.max(1, Math.round(((atk * atk) / (atk + def)) * rand(0.85, 1.15)))

const addItem = (p, name, count = 1) => {
  p.items[name] = (p.items[name] || 0) + count
  if (p.items[name] <= 0) delete p.items[name]
}

const itemList = (p) =>
  Object.entries(p.items)
    .map(([name, count]) => `${name}×${count}`)
    .join('、') || '空空如也'

export const statusLine = (p) => {
  const s = stats(p)
  return `❤️ ${fmt(p.hp)}/${fmt(s.maxHp)}｜✨ ${fmt(p.exp)}/${fmt(s.need)}｜💎 ${fmt(p.stones)}｜⏳ ${s.age}/${s.lifespan} 歲`
}

// ---------- 按鈕 ----------
const canBreakthrough = (p) => stageIndex(p.level) === STAGES.length - 1 && p.exp >= stats(p).need

const mainButtons = (p) => {
  const list = [button('🧘 修煉', '修煉'), button('🏯 閉關', '閉關'), button('⚔️ 探索', '探索'), button('🕯️ 秘境', '秘境')]
  if (canBreakthrough(p)) list.push(button(p.level === MAX_LEVEL ? '⚡ 渡天劫' : '⚡ 突破', '突破'))
  list.push(button('👤 狀態', '狀態'), button('🎒 背包', '背包'), button('🗺️ 地圖', '地圖'))
  if (LOCATIONS[p.location].shop) list.push(button('🏪 商店', '商店'))
  list.push(button('❓ 說明', '說明'))
  return list
}

const combatButtons = (p) => {
  const list = [button('⚔️ 攻擊', '攻擊'), button('🛡️ 防禦', '防禦')]
  if (p.items.回春丹) list.push(button(`💊 回春丹×${p.items.回春丹}`, '使用 回春丹'))
  list.push(button('🏃 逃跑', '逃跑'), button('👤 狀態', '狀態'))
  return list
}

const buttonsFor = (p) => {
  if (p.phase === 'dead' || p.phase === 'ascended') return [button('🔄 重新開始', '重新開始')]
  if (p.combat) return combatButtons(p)
  if (p.dungeon) return dungeonButtons(p)
  return mainButtons(p)
}

const result = (p, fields) => ({
  facts: [],
  notes: [],
  narrate: null,
  card: null,
  buttons: buttonsFor(p),
  ...fields,
})

// ---------- 建立角色 ----------
const SURNAMES = ['李', '林', '蕭', '韓', '葉', '沈', '陸', '顧', '白', '秦', '楚', '雲', '慕容', '上官']
const GIVEN = ['無衣', '長生', '青玄', '玄機', '清風', '寒川', '若虛', '星河', '問道', '扶搖', '孤鴻']
const randomName = () => pick(SURNAMES) + pick(GIVEN)

const rollRoot = () => {
  const grade = weighted(ROOT_GRADES)
  const elements = grade.special
    ? [pick(SPECIAL_ELEMENTS)]
    : [...ELEMENTS].sort(() => Math.random() - 0.5).slice(0, grade.count)
  return { grade: grade.grade, speed: grade.speed, elements }
}

const rootText = (root) => `${root.elements.join('')}・${root.grade}（修煉速度 ×${root.speed}）`

export const newPlayer = (id) => ({
  id,
  phase: 'naming',
  name: '',
  root: null,
  rerolls: 3,
  level: 0,
  exp: 0,
  hp: 100,
  mind: 70,
  luck: randInt(3, 7),
  stones: 50,
  ageMonths: 16 * 12,
  location: START_LOCATION,
  items: { 回春丹: 3 },
  techniques: [],
  combat: null,
  kills: 0,
  trials: 0,
  lastScene: '',
  confirmReset: false,
  createdAt: new Date().toISOString(),
})

const welcome = (p) =>
  result(p, {
    title: `${GAME_TITLE}・踏上仙途`,
    facts: [
      '天地有靈，凡人可修仙。你本是青雲村一介凡人，今日偶遇一位遊方道人，說你身具靈根。',
      '請輸入你的道號（1～8 字），或按下方按鈕隨機取名。',
    ],
    buttons: [button('🎲 隨機道號', '隨機道號')],
  })

const showRoot = (p) =>
  result(p, {
    title: '測靈根',
    facts: [`道人取出測靈石，石上光芒流轉——${p.name}，你的靈根是：${rootText(p.root)}。`],
    notes: [
      `氣運：${p.luck}/10`,
      p.rerolls > 0 ? `不滿意可以重擲（剩 ${p.rerolls} 次）。` : '重擲次數已用完。',
    ],
    buttons: [
      button('✅ 踏入仙途', '踏入仙途'),
      ...(p.rerolls > 0 ? [button(`🎲 重擲（${p.rerolls}）`, '重擲靈根')] : []),
    ],
  })

const handleSetup = (p, text) => {
  if (p.phase === 'naming') {
    if (!p.welcomed) {
      p.welcomed = true
      return welcome(p)
    }
    if (RESERVED.has(text)) return welcome(p)
    const name = text === '隨機道號' ? randomName() : text.replace(/\s+/g, '')
    if (!name || [...name].length > 8) {
      return result(p, {
        title: '取名',
        facts: ['道號請在 1～8 字之間。'],
        buttons: [button('🎲 隨機道號', '隨機道號')],
      })
    }
    p.name = name
    p.root = rollRoot()
    p.phase = 'rolling'
    return showRoot(p)
  }

  // rolling
  if (text === '重擲靈根' && p.rerolls > 0) {
    p.rerolls -= 1
    p.root = rollRoot()
    p.luck = randInt(3, 7)
    return showRoot(p)
  }
  if (text === '踏入仙途') {
    p.phase = 'playing'
    return result(p, {
      title: '踏入仙途',
      facts: [
        `${p.name}拜別家人，隨道人學了最粗淺的吐納法門，從此踏上修仙之路。`,
        `你身懷${p.root.elements.join('')}${p.root.grade}，如今是${realmName(p.level)}，身在${p.location}。`,
        `臨行前，道人留下 ${p.stones} 枚靈石與三顆回春丹。`,
      ],
      notes: [statusLine(p), '輸入「說明」可查看所有指令。'],
      narrate: 'scene',
    })
  }
  return showRoot(p)
}

// ---------- 時間與死亡 ----------
const die = (p, reason, facts) => {
  p.phase = 'dead'
  p.combat = null
  p.deathReason = reason
  const s = stats(p)
  facts.push(`${p.name}${reason}，享年 ${s.age} 歲，止步於${realmName(p.level)}。`)
  return facts
}

// 時間流逝；壽元耗盡回傳 true
const passTime = (p, months, facts, notes) => {
  p.ageMonths += months
  const s = stats(p)
  if (s.age >= s.lifespan) {
    die(p, '壽元耗盡，坐化於洞府之中', facts)
    return true
  }
  if (s.lifespan - s.age <= 10) notes.push(`⚠️ 壽元只剩 ${s.lifespan - s.age} 年，盡快突破大境界！`)
  return false
}

// 修為滿了自動晉升小境界；大境界要靠「突破」
const levelUp = (p, facts, notes) => {
  while (p.exp >= expNeed(p.level) && stageIndex(p.level) < STAGES.length - 1) {
    p.exp -= expNeed(p.level)
    p.level += 1
    p.hp = stats(p).maxHp
    facts.push(`修為水到渠成，晉升至${realmName(p.level)}。`)
    notes.push(`🎉 晉升 ${realmName(p.level)}！`)
  }
  if (stageIndex(p.level) === STAGES.length - 1 && p.exp >= expNeed(p.level)) {
    p.exp = expNeed(p.level)
    notes.push(
      p.level === MAX_LEVEL
        ? '⚡ 已達渡劫圓滿，可以「突破」渡天劫，飛升仙界！'
        : `⚡ 已達${realmName(p.level)}，可以嘗試「突破」至${REALMS[realmIndex(p.level) + 1]}。`,
    )
    if (trialsLeft(p)) notes.push(`⚔️ 但歷練不足：還要擊敗 ${trialsLeft(p)} 隻同境界以上的妖獸才能突破。`)
  }
}

// ---------- 修煉 ----------
const cultivateGain = (p, min, max) =>
  Math.round(expNeed(p.level) * rand(min, max) * p.root.speed * (1 + techBonus(p, 'cultivate')))

// 已到瓶頸：修為不再增加，但可以療傷、穩固心境（突破前把狀態養好）
const steady = (p, long, notes = []) => {
  const facts = []
  const s = stats(p)
  const heal = long ? s.maxHp - p.hp : Math.min(s.maxHp - p.hp, Math.round(s.maxHp * 0.3))
  const calm = long ? 15 : 5
  p.hp += heal
  p.mind = Math.min(100, p.mind + calm)
  facts.push(
    `你的修為已至瓶頸，再難寸進。你在${p.location}${long ? '閉關三年' : '靜坐半年'}，穩固根基、調養傷勢，為突破做準備。`,
  )
  notes.push(
    `❤️ 生命 +${fmt(heal)}　🧠 心境 +${calm}`,
    trialsLeft(p)
      ? `⚔️ 歷練不足：還要擊敗 ${trialsLeft(p)} 隻同境界以上的妖獸，閉門造車突破不了。`
      : '⚡ 準備好了就「突破」吧！',
  )
  if (passTime(p, long ? TIME_COST.seclusion : TIME_COST.cultivate, facts, notes)) {
    return deathResult(p, facts)
  }
  notes.push(statusLine(p))
  return result(p, { title: long ? '閉關養傷' : '穩固根基', facts, notes, narrate: 'scene' })
}

const cultivate = (p) => {
  const facts = []
  const notes = []
  const s = stats(p)
  if (canBreakthrough(p)) return steady(p, false)

  if (p.mind < 30 && !hasCalm(p) && chance(0.25)) {
    const loss = Math.round(s.maxHp * 0.2)
    p.hp = Math.max(1, p.hp - loss)
    p.mind = Math.min(100, p.mind + 10)
    facts.push(
      `你在${p.location}盤膝修煉，卻心浮氣躁、雜念叢生，靈氣在經脈中亂竄，險些走火入魔，噴出一口鮮血。`,
    )
    notes.push(`🩸 走火入魔！生命 -${fmt(loss)}，心境回穩 +10`)
  } else {
    const gain = cultivateGain(p, 0.2, 0.3)
    const calm = hasCalm(p) ? 6 : 3
    p.exp += gain
    p.mind = Math.min(100, p.mind + calm)
    p.hp = Math.min(s.maxHp, p.hp + Math.round(s.maxHp * 0.2))
    facts.push(
      `你在${p.location}盤膝修煉半年，以${p.root.elements.join('')}靈根引天地靈氣入體，周天運轉，修為有所精進。`,
    )
    notes.push(`✨ 修為 +${fmt(gain)}　🧠 心境 +${calm}`)
    levelUp(p, facts, notes)
  }
  if (passTime(p, TIME_COST.cultivate, facts, notes)) return deathResult(p, facts)
  notes.push(statusLine(p))
  return result(p, { title: '修煉', facts, notes, narrate: 'scene' })
}

const seclusion = (p) => {
  const facts = []
  const notes = []
  const cost = seclusionCost(p.level)
  if (p.stones < cost) {
    return result(p, {
      title: '閉關',
      facts: [
        `閉關三年要布陣聚靈，需要 ${fmt(cost)} 枚靈石，你只有 ${fmt(p.stones)} 枚。`,
        '去探索、斬妖、賣材料攢些靈石吧，或先用「修煉」慢慢積累。',
      ],
      notes: [statusLine(p)],
    })
  }
  p.stones -= cost
  notes.push(`💎 布陣聚靈耗費靈石 ${fmt(cost)}`)
  if (canBreakthrough(p)) return steady(p, true, notes)
  const gain = cultivateGain(p, 1.0, 1.4)
  p.exp += gain
  p.mind = Math.min(100, p.mind + 10)
  p.hp = stats(p).maxHp
  facts.push(`你在${p.location}尋了一處僻靜洞府，布下禁制，閉關三年，不問世事。出關時神完氣足。`)
  notes.push(`✨ 修為 +${fmt(gain)}　🧠 心境 +10　❤️ 生命全滿`)
  levelUp(p, facts, notes)
  if (passTime(p, TIME_COST.seclusion, facts, notes)) return deathResult(p, facts)
  notes.push(statusLine(p))
  return result(p, { title: '閉關三年', facts, notes, narrate: 'scene' })
}

const deathResult = (p, facts) =>
  result(p, {
    title: '身死道消',
    facts,
    notes: [`擊敗妖魔 ${p.kills} 隻。輸入「重新開始」轉世重修。`],
    narrate: 'scene',
  })

// ---------- 突破 ----------
const breakthrough = (p) => {
  const facts = []
  const notes = []
  const s = stats(p)
  if (!canBreakthrough(p)) {
    const msg =
      stageIndex(p.level) < STAGES.length - 1
        ? `小境界修為滿了會自動晉升；要到${REALMS[realmIndex(p.level)]}圓滿、修為全滿才能突破大境界。`
        : `修為尚未圓滿（${fmt(p.exp)}/${fmt(s.need)}），還不能突破。`
    return result(p, { title: '突破', facts: [msg], notes: [statusLine(p)] })
  }

  if (trialsLeft(p)) {
    return result(p, {
      title: '突破',
      facts: [
        `你閉目內視，瓶頸紋絲不動。閉門造車終究不行，還需要在生死之間磨礪道心：再擊敗 ${trialsLeft(p)} 隻同境界以上的妖獸。`,
      ],
      notes: [`⚔️ 歷練 ${trials(p)}/${TRIAL_NEED}（到對應境界的地圖「探索」）`, statusLine(p)],
    })
  }

  const usePill = (p.items.破境丹 || 0) > 0
  if (usePill) addItem(p, '破境丹', -1)

  if (p.level === MAX_LEVEL) return tribulation(p, usePill)

  const rate = clamp(
    BREAKTHROUGH_RATES[realmIndex(p.level)] +
      (usePill ? 0.2 : 0) +
      (p.mind - 50) / 200 +
      p.luck * 0.01,
    0.05,
    0.95,
  )
  const next = REALMS[realmIndex(p.level) + 1]
  if (usePill) facts.push('你服下一顆破境丹，藥力化開，經脈暖流湧動。')
  notes.push(`🎲 突破成功率 ${pct(rate)}${usePill ? '（已服破境丹）' : ''}`)

  if (chance(rate)) {
    p.level += 1
    p.exp = 0
    p.trials = 0
    p.hp = stats(p).maxHp
    facts.push(`你衝擊${next}瓶頸，天地靈氣倒灌而入，終於一舉突破，成為${next}修士！壽元大增。`)
    notes.push(`🎉 突破成功！晉升 ${realmName(p.level)}，壽元上限 ${stats(p).lifespan} 歲`)
    notes.push(statusLine(p))
    return result(p, { title: `突破${next}`, facts, notes, narrate: 'scene' })
  }

  const expLoss = Math.round(s.need * 0.3)
  const hpLoss = Math.round(s.maxHp * 0.35)
  p.exp = Math.max(0, p.exp - expLoss)
  p.hp -= hpLoss
  p.mind = Math.max(0, p.mind - 15)
  facts.push(`你衝擊${next}瓶頸失敗，靈氣反噬，經脈受創。`)
  if (p.hp <= 0) {
    die(p, '突破失敗、經脈寸斷而亡', facts)
    return deathResult(p, facts)
  }
  notes.push(`💥 突破失敗！修為 -${fmt(expLoss)}　生命 -${fmt(hpLoss)}　心境 -15`)
  notes.push(statusLine(p))
  return result(p, { title: '突破失敗', facts, notes, narrate: 'scene' })
}

// 渡天劫：三波雷劫，扛住就飛升
const tribulation = (p, usePill) => {
  const facts = ['你立於天劫之地，九天之上劫雲翻湧，紫色雷霆如龍蛇遊走。']
  const notes = []
  const s = stats(p)
  if (usePill) facts.push('你服下破境丹護住心脈。')
  const names = ['第一重天雷', '第二重地火', '第三重心魔劫']
  for (const name of names) {
    let hit = s.maxHp * rand(0.25, 0.4) * (usePill ? 0.7 : 1) * (p.mind < 50 ? 1.2 : 1)
    hit = Math.round(hit)
    p.hp -= hit
    notes.push(`⚡ ${name}：生命 -${fmt(hit)}`)
    if (p.hp <= 0) {
      facts.push(`${name}落下，你終究沒能扛住。`)
      die(p, '渡劫失敗，灰飛煙滅', facts)
      return result(p, { title: '渡劫失敗', facts, notes, narrate: 'scene' })
    }
    facts.push(`${name}轟然落下，你咬牙硬抗下來。`)
  }
  p.phase = 'ascended'
  facts.push(`三重天劫過後，仙光自天而降，接引${p.name}飛升仙界。你，成仙了。`)
  notes.push(`🌟 飛升成功！歷時 ${s.age - 16} 年，擊敗妖魔 ${p.kills} 隻。`)
  return result(p, { title: '飛升仙界', facts, notes, narrate: 'scene' })
}

// ---------- 探索 ----------
const startCombat = (p, facts) => {
  const loc = LOCATIONS[p.location]
  // 敵人等級圍繞玩家浮動 ±2，但不超出此地的等級範圍：越級去高階地圖才會真的危險
  const level = clamp(p.level + randInt(-2, 2), ...loc.levels)
  const base = baseStat(level)
  p.combat = {
    name: pick(loc.enemies),
    level,
    hp: Math.round(base * 2.5),
    maxHp: Math.round(base * 2.5),
    atk: Math.round(base * 0.9),
    def: Math.round(base * 0.6),
  }
  const c = p.combat
  const danger = level - p.level
  facts.push(`你在${p.location}遇到了${c.name}（${realmName(level)}），它擋住了你的去路，殺氣騰騰。`)
  const notes = [`👹 ${c.name}　${realmName(level)}　生命 ${fmt(c.hp)}`]
  if (danger >= 3) notes.push('⚠️ 對方境界遠高於你，十分兇險，可考慮逃跑！')
  notes.push(statusLine(p))
  return result(p, { title: '遭遇強敵', facts, notes, narrate: 'scene' })
}

const fortune = (p, facts, notes) => {
  const missing = Object.keys(TECHNIQUES).filter((name) => !p.techniques.includes(name))
  const roll = weighted([
    { key: 'cave', weight: missing.length ? 4 : 0 },
    { key: 'spring', weight: 3 },
    { key: 'elder', weight: p.luck < 10 ? 2 : 0 },
    { key: 'pills', weight: 3 },
  ])
  const s = stats(p)
  if (roll.key === 'cave') {
    const tech = pick(missing)
    p.techniques.push(tech)
    facts.push(`你誤入一處前輩坐化的洞府，在石台上找到一卷玉簡，正是功法《${tech}》。`)
    notes.push(`📜 習得功法《${tech}》：${TECHNIQUES[tech].desc}`)
  } else if (roll.key === 'spring') {
    const gain = Math.round(s.need * 0.5)
    p.exp += gain
    p.hp = s.maxHp
    facts.push('你在山腹中發現一眼靈泉，泉水靈氣氤氳，你浸泡其中，傷勢盡復、修為大進。')
    notes.push(`✨ 修為 +${fmt(gain)}　❤️ 生命全滿`)
    levelUp(p, facts, notes)
  } else if (roll.key === 'elder') {
    p.luck += 1
    facts.push('一位白髮老者與你擦肩而過，笑著在你額頭一點，便消失無蹤。你只覺冥冥之中多了幾分天眷。')
    notes.push(`🍀 氣運 +1（${p.luck}/10）`)
  } else {
    const pill = pick(['聚氣丹', '破境丹', '清心丹'])
    const count = pill === '破境丹' ? 1 : 2
    addItem(p, pill, count)
    facts.push(`你在一座廢棄丹房的爐灰中，翻出了${count}顆完好的${pill}。`)
    notes.push(`🎁 獲得 ${pill}×${count}`)
  }
}

const exploreSafe = (p, facts, notes) => {
  const roll = weighted([
    { key: 'bargain', weight: 3 },
    { key: 'rumor', weight: 3 },
    { key: 'thief', weight: 2 },
    { key: 'teahouse', weight: 3 },
  ])
  if (roll.key === 'bargain') {
    const pill = pick(['回春丹', '清心丹', '聚氣丹'])
    addItem(p, pill)
    facts.push(`你在坊市地攤上撿了個漏，用幾句好話換來一顆${pill}。`)
    notes.push(`🎁 獲得 ${pill}×1`)
  } else if (roll.key === 'rumor') {
    const place = pick(Object.keys(LOCATIONS).filter((name) => !LOCATIONS[name].safe))
    facts.push(`你在酒樓聽人議論，說${place}近日異寶出世，引得各路修士前往。`)
  } else if (roll.key === 'thief') {
    const lost = Math.min(p.stones, Math.round(p.stones * rand(0.05, 0.1)))
    p.stones -= lost
    facts.push('人潮擁擠，你回過神來，發現儲物袋被人動了手腳。')
    notes.push(`💸 被扒走靈石 ${fmt(lost)}`)
  } else {
    p.mind = Math.min(100, p.mind + 8)
    facts.push('你在茶樓聽說書人講上古仙人的故事，心有所感，道心更加澄明。')
    notes.push('🧠 心境 +8')
  }
}

const explore = (p) => {
  const facts = []
  const notes = []
  const loc = LOCATIONS[p.location]
  if (passTime(p, TIME_COST.explore, facts, notes)) return deathResult(p, facts)

  if (loc.safe) {
    exploreSafe(p, facts, notes)
    notes.push(statusLine(p))
    return result(p, { title: `探索・${p.location}`, facts, notes, narrate: 'scene' })
  }

  const s = stats(p)
  const roll = weighted([
    { key: 'fight', weight: 45 },
    { key: 'herb', weight: 15 },
    { key: 'stones', weight: 12 },
    { key: 'fortune', weight: 5 + p.luck },
    { key: 'trap', weight: 12 },
    { key: 'insight', weight: 8 },
  ])

  if (roll.key === 'fight') return startCombat(p, facts)

  if (roll.key === 'herb') {
    const count = randInt(1, 3)
    addItem(p, '靈草', count)
    facts.push(`你在${p.location}的崖壁縫隙裡，發現了幾株靈氣充盈的靈草。`)
    notes.push(`🌿 獲得 靈草×${count}`)
  } else if (roll.key === 'stones') {
    const found = Math.round(10 * 1.35 ** loc.levels[1] * rand(0.8, 1.5))
    p.stones += found
    facts.push(`你在一具不知名修士的遺骸旁，撿到一個儲物袋，裡面還有些靈石。`)
    notes.push(`💎 靈石 +${fmt(found)}`)
  } else if (roll.key === 'fortune') {
    fortune(p, facts, notes)
  } else if (roll.key === 'trap') {
    const loss = Math.min(p.hp - 1, Math.round(s.maxHp * rand(0.1, 0.2)))
    p.hp -= loss
    facts.push(`你一腳踩中前人留下的禁制陣法，被陣中劍氣所傷。`)
    notes.push(`🩸 生命 -${fmt(loss)}`)
  } else {
    const gain = Math.round(s.need * 0.1)
    p.exp += gain
    p.mind = Math.min(100, p.mind + 5)
    facts.push(`你看著${p.location}的景色出神，忽有所悟。`)
    notes.push(`✨ 修為 +${fmt(gain)}　🧠 心境 +5`)
    levelUp(p, facts, notes)
  }
  notes.push(statusLine(p))
  return result(p, { title: `探索・${p.location}`, facts, notes, narrate: 'scene' })
}

// ---------- 戰鬥 ----------
const enemyTurn = (p, facts, notes, guard) => {
  const c = p.combat
  const s = stats(p)
  let hit = damage(c.atk, s.def)
  if (guard) hit = Math.round(hit * 0.4)
  p.hp -= hit
  facts.push(`${c.name}反撲而來${guard ? '，被你的護體靈光擋下大半' : ''}，你受到 ${fmt(hit)} 點傷害。`)
  notes.push(`🩸 你受到 ${fmt(hit)} 傷害`)
  if (p.hp <= 0) {
    die(p, `死於${c.name}之手`, facts)
    return true
  }
  return false
}

const combatStatus = (p) => {
  const c = p.combat
  return `👹 ${c.name} ${fmt(Math.max(0, c.hp))}/${fmt(c.maxHp)}　❤️ 你 ${fmt(p.hp)}/${fmt(stats(p).maxHp)}`
}

const winCombat = (p, facts, notes) => {
  const c = p.combat
  const exp = Math.round(expNeed(c.level) * 0.15)
  const stones = Math.round(6 * 1.35 ** c.level * rand(0.8, 1.2))
  p.exp += exp
  p.stones += stones
  p.kills += 1
  // 同境界以上（不低於本大境界前期）才算歷練
  if (c.level >= realmIndex(p.level) * STAGES.length && trialsLeft(p)) {
    p.trials = trials(p) + 1
    notes.push(`⚔️ 歷練 ${trials(p)}/${TRIAL_NEED}`)
  }
  p.mind = Math.max(0, p.mind - 1)
  facts.push(`${c.name}倒地不起，你取得了勝利。`)
  notes.push(`🏆 擊敗 ${c.name}！修為 +${fmt(exp)}　靈石 +${fmt(stones)}`)
  if (chance(0.5)) {
    const drop = dropFor(c.level)
    addItem(p, drop)
    notes.push(`🎁 掉落 ${drop}×1`)
  }
  p.combat = null
  levelUp(p, facts, notes)
  notes.push(statusLine(p))
}

const combatAction = (p, text) => {
  const c = p.combat
  const s = stats(p)
  const facts = []
  const notes = []

  if (text === '攻擊') {
    const crit = chance(0.03 + p.luck * 0.02)
    let hit = damage(s.atk, c.def)
    if (crit) hit = Math.round(hit * 1.6)
    c.hp -= hit
    facts.push(`你${crit ? '抓住破綻，全力一擊' : '出手攻擊'}，對${c.name}造成 ${fmt(hit)} 點傷害。`)
    notes.push(`⚔️ 造成 ${fmt(hit)} 傷害${crit ? '（暴擊！）' : ''}`)
    if (c.hp <= 0) {
      winCombat(p, facts, notes)
      return result(p, { title: '戰鬥勝利', facts, notes, narrate: 'scene' })
    }
    if (enemyTurn(p, facts, notes, false)) return deathResult(p, facts)
  } else if (text === '防禦') {
    const heal = Math.round(s.maxHp * 0.08)
    p.hp = Math.min(s.maxHp, p.hp + heal)
    facts.push(`你運起護體靈光，同時調息回氣。`)
    notes.push(`🛡️ 防禦姿態，生命 +${fmt(heal)}`)
    if (enemyTurn(p, facts, notes, true)) return deathResult(p, facts)
  } else if (text === '逃跑') {
    const rate = clamp(0.5 + p.luck * 0.03 + techBonus(p, 'escape'), 0.1, 0.95)
    if (chance(rate)) {
      facts.push(`你虛晃一招，轉身遁走，${c.name}追之不及。`)
      notes.push(`🏃 逃跑成功（成功率 ${pct(rate)}）`)
      p.combat = null
      notes.push(statusLine(p))
      return result(p, { title: '脫身', facts, notes, narrate: 'scene' })
    }
    facts.push(`你想要逃走，卻被${c.name}攔了下來。`)
    notes.push(`🏃 逃跑失敗（成功率 ${pct(rate)}）`)
    if (enemyTurn(p, facts, notes, false)) return deathResult(p, facts)
  } else {
    return result(p, {
      title: '戰鬥中',
      facts: [`${c.name}虎視眈眈，容不得你分心！請選擇攻擊、防禦、服藥或逃跑。`],
      notes: [combatStatus(p)],
    })
  }
  notes.push(combatStatus(p))
  return result(p, { title: `激戰・${c.name}`, facts, notes, narrate: 'scene' })
}

// ---------- 秘境（跑團模式） ----------
// p.dungeon = { scene, wins, rested }；舊存檔沒有這個欄位，視為不在秘境中
const ATTR_ICONS = { 根骨: '💪', 身法: '💨', 悟性: '📖', 神識: '👁️', 道心: '🪷', 機緣: '🍀' }

const dungeonButtons = (p) => {
  const list = DUNGEON.scenes[p.dungeon.scene].choices.map((c) =>
    button(`${ATTR_ICONS[c.attr]} ${c.text}（${c.attr} ${pct(successRate(p, c))}）`, c.text),
  )
  if (!p.dungeon.rested) list.push(button('🫧 調息', '調息'))
  if (p.items.回春丹) list.push(button(`💊 回春丹×${p.items.回春丹}`, '使用 回春丹'))
  list.push(button('🚪 退出秘境', '退出秘境'), button('👤 狀態', '狀態'))
  return list
}

// p.chestRealm = 最後一次開玉匣時的大境界
const chestOpened = (p) => p.chestRealm === realmIndex(p.level)

const sceneNote = (p) => {
  const scene = DUNGEON.scenes[p.dungeon.scene]
  return `📍 第 ${p.dungeon.scene + 1}/${DUNGEON.scenes.length} 幕「${scene.title}」：${scene.desc}`
}

const sceneText = (p) => `${DUNGEON.name}：${DUNGEON.intro}主角是一名${p.cls || '散修'}。`

// 第一次進秘境先選職業，選定後到轉世前都不能改
const chooseClassPrompt = (p) =>
  result(p, {
    title: '擇道',
    facts: [
      '踏入秘境之前，先想清楚你走的是哪一條道。選定之後，此生不可更改。',
      '',
      ...Object.entries(CLASSES).map(([name, c]) => {
        const bonus = Object.entries(c.bonus).map(([attr, n]) => `${attr} ${signed(n)}`)
        return `${c.icon} ${name}：${c.desc}（${bonus.join('、')}）`
      }),
    ],
    buttons: [
      ...Object.entries(CLASSES).map(([name, c]) => button(`${c.icon} ${name}`, name)),
      button('取消', '狀態'),
    ],
  })

const chooseClass = (p, name) => {
  if (p.cls) return result(p, { title: '擇道', facts: [`你已是${p.cls}，道途既定，不可更改。`] })
  p.cls = name
  return result(p, {
    title: '擇道',
    facts: [`你選擇了${name}之道。${CLASSES[name].desc}。`],
    notes: [`📊 屬性：${attrText(p)}`, '再按一次「秘境」即可出發。'],
  })
}

const enterDungeon = (p) => {
  if (!p.cls) return chooseClassPrompt(p)
  const cost = seclusionCost(p.level)
  const s = stats(p)
  if (p.stones < cost) {
    return result(p, {
      title: DUNGEON.name,
      facts: [`開啟洞府禁制需要 ${fmt(cost)} 枚靈石，你只有 ${fmt(p.stones)} 枚。`],
      notes: [statusLine(p)],
    })
  }
  if (p.hp < s.maxHp * ENTRY_MIN_HP) {
    return result(p, {
      title: DUNGEON.name,
      facts: ['你傷勢太重，此時闖秘境無異於送死。先修煉或服藥療傷吧。'],
      notes: [statusLine(p)],
    })
  }
  const facts = [DUNGEON.intro]
  const notes = [`💎 開啟禁制耗費靈石 ${fmt(cost)}`]
  p.stones -= cost
  if (passTime(p, DUNGEON_MONTHS, facts, notes)) return deathResult(p, facts)
  p.dungeon = { scene: 0, wins: 0, rested: false }
  if (chestOpened(p)) notes.push('🔒 本境界已開過玉匣，這趟只有沿途的修為和靈石。')
  notes.push(sceneNote(p), '按按鈕選擇行動，百分比是成功率。', statusLine(p))
  return result(p, { title: DUNGEON.name, facts, notes, narrate: 'scene', scene: sceneText(p) })
}

// 秘境結束：走完全程而且成功夠多次，才打得開玉匣
const finishDungeon = (p, facts, notes) => {
  const { wins } = p.dungeon
  p.dungeon = null
  if (chestOpened(p)) {
    facts.push(`玉匣空空如也，${REALMS[realmIndex(p.level)]}期的機緣你已取走了。`)
  } else if (wins >= TREASURE_NEED) {
    p.chestRealm = realmIndex(p.level)
    const missing = Object.keys(TECHNIQUES).filter((name) => !p.techniques.includes(name))
    if (missing.length) {
      const tech = pick(missing)
      p.techniques.push(tech)
      facts.push(`玉匣開啟，其中靜靜躺著功法《${tech}》。`)
      notes.push(`📜 習得功法《${tech}》：${TECHNIQUES[tech].desc}`)
    } else {
      addItem(p, '破境丹')
      facts.push('玉匣開啟，一顆破境丹滾落掌心。')
      notes.push('🎁 獲得 破境丹×1')
    }
  } else {
    facts.push('玉匣上的禁制認定你機緣未到，任你如何施為都打不開。')
  }
  facts.push(DUNGEON.outro)
  notes.push(`🏁 通關！檢定成功 ${wins}/${DUNGEON.scenes.length} 次`)
}

const resolveChoice = (p, choice) => {
  const s = stats(p)
  const roll = rollCheck(p, choice)
  const facts = [roll.success ? choice.ok : choice.fail]
  const verdict = roll.critical ? '大成功！' : roll.fumble ? '大失敗！' : roll.success ? '成功' : '失敗'
  const notes = [`🎲 ${choice.attr}檢定 ${roll.die}${signed(roll.mod)} 對 ${roll.dc}：${verdict}`]

  if (roll.success) {
    const times = roll.critical ? 2 : 1
    const exp = Math.round(s.need * 0.08) * times
    const stones = Math.round(seclusionCost(p.level) * 0.25) * times
    p.dungeon.wins += 1
    p.exp += exp
    p.stones += stones
    notes.push(`✨ 修為 +${fmt(exp)}　💎 靈石 +${fmt(stones)}`)
    levelUp(p, facts, notes)
  } else {
    const loss = Math.round(s.maxHp * FAIL_DAMAGE * (roll.fumble ? 2 : 1))
    notes.push(`🩸 生命 -${fmt(loss)}`)
    p.hp -= loss
    // 秘境不會致死：撐不住就被禁制送出洞府
    if (p.hp <= 0) {
      p.hp = 1
      p.dungeon = null
      facts.push('你傷重不支，懷中護身符燃起，將你送出了洞府。')
      notes.push(statusLine(p))
      return result(p, { title: '重傷脫出', facts, notes, narrate: 'scene', scene: sceneText(p) })
    }
  }

  p.dungeon.scene += 1
  if (p.dungeon.scene >= DUNGEON.scenes.length) finishDungeon(p, facts, notes)
  else notes.push(sceneNote(p))
  notes.push(statusLine(p))
  return result(p, {
    title: p.dungeon ? DUNGEON.name : '秘境通關',
    facts,
    notes,
    narrate: 'scene',
    scene: sceneText(p),
  })
}

const dungeonAction = (p, text) => {
  const choice = DUNGEON.scenes[p.dungeon.scene].choices.find((c) => c.text === text)
  if (choice) return resolveChoice(p, choice)

  if (text === '調息') {
    if (p.dungeon.rested) return result(p, { title: DUNGEON.name, facts: ['這趟秘境已經調息過了。'] })
    const heal = Math.min(stats(p).maxHp - p.hp, Math.round(stats(p).maxHp * 0.3))
    p.hp += heal
    p.dungeon.rested = true
    return result(p, {
      title: '調息',
      facts: ['你尋了個角落盤膝調息，氣血漸復。'],
      notes: [`❤️ 生命 +${fmt(heal)}`, sceneNote(p), statusLine(p)],
    })
  }
  if (text === '退出秘境') {
    p.dungeon = null
    return result(p, {
      title: '退出秘境',
      facts: ['你見好就收，沿原路退出了洞府。沿途所得仍在，深處的玉匣只能留給有緣人了。'],
      notes: [statusLine(p)],
    })
  }
  return result(p, {
    title: DUNGEON.name,
    facts: ['你身在秘境之中，請用下方按鈕選擇行動，或「退出秘境」。'],
    notes: [sceneNote(p)],
  })
}

// ---------- 物品 ----------
const useItem = (p, name) => {
  const item = ITEMS[name]
  if (!item) return result(p, { title: '背包', facts: [`沒有「${name}」這種東西。`] })
  if (!p.items[name]) return result(p, { title: '背包', facts: [`你身上沒有${name}。`] })
  if (!item.use) {
    return result(p, {
      title: '背包',
      facts: [`${name}無法直接使用。${name === '破境丹' ? '突破時會自動服用。' : '可以到商店賣掉。'}`],
    })
  }

  const s = stats(p)
  const facts = []
  const notes = []
  addItem(p, name, -1)
  if (item.use === 'heal') {
    const heal = Math.min(s.maxHp - p.hp, Math.round(s.maxHp * 0.4))
    p.hp += heal
    facts.push('你服下一顆回春丹，藥力化作暖流，傷勢迅速癒合。')
    notes.push(`💊 生命 +${fmt(heal)}`)
  } else if (item.use === 'exp') {
    if (canBreakthrough(p)) {
      addItem(p, name, 1)
      return result(p, { title: '背包', facts: ['你已在瓶頸，服下聚氣丹也是浪費，先嘗試突破吧。'] })
    }
    const gain = Math.round(s.need * 0.3)
    p.exp += gain
    facts.push('你服下聚氣丹，丹田中靈氣翻湧，修為暴漲。')
    notes.push(`✨ 修為 +${fmt(gain)}`)
    levelUp(p, facts, notes)
  } else if (item.use === 'mind') {
    p.mind = Math.min(100, p.mind + 25)
    facts.push('你服下清心丹，一股清涼直透識海，心中雜念一掃而空。')
    notes.push(`🧠 心境 +25（${p.mind}/100）`)
  }

  if (p.combat) {
    if (enemyTurn(p, facts, notes, false)) return deathResult(p, facts)
    notes.push(combatStatus(p))
    return result(p, { title: `激戰・${p.combat.name}`, facts, notes, narrate: 'scene' })
  }
  notes.push(statusLine(p))
  return result(p, { title: `服用${name}`, facts, notes })
}

const bag = (p) => {
  const usable = Object.keys(p.items).filter((name) => ITEMS[name]?.use)
  return result(p, {
    title: '背包',
    facts: [
      `💎 靈石：${fmt(p.stones)}`,
      `🎒 物品：${itemList(p)}`,
      `📜 功法：${p.techniques.map((t) => `《${t}》`).join('') || '無'}`,
    ],
    buttons: [
      ...usable.map((name) => button(`使用 ${name}`)),
      ...buttonsFor(p).slice(0, 13 - usable.length),
    ].slice(0, 13),
  })
}

// ---------- 地圖 ----------
const showMap = (p) => {
  const lines = Object.entries(LOCATIONS).map(([name, loc]) => {
    const here = name === p.location ? '📍' : '・'
    const level = loc.safe ? '安全' : `建議 ${realmName(loc.levels[0])}+`
    return `${here}${name}（${level}${loc.shop ? '・有商店' : ''}）`
  })
  return result(p, {
    title: '地圖',
    facts: [`你目前在${p.location}：${LOCATIONS[p.location].desc}`, '', ...lines],
    buttons: Object.keys(LOCATIONS)
      .filter((name) => name !== p.location)
      .map((name) => button(`前往 ${name}`)),
  })
}

const travel = (p, place) => {
  if (!LOCATIONS[place]) return showMap(p)
  if (place === p.location) return result(p, { title: '地圖', facts: [`你已經在${place}了。`] })
  const facts = []
  const notes = []
  p.location = place
  facts.push(`你${p.level >= 4 ? '御劍而行' : '翻山越嶺'}，來到了${place}。${LOCATIONS[place].desc}`)
  if (!LOCATIONS[place].safe && LOCATIONS[place].levels[0] > p.level + 2) {
    notes.push('⚠️ 此地妖物遠強於你，小心行事！')
  }
  if (passTime(p, TIME_COST.travel, facts, notes)) return deathResult(p, facts)
  notes.push(statusLine(p))
  return result(p, { title: `抵達${place}`, facts, notes, narrate: 'scene' })
}

// ---------- 商店 ----------
const shop = (p) => {
  const list = LOCATIONS[p.location].shop
  if (!list) return result(p, { title: '商店', facts: ['這裡沒有商店。青雲村和天元城有。'] })
  return result(p, {
    title: `${p.location}・商店`,
    facts: [
      `💎 你的靈石：${fmt(p.stones)}`,
      '',
      ...list.map((name) => `・${name} ${ITEMS[name].price} 靈石｜${ITEMS[name].desc}`),
      '',
      '輸入「買 回春丹 3」購買，「賣 獸核 全部」出售材料。',
    ],
    buttons: [
      ...list.map((name) => button(`買 ${name}`)),
      ...Object.keys(p.items)
        .filter((name) => !ITEMS[name]?.use && name !== '破境丹')
        .map((name) => button(`賣 ${name} 全部`)),
      button('🎒 背包', '背包'),
    ].slice(0, 13),
  })
}

const parseCount = (raw, max) => {
  if (raw === '全部') return max
  const n = Number.parseInt(raw || '1', 10)
  return Number.isFinite(n) && n > 0 ? n : 1
}

const buy = (p, name, rawCount) => {
  const list = LOCATIONS[p.location].shop
  if (!list) return result(p, { title: '商店', facts: ['這裡沒有商店。'] })
  if (!list.includes(name)) return shop(p)
  const price = ITEMS[name].price
  // 「全部」= 買到靈石用完；一顆都買不起時仍以 1 顆計算，提示才會顯示正確價格
  const count = parseCount(rawCount, Math.max(1, Math.floor(p.stones / price)))
  const cost = price * count
  if (count <= 0 || cost > p.stones) {
    return result(p, { title: '商店', facts: [`靈石不夠，${name}×${count} 要 ${fmt(cost)} 靈石。`] })
  }
  p.stones -= cost
  addItem(p, name, count)
  return result(p, {
    title: '商店',
    facts: [`你花了 ${fmt(cost)} 靈石，買下 ${name}×${count}。`],
    notes: [statusLine(p)],
    buttons: shop(p).buttons,
  })
}

const sell = (p, name, rawCount) => {
  if (!LOCATIONS[p.location].shop) return result(p, { title: '商店', facts: ['這裡沒有商店。'] })
  if (!ITEMS[name] || !p.items[name]) return result(p, { title: '商店', facts: [`你身上沒有${name}。`] })
  const count = Math.min(p.items[name], parseCount(rawCount, p.items[name]))
  const gain = ITEMS[name].sell * count
  addItem(p, name, -count)
  p.stones += gain
  return result(p, {
    title: '商店',
    facts: [`你賣出 ${name}×${count}，得到 ${fmt(gain)} 靈石。`],
    notes: [statusLine(p)],
    buttons: shop(p).buttons,
  })
}

// ---------- 說明 ----------
const HELP = [
  '🧘 修煉：花半年吐納，增加修為、恢復少許生命',
  '🏯 閉關：花三年並消耗靈石，大量修為、生命全滿',
  '⚔️ 探索：在當地尋找機緣，也可能遇到妖獸',
  `⚡ 突破：大境界圓滿、且歷練滿 ${TRIAL_NEED} 隻同境界以上妖獸後，衝擊下一境界`,
  '🗺️ 地圖 / 前往 地名：移動到其他區域',
  '🏪 商店 / 買 物品 數量 / 賣 物品 全部',
  '🕯️ 秘境：花一年與靈石闖古修洞府，擲 d20 檢定；可調息一次，或隨時「退出秘境」',
  '🎒 背包 / 使用 物品',
  '👤 狀態：查看角色面板',
  '🔄 重新開始：放棄這一世，重新投胎',
  '',
  '其他文字會當成你的自由行動，由天道（AI）描寫結果，例如「向路過的老道打聽消息」。',
  `境界：${REALMS.join(' → ')} → 飛升，每個境界分前期、中期、後期、圓滿。壽元耗盡會坐化，要把握時間！`,
]

// ---------- 指令分派 ----------
const ALIASES = {
  盤膝修煉: '修煉',
  打坐: '修煉',
  修炼: '修煉',
  四處探索: '探索',
  查看背包: '背包',
  查看狀態: '狀態',
  我的: '狀態',
  help: '說明',
  幫助: '說明',
  '?': '說明',
  '？': '說明',
  渡天劫: '突破',
  渡劫: '突破',
  開始: '狀態',
  取消: '狀態',
}

// 取名時不能用的字（都是指令）
const RESERVED = new Set([
  ...Object.values(ALIASES),
  ...['修煉', '閉關', '探索', '突破', '背包', '地圖', '商店', '攻擊', '防禦', '逃跑', '重擲靈根', '踏入仙途', '秘境', '調息', '退出秘境', ...Object.keys(CLASSES)],
])

export const handle = (p, input) => {
  const raw = input.trim()
  const text = ALIASES[raw.toLowerCase()] || ALIASES[raw] || raw

  // 重新開始（需要確認，死亡或飛升後直接重來）
  if (text === '重新開始' || text === '確認重來') {
    if (p.phase === 'dead' || p.phase === 'ascended' || text === '確認重來' || p.phase !== 'playing') {
      const fresh = newPlayer(p.id)
      Object.keys(p).forEach((key) => delete p[key])
      Object.assign(p, fresh)
      return handleSetup(p, '')
    }
    return result(p, {
      title: '重新開始',
      facts: ['真的要捨棄這一世的修為，轉世重修嗎？'],
      buttons: [button('確認重來'), button('取消', '狀態')],
    })
  }

  if (p.phase === 'naming' || p.phase === 'rolling') return handleSetup(p, text)

  if (p.phase === 'dead' || p.phase === 'ascended') {
    return result(p, {
      title: p.phase === 'dead' ? '身死道消' : '已飛升',
      facts: [
        p.phase === 'dead'
          ? `${p.name}已經${p.deathReason}。`
          : `${p.name}已飛升仙界，凡間只留下傳說。`,
      ],
      notes: ['輸入「重新開始」開啟新的一世。'],
    })
  }

  if (text === '狀態') return result(p, { title: '狀態', facts: [], card: 'status' })
  if (text === '說明') return result(p, { title: `${GAME_TITLE}・說明`, facts: HELP })
  if (text === '背包') return bag(p)

  const useMatch = text.match(/^(?:使用|服用|吃)\s*(\S+)$/)
  if (useMatch) return useItem(p, useMatch[1])

  if (p.combat) return combatAction(p, text)
  if (p.dungeon) return dungeonAction(p, text)
  if (text === '秘境') return enterDungeon(p)
  if (Object.hasOwn(CLASSES, text)) return chooseClass(p, text)
  if (['攻擊', '防禦', '逃跑'].includes(text)) {
    return result(p, { title: '四下無敵', facts: ['附近沒有敵人。想找妖獸練手，就去「探索」吧。'] })
  }

  if (text === '修煉') return cultivate(p)
  if (text === '閉關') return seclusion(p)
  if (text === '探索') return explore(p)
  if (text === '突破') return breakthrough(p)
  if (text === '地圖') return showMap(p)
  if (text === '商店' || text === '坊市') return shop(p)

  const goMatch = text.match(/^(?:前往|去)\s*(\S+)$/)
  if (goMatch) return travel(p, goMatch[1])

  const buyMatch = text.match(/^買\s*(\S+?)(?:\s*[x×]?\s*(\d+|全部))?$/)
  if (buyMatch) return buy(p, buyMatch[1], buyMatch[2])

  const sellMatch = text.match(/^賣\s*(\S+?)(?:\s*[x×]?\s*(\d+|全部))?$/)
  if (sellMatch) return sell(p, sellMatch[1], sellMatch[2])

  // 其他文字：自由行動，交給 AI 描寫，不改變任何數值
  return result(p, {
    title: '自由行動',
    facts: [`你嘗試：${raw.slice(0, 100)}`],
    notes: [statusLine(p)],
    narrate: 'free',
    input: raw.slice(0, 200),
  })
}

// 狀態面板要用的資料（給 Flex 卡片與純文字版共用）
export const profile = (p) => {
  const s = stats(p)
  return {
    name: p.name,
    realm: realmName(p.level),
    root: rootText(p.root),
    cls: p.cls || '未擇道',
    attrs: attrText(p),
    location: p.location,
    hp: p.hp,
    maxHp: s.maxHp,
    exp: p.exp,
    need: s.need,
    mind: p.mind,
    luck: p.luck,
    stones: p.stones,
    atk: s.atk,
    def: s.def,
    age: s.age,
    lifespan: s.lifespan,
    items: itemList(p),
    techniques: p.techniques.map((t) => `《${t}》`).join('') || '無',
    kills: p.kills,
    trials: `${trials(p)}/${TRIAL_NEED}`,
    seclusionCost: seclusionCost(p.level),
    combat: p.combat,
  }
}

export const profileText = (p) => {
  const d = profile(p)
  return [
    `👤 ${d.name}｜${d.realm}`,
    `🌱 靈根：${d.root}`,
    `🧭 職業：${d.cls}`,
    `📊 屬性：${d.attrs}`,
    `📍 ${d.location}`,
    `❤️ 生命 ${fmt(d.hp)}/${fmt(d.maxHp)}`,
    `✨ 修為 ${fmt(d.exp)}/${fmt(d.need)}`,
    `🧠 心境 ${d.mind}/100　🍀 氣運 ${d.luck}/10`,
    `⚔️ 攻擊 ${fmt(d.atk)}　🛡️ 防禦 ${fmt(d.def)}`,
    `⏳ 年齡 ${d.age}/${d.lifespan} 歲`,
    `💎 靈石 ${fmt(d.stones)}（閉關需 ${fmt(d.seclusionCost)}）`,
    `⚔️ 本境界歷練 ${d.trials}`,
    `🎒 ${d.items}`,
    `📜 功法：${d.techniques}`,
  ].join('\n')
}

export const buttonsOf = buttonsFor
export { fmt }
