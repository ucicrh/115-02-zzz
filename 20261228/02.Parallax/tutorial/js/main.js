// 視差的設定寫在這裡
jarallax(document.querySelectorAll('.jarallax')) // 找出所有 class 為 jarallax 的元素，交給套件做視差效果

// 滑鼠移動時，讓山景的每一層移動不同距離
const hero = document.querySelector('header') // 主視覺區塊
const layers = hero.querySelectorAll('.layers img') // 裡面的所有圖層

function moveLayers(x, y) { // x、y 是滑鼠離中心的比例，範圍 -0.5 到 0.5
  layers.forEach((layer) => { // 每一層各算一次
    const depth = Number(layer.dataset.depth) // 讀取 HTML 上的 data-depth
    layer.style.transform = `translate(${-x * depth}px, ${-y * depth * 0.4}px) scale(1.1)` // 往滑鼠的反方向移動，上下的幅度小一些
  })
}

hero.addEventListener('mousemove', (event) => { // 滑鼠在主視覺上移動時
  const box = hero.getBoundingClientRect() // 取得區塊的位置和大小
  moveLayers((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5) // 換算成離中心的比例
})

hero.addEventListener('mouseleave', () => moveLayers(0, 0)) // 滑鼠離開時回到原位
