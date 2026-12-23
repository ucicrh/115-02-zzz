import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useListStore = defineStore('list', () => {
  const items = ref([])
  const id = ref(1)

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

  return {
    items,
    id,
    addItem,
    editItem,
    delItem,
  }
})
