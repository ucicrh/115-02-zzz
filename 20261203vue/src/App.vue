<template>
  <p>{{ title }}</p>
  <CounterBtn></CounterBtn>
  <counter-btn></counter-btn>
  <hr />
  <!-- 用標籤屬性將資料傳入元件 -->
  <!-- 資料型態沒有加 : 就是文字 -->
  <!-- 資料型態是布林值時，有寫就是 true，沒寫就是 false -->
  <product-card image="https://github.com/vuejs.png" name="Vue" :price="100" sell></product-card>
  <product-card
    v-for="(item, index) in products"
    :key="index"
    :image="item.image"
    :name="item.name"
    :price="item.price"
    :sell="item.sell"
  ></product-card>
  <!-- 如果剛好是 {}，而且物件的 key 和元件 props 名稱相同，可以使用 v-bind 一次綁定 -->
  <product-card v-for="(item, index) in products" :key="index" v-bind="item"></product-card>
</template>

<!--
script 加上 setup 屬性，會把整個 script 變成 setup function
不用寫 return，會自動處理
-->
<script setup>
import { ref } from 'vue'
import CounterBtn from './components/CounterBtn.vue'
import ProductCard from './components/ProductCard.vue'

const title = ref('aaa')

const products = [
  { image: 'https://github.com/vitejs.png', name: 'Vite', price: 100, sell: true },
  { image: 'https://github.com/wdaweb.png', name: 'Wda', price: 100, sell: false },
]
</script>

<!-- 使用 Option -->
<!--
<script>
export default {
  data() {
    return {
      title: 'aaa',
    }
  },
}
</script>
-->

<!-- 使用 setup -->
<!--
<script>
import { ref } from 'vue'
export default {
  setup() {
    const title = ref('aaa')
    return {
      title,
    }
  },
}
</script>
-->
