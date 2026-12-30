import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ALARMS } from '@/constants/alarms'

export const useSettingsStore = defineStore(
  'settings',
  () => {
    // 使用者選擇的鈴聲 id
    const selectedAlarmId = ref(1)

    // 動態取得使用者選擇的鈴聲
    const selectedAlarm = computed(() => {
      return ALARMS.find((alarm) => alarm.id === selectedAlarmId.value)
    })

    return {
      selectedAlarmId,
      selectedAlarm,
    }
  },
  {
    persist: {
      key: 'pomodoro-settings',
    },
  },
)
