import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useListStore = defineStore(
  'list',
  () => {
    // 未完成事項
    const items = ref([])
    // 累加用的 id
    const id = ref(1)
    // 目前事項
    const currentItem = ref('')
    // 已完成事項
    const finishedItems = ref([])

    const addItem = (text) => {
      items.value.push({
        id: id.value++,
        text,
      })
    }

    const editItem = (itemId, text) => {
      const idx = items.value.findIndex((item) => item.id === itemId)
      items.value[idx].text = text
    }

    const delItem = (itemId) => {
      const idx = items.value.findIndex((item) => item.id === itemId)
      items.value.splice(idx, 1)
    }

    const delFinishedItem = (itemId) => {
      const idx = finishedItems.value.findIndex((item) => item.id === itemId)
      finishedItems.value.splice(idx, 1)
    }

    // 取出第一個未完成，放入目前事項
    const startNextItem = () => {
      currentItem.value = items.value.shift().text
    }

    const startBreak = () => {
      currentItem.value = '休息一下'
    }

    const finishCurrentItem = () => {
      finishedItems.value.push({
        id: id.value++,
        text: currentItem.value,
      })
    }

    const clearCurrentItem = () => {
      currentItem.value = ''
    }

    return {
      items,
      id,
      currentItem,
      finishedItems,
      addItem,
      editItem,
      delItem,
      delFinishedItem,
      startNextItem,
      startBreak,
      finishCurrentItem,
      clearCurrentItem,
    }
  },
  {
    persist: {
      key: 'pomodoro-list',
    },
  },
)
