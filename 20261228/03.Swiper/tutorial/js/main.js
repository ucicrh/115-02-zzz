// // 輪播的設定寫在這裡
// // new Swiper(選擇器, 設定)：把 .swiper 這個元素變成可以滑動的輪播
// new Swiper('.swiper', {
//   loop: true, // 播到最後一張後接回第一張
//   pagination: { // 下方的小圓點
//     el: '.swiper-pagination', // 小圓點放在哪個元素
//     clickable: true, // 點圓點可以跳到那一張
//   },
//   navigation: { // 左右箭頭
//     nextEl: '.swiper-button-next', // 「下一張」按鈕
//     prevEl: '.swiper-button-prev', // 「上一張」按鈕
//   },
//   scrollbar: { // 底部的捲軸
//     el: '.swiper-scrollbar', // 捲軸放在哪個元素
//   },
// })

// 建立大圖輪播，並存進 bannerSwiper，之後想控制它時可以用這個名稱
// 第一個參數：要變成輪播的元素；第二個參數：設定
const bannerSwiper = new Swiper('.banner-swiper', {
	loop: true, // 播到最後一張後接回第一張
	autoplay: {
		// 自動播放
		delay: 2000, // 每張停留 2000 毫秒（2 秒）
		pauseOnMouseEnter: true, // 滑鼠移到輪播上時暫停
	},
	slidesPerView: 1, // 預設（寬度小於 576px）一次顯示 1 張
	breakpoints: { // 依視窗寬度改變設定；數字代表「寬度大於等於多少 px」，和 Bootstrap 的斷點相同
		576: { // sm
			slidesPerView: 2, // 顯示 2 張
			spaceBetween: 20, // 投影片之間的間距（px）
		},
		768: { // md
			slidesPerView: 3, // 顯示 3 張
			spaceBetween: 40, // 間距 40
		},
		992: { // lg
			slidesPerView: 4, // 顯示 4 張
			spaceBetween: 50, // 間距 50
		},
		1200: { // xl
			slidesPerView: 5, // 顯示 5 張
			spaceBetween: 50, // 間距 50
		},
	},
	navigation: {
		// 左右箭頭
		nextEl: '.swiper-button-next', // 「下一張」按鈕
		prevEl: '.swiper-button-prev', // 「上一張」按鈕
	},
	pagination: {
		// 下方的小圓點
		el: '.swiper-pagination', // 小圓點放在哪個元素
		clickable: true, // 點圓點可以跳到那一張
	},
}) // 設定的大括號結束，再用小括號結束 new Swiper(
