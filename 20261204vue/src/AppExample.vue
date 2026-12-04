<template>
  使用自訂事件 apple 修改外部資料
  <product-card-emit
    v-for="product in products"
    :key="product.name"
    :name="product.name"
    :price="product.price"
    :quantity="product.quantity"
    @apple="product.quantity += $event"
  ></product-card-emit>
  使用 "v-model:props名稱"，搭配元件內的 "writable computed"、"update:props名稱" 或 defineModel
  同步資料
  <product-card-model
    v-for="product in products"
    :key="product.name"
    :name="product.name"
    :price="product.price"
    v-model:quantity="product.quantity"
  ></product-card-model>
  <hr />
  使用 provide inject 傳遞資料
  <br />
  外層: <input type="text" v-model="text" /> 內層: <inject-example></inject-example>
  <hr />
  composable
  <p>{{ data.num }}</p>
  <input type="button" value="+" @click="data.increment" />
  <hr />
  <slot-card></slot-card>
  <slot-card>123456</slot-card>
  <slot-card>
    <!-- 元件標籤中間的東西會放進預設插槽 -->
    <p>aaa</p>
    <!-- 用 template 指定要放入的插槽 -->
    <template v-slot:header>
      <p>bbb</p>
    </template>
    <!-- v-slot 簡寫成 # -->
    <!-- data 代表所有插槽提供的資料，只能在 template 內使用 -->
    <template #footer="data">
      <p>ccc</p>
      <p>{{ data.text }}</p>
    </template>
  </slot-card>
  <hr />
  <h1 ref="title">sdfsdfjksdh</h1>
  <counter-btn ref="counter"></counter-btn>
  <input type="button" value="檢查" @click="check" />
</template>

<script setup>
import { ref, provide, useTemplateRef } from 'vue'
import ProductCardEmit from './components/ProductCardEmit.vue'
import ProductCardModel from './components/ProductCardModel.vue'
import InjectExample from './components/InjectExample.vue'
import { useData } from './composables/data.js'
import SlotCard from './components/SlotCard.vue'
import CounterBtn from './components/CounterBtn.vue'

const products = ref([
  { name: 'Vue', price: 100, quantity: 10 },
  { name: 'Vite', price: 100, quantity: 0 },
])

// provide 提供名為 text 的資料
const text = ref('abcd')
provide('text', text)

// 用 composable，在獨立於 vue 元件的地方放共同資料
const data = useData()

// 取得頁面上的 html 或元件
// 1. 建立同名的 ref，預設值 null
// const title = ref(null)
// 2. useTemplateRef，3.5+ 版本的語法
const title = useTemplateRef('title')
const counter = useTemplateRef('counter')

const check = () => {
  // alert(title.value.innerText)
  alert(counter.value.num)
}
</script>
