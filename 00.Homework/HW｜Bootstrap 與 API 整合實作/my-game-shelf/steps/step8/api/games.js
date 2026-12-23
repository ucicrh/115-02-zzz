// api/games.js：後端程式，在 Vercel 的伺服器執行，不在瀏覽器裡
// 工作：帶著金鑰去問 RAWG，再把整理好的遊戲資料交給前端
// 金鑰放在 Vercel 的環境變數 RAWG_KEY，不可以寫在這個檔案裡

const PAGE_SIZE = 24

export default {
  async fetch(request) {
    // 1. 讀出前端傳來的條件，只接受我們認得的參數
    const query = new URL(request.url).searchParams
    const search = (query.get('search') || '').trim().slice(0, 80)
    const page = Number(query.get('page') || 1)
    const platform = query.get('platform') || ''

    if (search === '') {
      return Response.json({ message: '請提供遊戲名稱' }, { status: 400 })
    }
    if (!Number.isInteger(page) || page < 1) {
      return Response.json({ message: '頁數不正確' }, { status: 400 })
    }
    // 1 = PC、2 = PlayStation、3 = Xbox、7 = Nintendo（RAWG 的平台編號）
    if (platform !== '' && !['1', '2', '3', '7'].includes(platform)) {
      return Response.json({ message: '平台不正確' }, { status: 400 })
    }
    if (!process.env.RAWG_KEY) {
      return Response.json({ message: '後端還沒設定 RAWG_KEY' }, { status: 500 })
    }

    // 2. 組出 RAWG 的網址，網址固定，別人不能拿我們的金鑰去呼叫其他東西
    const params = new URLSearchParams({
      key: process.env.RAWG_KEY,
      search: search,
      page_size: PAGE_SIZE,
      page: page,
    })
    if (platform !== '') params.set('parent_platforms', platform)

    // 3. 去問 RAWG
    try {
      const res = await fetch(`https://api.rawg.io/api/games?${params}`)
      if (!res.ok) {
        console.error('RAWG 回傳錯誤，狀態碼', res.status)
        return Response.json({ message: '遊戲資料來源暫時無法使用' }, { status: 502 })
      }
      const data = await res.json()

      // 4. 只回傳需要的欄位。不要直接回傳 data，因為它的 next 網址裡含有金鑰
      return Response.json({
        total: data.count,
        games: data.results.map(toGame),
      })
    } catch (err) {
      console.error('連不到 RAWG', err.name)
      return Response.json({ message: '遊戲資料來源暫時無法使用' }, { status: 502 })
    }
  },
}

// 把 RAWG 的一筆資料，整理成前端要用的格式（有些遊戲會缺圖片、日期或分數）
function toGame(item) {
  return {
    id: String(item.id),
    title: item.name,
    genres: (item.genres || []).map((genre) => genre.name),
    platforms: (item.platforms || []).map((entry) => entry.platform.name),
    image: item.background_image || null,
    released: item.released || null,
    playtime: item.playtime || 0, // 玩家平均遊玩時數
    metacritic: item.metacritic || null, // 媒體評分
  }
}
