import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useTimeStore = defineStore(
  'time',
  () => {
    const TIME = Number(import.meta.env.VITE_TIME)
    const TIME_BREAK = Number(import.meta.env.VITE_TIME_BREAK)

    const timeLeft = ref(TIME)
    const isBreakTime = ref(false)

    // 用傳入的結束時間重新計算剩餘秒數
    const updateTimeLeft = (endTime) => {
      // 結束時間毫秒 - 目前毫秒 = 剩餘毫秒數
      // 剩餘毫秒數 / 1000 = 剩餘秒數 (有小數點)
      // 剩餘秒數 (有小數點) --> 無條件進位 (無小數點) --> 跟 0 比，取大的，避免變成負數
      timeLeft.value = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
    }

    const resetTimeLeft = () => {
      timeLeft.value = isBreakTime.value ? TIME_BREAK : TIME
    }

    const toggleBreak = () => {
      isBreakTime.value = !isBreakTime.value
    }

    return {
      timeLeft,
      isBreakTime,
      updateTimeLeft,
      resetTimeLeft,
      toggleBreak,
    }
  },
  {
    persist: {
      key: 'pomodoro-time',
    },
  },
)
