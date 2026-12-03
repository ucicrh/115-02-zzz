<template>
  <div class="card">
    <img :src="image" alt="" />
    <h2>{{ name }}</h2>
    <p>{{ price }}</p>
    <p v-if="!sell">下架</p>
  </div>
</template>

<script setup>
// defineProps 定義元件從外部接收的資料，不需要 import 也能用
// import { defineProps } from 'vue'

// 用文字陣列寫資料名稱
// defineProps(['image', 'name', 'price', 'sell'])
// 用物件寫資料名稱和型態
defineProps({
  image: String,
  name: String,
  price: Number,
  sell: Boolean,
})
</script>

<!-- option 寫法 -->
<!--
<script>
export default {
  props: ['image'],
}
</script>
-->

<style scoped>
.card {
  width: 200px;
  display: inline-block;
  padding: 10px;
  margin: 10px;
  box-sizing: border-box;
  border: 1px solid black;
  box-shadow: 5px 5px 3px black;
  border-radius: 10px;

  img {
    width: 100%;
  }
}
</style>
