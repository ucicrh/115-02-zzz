<template>
  <div class="card">
    <img src="img" />
    <p>{{ text }}</p>
  </div>
</template>

<script setup>
defineProps({
  img: String,
  text: String,
})
</script>
