// main.js：入口。負責開頁流程與所有按鈕事件（最後載入）

// 按「找書來加入」：切換到找書分頁
document.querySelector('#goSearchBtn').addEventListener('click', () => {
  bootstrap.Tab.getOrCreateInstance('#searchTab').show()
  document.querySelector('#keyword').focus()
})
document.querySelector('#searchTab').addEventListener('shown.bs.tab', () => {
  document.querySelector('#keyword').focus()
})
document.querySelector('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault() // 搜尋功能下一步才做，先避免頁面重新整理
})
