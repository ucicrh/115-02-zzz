// 粒子的設定寫在這裡
const options = {
	// 宣告一個常數物件，集中存放所有設定
	fullScreen: { enable: false }, // 不要鋪滿整個瀏覽器視窗，只畫在指定的容器裡
	particles: {
		// 以下是「粒子本身」的設定
		number: { value: 150 }, // 粒子數量：150 顆
		paint: {
			// 粒子的上色方式（tsParticles v4 的寫法）
			fill: {
				// 粒子內部的填色
				enable: true, // 開啟填色
				color: { value: ['#ffffff', '#8b7ff0', '#0dcaf0'] }, // 填色用的顏色：陣列裡有白、淡紫、青，每顆粒子隨機挑一個
			}, // fill 結束
		}, // paint 結束
		size: { value: { min: 1, max: 6 } }, // 粒子大小：每顆在 1 到 6 之間隨機
		opacity: { value: { min: 0.3, max: 0.9 } }, // 透明度：每顆在 0.3 到 0.9 之間隨機（1 是完全不透明）
		move: { enable: true, speed: { min: 1, max: 3 }, direction: 'bottom' }, // 讓粒子往下移動，每顆速度在 1 到 3 之間隨機
		links: { enable: true, distance: 150, color: '#8b7ff0', opacity: 0.5, width: 1 }, // 粒子連線：距離 150 以內就連起來，淡紫色、半透明、線寬 1
	}, // particles 結束
	interactivity: { // 以下是「滑鼠互動」的設定，和 particles 同一層
		events: {
			// 要偵測哪些滑鼠動作
			onHover: { enable: true, mode: 'grab' }, // 滑鼠移上去：使用 grab（抓取連線）模式
			onClick: { enable: true, mode: 'push' }, // 滑鼠點一下：使用 push（新增粒子）模式
		}, // events 結束
		modes: {
			// 各模式的細部設定
			grab: { distance: 200 }, // 滑鼠周圍 200 以內的粒子會連到游標
			push: { quantity: 4 }, // 每點一下新增 4 顆粒子
		}, // modes 結束
	}, // interactivity 結束
} // options 結束

async function startParticles() {
	// 宣告非同步函式，裡面才能使用 await
	await loadSlim(tsParticles) // 先把精簡版（slim）的功能載入到套件，等它完成
	await tsParticles.load({ id: 'heroParticles', options }) // 在 id 為 heroParticles 的元素裡，依設定畫出粒子
} // 函式定義結束

startParticles() // 呼叫函式，上面的程式這時才真正執行
