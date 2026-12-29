// 秘境（跑團模式）：劇本與 d20 檢定規則
// 這裡只放資料和純計算；扣血、給獎勵、存狀態在 engine.js
import { TECHNIQUES, realmIndex } from './data.js'

// ---------- 屬性 ----------
// 屬性值 = 現有角色資料換算 + 職業加成；存檔只多一個 p.cls（職業名稱）
const ROOT_BONUS = { 天靈根: 3, 異靈根: 2, 雙靈根: 1, 三靈根: 0, 偽靈根: -1 }
const has = (p, name, bonus) => (p.techniques.includes(name) && TECHNIQUES[name] ? bonus : 0)

export const ATTRIBUTES = {
  根骨: (p) => has(p, '玄龜甲訣', 3),
  身法: (p) => has(p, '斂息術', 3),
  悟性: (p) => ROOT_BONUS[p.root.grade] ?? 0,
  神識: (p) => has(p, '清靜經', 3),
  道心: (p) => Math.floor((p.mind - 50) / 10),
  機緣: (p) => p.luck - 5,
}

// ---------- 職業 ----------
// 每個職業加成總和相同：主屬性 +3、副屬性 +1、弱項 -1
export const CLASSES = {
  劍修: { icon: '🗡️', desc: '身法靈動，一劍破萬法', bonus: { 身法: 3, 道心: 1, 悟性: -1 } },
  體修: { icon: '🥊', desc: '肉身成聖，硬撼天地', bonus: { 根骨: 3, 道心: 1, 神識: -1 } },
  丹修: { icon: '⚗️', desc: '通曉藥理，福緣深厚', bonus: { 悟性: 3, 機緣: 1, 身法: -1 } },
  符修: { icon: '📿', desc: '神識敏銳，洞察禁制', bonus: { 神識: 3, 悟性: 1, 根骨: -1 } },
}

export const attrValue = (p, attr) => ATTRIBUTES[attr](p) + (CLASSES[p.cls]?.bonus[attr] || 0)

export const signed = (n) => (n < 0 ? `${n}` : `+${n}`)

export const attrText = (p) =>
  Object.keys(ATTRIBUTES)
    .map((attr) => `${attr} ${signed(attrValue(p, attr))}`)
    .join('、')

// 熟練加值：煉氣 +1 … 渡劫 +6。難度也跟著境界提高，所以各境界打起來難度相當
export const modifier = (p, attr) => realmIndex(p.level) + 1 + attrValue(p, attr)
export const difficulty = (p, dc) => dc + realmIndex(p.level)

// 擲出 20 必成功、1 必失敗
export const successRate = (p, choice) => {
  const need = difficulty(p, choice.dc) - modifier(p, choice.attr)
  return Math.min(19, Math.max(1, 21 - need)) / 20
}

export const rollCheck = (p, choice) => {
  const die = 1 + Math.floor(Math.random() * 20)
  const mod = modifier(p, choice.attr)
  const dc = difficulty(p, choice.dc)
  const critical = die === 20
  const fumble = die === 1
  return { die, mod, dc, critical, fumble, success: critical || (!fumble && die + mod >= dc) }
}

