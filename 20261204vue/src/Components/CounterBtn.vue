<template>
  <input type="button" :value="num" @click="num++" />
</template>

<script setup>
import { ref } from 'vue'

const num = ref(0)

// defineExpose 定義元件的哪些東西能改外部使用
defineExpose({
  num,
})
</script>
