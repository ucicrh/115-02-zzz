// LINE Flex Message：角色狀態面板
const fmt = (n) => Math.round(n).toLocaleString('en-US')

const COLORS = {
  bg: '#1B1A17',
  panel: '#26241F',
  gold: '#D9B26F',
  text: '#EDE6D6',
  sub: '#9C9483',
  hp: '#C8553D',
  exp: '#5B8E7D',
  mind: '#6C7FB8',
}

const row = (label, value) => ({
  type: 'box',
  layout: 'horizontal',
  contents: [
    { type: 'text', text: label, size: 'sm', color: COLORS.sub, flex: 2 },
    { type: 'text', text: String(value), size: 'sm', color: COLORS.text, flex: 5, wrap: true },
  ],
})

const bar = (label, value, max, color) => {
  const ratio = Math.max(0, Math.min(1, max ? value / max : 0))
  return {
    type: 'box',
    layout: 'vertical',
    spacing: 'xs',
    contents: [
      {
        type: 'box',
        layout: 'horizontal',
        contents: [
          { type: 'text', text: label, size: 'xs', color: COLORS.sub },
          { type: 'text', text: `${fmt(value)} / ${fmt(max)}`, size: 'xs', color: COLORS.text, align: 'end' },
        ],
      },
      {
        type: 'box',
        layout: 'vertical',
        height: '6px',
        backgroundColor: '#3A372F',
        cornerRadius: '3px',
        contents: [
          {
            type: 'box',
            layout: 'vertical',
            // width 不能是 0%，至少給一點點
            width: `${Math.max(1, Math.round(ratio * 100))}%`,
            height: '6px',
            backgroundColor: color,
            cornerRadius: '3px',
            contents: [],
          },
        ],
      },
    ],
  }
}

export const statusCard = (d) => ({
  type: 'flex',
  altText: `${d.name}｜${d.realm}｜生命 ${fmt(d.hp)}/${fmt(d.maxHp)}`,
  contents: {
    type: 'bubble',
    styles: { body: { backgroundColor: COLORS.bg } },
    body: {
      type: 'box',
      layout: 'vertical',
      spacing: 'md',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          contents: [
            { type: 'text', text: d.name, weight: 'bold', size: 'xl', color: COLORS.gold },
            { type: 'text', text: `${d.realm}・${d.location}`, size: 'sm', color: COLORS.text },
            { type: 'text', text: d.root, size: 'xs', color: COLORS.sub, wrap: true },
          ],
        },
        { type: 'separator', color: '#3A372F' },
        bar('生命', d.hp, d.maxHp, COLORS.hp),
        bar('修為', d.exp, d.need, COLORS.exp),
        bar('心境', d.mind, 100, COLORS.mind),
        { type: 'separator', color: '#3A372F' },
        row('職業', d.cls),
        row('屬性', d.attrs),
        row('攻 / 防', `${fmt(d.atk)} / ${fmt(d.def)}`),
        row('年齡', `${d.age} / ${d.lifespan} 歲`),
        row('氣運', `${d.luck} / 10`),
        row('靈石', `${fmt(d.stones)}（閉關需 ${fmt(d.seclusionCost)}）`),
        row('歷練', `${d.trials}（突破大境界用）`),
        row('物品', d.items),
        row('功法', d.techniques),
        row('戰績', `擊敗妖魔 ${d.kills} 隻`),
        ...(d.combat
          ? [row('戰鬥中', `${d.combat.name} ${fmt(Math.max(0, d.combat.hp))}/${fmt(d.combat.maxHp)}`)]
          : []),
      ],
    },
  },
})