// ---------- 劇本 ----------
// choices 的 text 就是按鈕送出的指令，不可和遊戲指令重複，也不能用「使用、前往、去、買、賣」開頭
export const DUNGEON = {
  name: '古修洞府',
  intro: '山壁裂開一道縫隙，露出一座塵封千年的古修洞府，禁制靈光忽明忽暗。',
  outro: '你走出古修洞府，身後山壁緩緩合攏，彷彿從未開啟。',
  scenes: [
    {
      title: '斷龍石門',
      desc: '一扇刻滿符紋的巨大石門擋住去路。',
      choices: [
        { text: '蠻力推門', attr: '根骨', dc: 14, ok: '你沉腰發力，石門轟然洞開。', fail: '石門紋絲不動，反震之力震得你氣血翻湧，許久才從旁邊的裂縫擠了進去。' },
        { text: '參詳符紋', attr: '悟性', dc: 14, ok: '你看破符紋流轉的規律，輕輕一點，石門自開。', fail: '你錯按了一枚符紋，雷光劈面而來，石門隨即彈開。' },
        { text: '尋找暗門', attr: '神識', dc: 15, ok: '你以神識掃過石壁，找到一條隱蔽的側道。', fail: '側道中暗藏毒霧，你屏息狂奔才穿了過去。' },
      ],
    },
    {
      title: '飛劍長廊',
      desc: '狹長的甬道兩側插滿殘劍，劍身嗡鳴，蓄勢待發。',
      choices: [
        { text: '疾步穿行', attr: '身法', dc: 15, ok: '你身如輕煙，殘劍盡數落空。', fail: '一道劍光追上了你，在肩頭劃開深深的口子。' },
        { text: '硬扛劍雨', attr: '根骨', dc: 15, ok: '你運起護體靈光，劍雨叮噹落地。', fail: '護體靈光寸寸碎裂，你渾身浴血地衝了出去。' },
        { text: '靜心聽劍', attr: '道心', dc: 14, ok: '你心如止水，殘劍感應不到殺意，緩緩沉寂。', fail: '你心神一亂，滿廊殘劍應聲而起。' },
      ],
    },
    {
      title: '丹房殘爐',
      desc: '一座丹爐仍在冒著青煙，四周散落著藥瓶。',
      choices: [
        { text: '開爐取丹', attr: '悟性', dc: 15, ok: '你掐準火候開爐，收下爐中靈氣凝成的精華。', fail: '爐火倒捲而出，燒得你焦頭爛額。' },
        { text: '翻查藥瓶', attr: '機緣', dc: 14, ok: '你隨手拿起的那一瓶，正好藥力未散。', fail: '瓶中丹藥早已化為毒粉，撲了你一臉。' },
        { text: '辨識藥氣', attr: '神識', dc: 14, ok: '你分辨出殘存藥氣的去向，尋得一處藏寶暗格。', fail: '藥氣入腦，你一陣天旋地轉，撞翻了丹爐。' },
      ],
    },
    {
      title: '心魔幻境',
      desc: '石室中懸著一面古鏡，鏡中的「你」忽然笑了。',
      choices: [
        { text: '直視心魔', attr: '道心', dc: 16, ok: '你坦然相對，鏡中人長嘆一聲，化作清光沒入眉心。', fail: '往事一幕幕湧上心頭，你嘔出一口鮮血才掙脫幻境。' },
        { text: '擊碎古鏡', attr: '根骨', dc: 16, ok: '你一掌拍出，古鏡應聲而碎，幻象全消。', fail: '勁力被鏡面原樣奉還，你倒飛出去。' },
        { text: '識破虛妄', attr: '神識', dc: 16, ok: '你看出鏡背才是陣眼，翻轉古鏡便出了幻境。', fail: '你在層層幻象中迷失良久，神魂受創。' },
      ],
    },
    {
      title: '洞主遺蛻',
      desc: '洞府深處，一具盤坐的遺蛻手捧玉匣，守府石傀緩緩睜眼。',
      choices: [
        { text: '恭敬叩拜', attr: '機緣', dc: 16, ok: '遺蛻似有所感，石傀垂首讓開了道路。', fail: '石傀並不領情，一拳將你掀翻。' },
        { text: '力戰石傀', attr: '根骨', dc: 16, ok: '你與石傀硬撼數合，終於將它擊成碎石。', fail: '石傀力大無窮，你拼著重傷才將它引開。' },
        { text: '趁隙取匣', attr: '身法', dc: 17, ok: '你自石傀臂下一閃而過，玉匣已然入手。', fail: '石傀一掌拍中你的後背，你踉蹌撲到玉匣前。' },
      ],
    },
  ],
}

// 走完全程且成功次數達到門檻，才能打開最後的玉匣；每個大境界只能開一次
export const TREASURE_NEED = 3
// 檢定失敗扣的生命比例；大失敗加倍
export const FAIL_DAMAGE = 0.25
// 進入條件與花費
export const ENTRY_MIN_HP = 0.3
export const DUNGEON_MONTHS = 12
