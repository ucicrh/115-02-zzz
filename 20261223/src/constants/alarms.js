// 可選擇的鈴聲清單
export const ALARMS = [
  {
    id: 1,
    name: '鬧鐘',
    file: new URL('../assets/alarm.mp3', import.meta.url).href,
  },
  {
    id: 2,
    name: '歡呼',
    file: new URL('../assets/yay.mp3', import.meta.url).href,
  },
]
