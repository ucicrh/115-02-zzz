<template>
  <v-container>
    <v-row>
      <v-col class="d-flex justify-center" cols="12">
        <digit-number
          v-for="(text, idx) in timeLeftText"
          :key="idx"
          color="white"
          :data="text"
        ></digit-number>
      </v-col>

      <v-col class="text-center" cols="12">
        <h1>{{ list.currentItem || '沒有事項' }}</h1>
      </v-col>

      <v-col class="text-center" cols="12">
        <!--
          開始按鈕停用條件
          1. 倒數中
          2. 沒有目前事項也沒有未完成事項
        -->
        <v-btn
          :disabled="
            status === STATUS.COUNTING || (list.currentItem.length === 0 && list.items.length === 0)
          "
          icon="mdi-play"
          @click="onStartClick"
        ></v-btn>
        <!--
          暫停按鈕停用條件
          1. 不是倒數中，因為只有倒數中才能暫停
        -->
        <v-btn
          :disabled="status !== STATUS.COUNTING"
          icon="mdi-pause"
          @click="onPauseClick"
        ></v-btn>
        <!--
          跳過按鈕停用條件
          1. 目前沒有事項，因為有事項才能跳過
        -->
        <v-btn
          :disabled="list.currentItem.length === 0"
          icon="mdi-skip-next"
          @click="finish"
        ></v-btn>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { useWebNotification } from '@vueuse/core'
import { computed, onUnmounted, ref } from 'vue'
import DigitNumber from '@/components/DigitNumber.vue'
import { useListStore } from '@/stores/list'
import { useSettingsStore } from '@/stores/settings'
import { useTimeStore } from '@/stores/time'

const list = useListStore()
const settings = useSettingsStore()
const time = useTimeStore()

// 倒數狀態碼
const STATUS = {
  STOP: 0,
  COUNTING: 1,
  PAUSE: 2,
}
// 目前倒數狀態
const status = ref(STATUS.STOP)
// 計時器
let timer

// 倒數時間文字
const timeLeftText = computed(() => {
  const m = Math.floor(time.timeLeft / 60)
    .toString()
    .padStart(2, '0')
  const s = (time.timeLeft % 60).toString().padStart(2, '0')
  return m + ':' + s
})

const { show } = useWebNotification({
  title: '事項完成',
  icon: new URL('@/assets/icon.png', import.meta.url).href,
})

// 點開始按鈕時
const onStartClick = () => {
  startTimer()
}

// 開始倒數
const startTimer = () => {
  // 有兩種狀況
  // 1. 停止開始
  // 2. 暫停繼續
  // 停止開始的時候，要去把未完成的第一項變成目前事項
  // 如果是休息時間，就用休息當目前事項
  if (status.value === STATUS.STOP && list.currentItem === '') {
    if (time.isBreakTime) {
      list.startBreak()
    } else {
      list.startNextItem()
    }
  }

  status.value = STATUS.COUNTING

  // 計算結束時間
  // Date.now() 取得 1970/1/1 00:00 到目前的毫秒數
  // 結束時間 = 目前毫秒數 + 倒數剩餘毫秒數 = 目前毫秒數 + 剩餘秒數 * 1000
  const endTime = Date.now() + time.timeLeft * 1000

  timer = setInterval(() => {
    time.updateTimeLeft(endTime)
    if (time.timeLeft <= 0) {
      finish()
    }
  }, 250)
}

const finish = () => {
  clearInterval(timer)
  status.value = STATUS.STOP

  const audio = new Audio()
  audio.src = settings.selectedAlarm.file
  audio.play()

  show({ body: list.currentItem })

  // 休息不用放入已完成
  if (!time.isBreakTime) {
    list.finishCurrentItem()
  }
  list.clearCurrentItem()

  // 休息完一定要繼續事項
  // 工作完還有未完成才需要休息
  if (time.isBreakTime || list.items.length > 0) {
    time.toggleBreak()
  }
  time.resetTimeLeft()

  // 如果還有未完成事項，繼續倒數
  if (list.items.length > 0) {
    startTimer()
  }
}

const onPauseClick = () => {
  clearInterval(timer)
  status.value = STATUS.PAUSE
}
</script>

<route lang="yaml">
meta:
  title: 首頁
</route>
