<template>
  <h1>財哥檳榔攤</h1>
  <card-item v-for="card in cards" :key="card.id" :img="card.img" :text="card.text"></card-item>
</template>

<script>
import { ref } from 'vue'
import CardItem from './Components/CardItem.vue'

const cards = ref([
  { id: 1, img: 'https://picsum.photos/id/10/200', text: '第一張' },
  { id: 2, img: 'https://picsum.photos/id/20/200', text: '第二張' },
  { id: 3, img: 'https://picsum.photos/id/30/200', text: '第三張' },
  { id: 4, img: 'https://picsum.photos/id/40/200', text: '第四張' },
  { id: 5, img: 'https://picsum.photos/id/50/200', text: '第五張' },
  // TODO: 補到 5 張以上
])
</script>
