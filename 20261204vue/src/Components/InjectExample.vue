<template>
  {{ text }}
</template>

<script setup>
import { inject } from 'vue'

// 用 inject 使用上層名為 text 的資料
const text = inject('text')
</script>
