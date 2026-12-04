<template>
  <div class="product-card">
    <h2>{{ name }}</h2>
    <p>{{ price }}</p>
    <hr />
    <input type="button" value="-" @click="localQuantity--" />
    {{ localQuantity }}
    <input type="button" value="+" @click="localQuantity++" />
    <hr />
    <input type="button" value="看資訊" @click="showInfo" />
  </div>
</template>

<script setup>
import { computed } from 'vue'

// defineProps 定義元件接收的外部資料
// 1. 文字陣列定義資料名稱
// 2. 物件定義資料名稱、型態
// defineProps(['name', 'price'])
const props = defineProps({
  name: String,
  price: Number,
  quantity: Number,
})

const showInfo = () => {
  alert(props.name)
}

// defineEmits 定義元件的自訂事件
// 用文字陣列定義事件名稱
const emit = defineEmits(['update:quantity'])

// 透過 writable computed，搭配 update:props 的 emit 同步資料
// const localQuantity = computed({
//   get() {
//     return props.quantity
//   },
//   set(value) {
//     emit('update:quantity', value)
//   },
// })

// Vue 3.4+
// defineModel(props名稱)
// 等於 writable computed，不需要搭配 update:props 的 emit
const localQuantity = defineModel('quantity')
</script>

<style scoped>
.product-card {
  outline: 1px solid black;
  margin: 10px;
}
</style>
