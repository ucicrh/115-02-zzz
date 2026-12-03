<template>
  <input type="button" value="num" @click="num++" />
</template>

<script setup>
import { ref } from 'vue'

const num = ref(0)
</script>
