import { ref } from 'vue'

const num = ref(0)

// 組合式函數 composable 習慣取 use 開頭
export function useData() {
  const increment = () => {
    num.value++
  }
  return {
    num,
    increment,
  }
}
