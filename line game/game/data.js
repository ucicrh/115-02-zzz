// 遊戲資料：境界、靈根、地點、敵人、物品、功法
// 數值全部由程式計算，AI 只負責把結果寫成故事

export const GAME_TITLE = '問仙錄'

// ---------- 境界 ----------
// level = 大境界 * 4 + 小境界，共 24 級（0 ~ 23）
export const REALMS = ['煉氣', '築基', '金丹', '元嬰', '化神', '渡劫']
export const STAGES = ['前期', '中期', '後期', '圓滿']
export const MAX_LEVEL = REALMS.length * STAGES.length - 1

// 每個大境界的壽元上限（歲）
export const LIFESPANS = [100, 200, 500, 1000, 2000, 5000]

// 從大境界 i 突破到 i+1 的基礎成功率；渡劫圓滿再突破就是渡天劫飛升
export const BREAKTHROUGH_RATES = [0.85, 0.7, 0.55, 0.45, 0.35, 0.3]

export const realmIndex = (level) => Math.floor(level / STAGES.length)
export const stageIndex = (level) => level % STAGES.length
export const realmName = (level) => `${REALMS[realmIndex(level)]}${STAGES[stageIndex(level)]}`

// 升到下一級所需修為
export const expNeed = (level) => Math.round(100 * 1.5 ** level)

// 戰鬥基礎數值，玩家與敵人共用同一條成長曲線
export const baseStat = (level) => Math.round(10 * 1.35 ** level)

// ---------- 靈根 ----------
export const ELEMENTS = ['金', '木', '水', '火', '土']
export const SPECIAL_ELEMENTS = ['雷', '冰', '風']

// weight 是出現機率權重，speed 是修煉速度倍率
export const ROOT_GRADES = [
  { grade: '天靈根', weight: 5, speed: 1.8, count: 1 },
  { grade: '異靈根', weight: 10, speed: 1.5, count: 1, special: true },
  { grade: '雙靈根', weight: 25, speed: 1.2, count: 2 },
  { grade: '三靈根', weight: 35, speed: 1.0, count: 3 },
  { grade: '偽靈根', weight: 25, speed: 0.75, count: 4 },
]

// ---------- 地點 ----------
// levels：此地敵人的等級範圍；shop：可買的物品；safe：探索不會遇敵
export const LOCATIONS = {
  青雲村: {
    desc: '群山環抱的小村落，炊煙裊裊，偶有散修路過。',
    levels: [0, 1],
    enemies: ['野狗', '山賊', '偷雞的黃鼠狼精'],
    shop: ['回春丹', '清心丹'],
  },
  落霞山脈: {
    desc: '晚霞終年不散的山脈，靈氣稀薄，妖獸出沒。',
    levels: [0, 3],
    enemies: ['風狼', '赤炎蟒', '劫道的煉氣散修', '鐵背猿'],
  },
  天元城: {
    desc: '凡人與修士雜居的大城，坊市熱鬧，消息靈通。',
    levels: [0, 0],
    safe: true,
    shop: ['回春丹', '清心丹', '聚氣丹', '破境丹'],
  },
  幽冥沼澤: {
    desc: '終日瘴氣瀰漫的沼澤，屍氣與陰魂交纏。',
    levels: [4, 7],
    enemies: ['屍傀', '毒蛟', '鬼修', '沼澤巨鱷'],
  },
  南海仙島: {
    desc: '海外仙島，靈脈充沛，卻有海妖與魔修盤踞。',
    levels: [8, 11],
    enemies: ['海妖', '蛟龍', '血煞門魔修', '千年海龜'],
  },
  萬妖古林: {
    desc: '上古遺留的原始森林，大妖割據一方。',
    levels: [12, 15],
    enemies: ['九尾妖狐', '金翅大鵬', '樹妖老祖', '妖王親衛'],
  },
  九幽魔淵: {
    desc: '深不見底的魔淵，傳說通往幽冥。',
    levels: [16, 19],
    enemies: ['魔淵守衛', '古魔殘魂', '鬼王', '噬魂魔蛛'],
  },
  天劫之地: {
    desc: '雷雲終年盤旋的荒原，渡劫者的埋骨之所。',
    levels: [20, 23],
    enemies: ['雷獸', '劫灰傀儡', '隕落大能的殘念', '天魔'],
  },
}

export const START_LOCATION = '青雲村'

// ---------- 物品 ----------
// price：買價（0 表示買不到）；sell：賣價；use：可使用
export const ITEMS = {
  回春丹: { desc: '恢復 40% 生命', price: 30, sell: 10, use: 'heal' },
  聚氣丹: { desc: '立即獲得當前境界 30% 修為', price: 120, sell: 40, use: 'exp' },
  清心丹: { desc: '心境 +25', price: 60, sell: 20, use: 'mind' },
  破境丹: { desc: '突破時自動服用，成功率 +20%', price: 300, sell: 100 },
  靈草: { desc: '常見靈草，可賣給坊市', price: 0, sell: 12 },
  獸核: { desc: '低階妖獸的核心', price: 0, sell: 25 },
  妖丹: { desc: '中階妖獸的內丹', price: 0, sell: 150 },
  仙晶: { desc: '蘊含仙氣的晶石', price: 0, sell: 1200 },
}

// 敵人掉落：依敵人等級決定
export const dropFor = (level) => (level <= 3 ? '獸核' : level <= 11 ? '妖丹' : '仙晶')

// ---------- 功法 ----------
export const TECHNIQUES = {
  青雲訣: { desc: '修煉速度 +25%', cultivate: 0.25 },
  太虛劍典: { desc: '攻擊 +25%', atk: 0.25 },
  玄龜甲訣: { desc: '防禦 +30%、生命上限 +20%', def: 0.3, hp: 0.2 },
  清靜經: { desc: '修煉時心境額外 +3，不會走火入魔', calm: true },
  斂息術: { desc: '逃跑成功率 +30%', escape: 0.3 },
}

// 大境界突破前，需要在這個境界擊敗多少隻「同境界以上」的妖獸（歷練）
export const TRIAL_NEED = 5

// 閉關要消耗靈石，約等於擊敗 3～4 隻同級妖獸的收入：不出門歷練就閉關不起
export const seclusionCost = (level) => Math.round(20 * 1.35 ** level)

// 修煉、閉關、探索各花費多少個月
export const TIME_COST = { cultivate: 6, seclusion: 36, explore: 3, travel: 2 }
