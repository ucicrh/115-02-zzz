<template>
  <svg
    data-name="圖層_1"
    version="1.1"
    viewBox="0 0 352.99 659.31"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect
      :class="{ active: '02356789'.includes(data) }"
      height="32"
      rx="16"
      ry="16"
      width="284.58"
      x="32"
      y="0"
    />

    <rect
      :class="{ active: '045689'.includes(data) }"
      height="32"
      rx="16"
      ry="16"
      transform="translate(-158.29 190.29) rotate(-90)"
      width="284.58"
      x="-126.29"
      y="158.29"
    />

    <rect
      :class="{ active: '01234789'.includes(data) }"
      height="32"
      rx="16"
      ry="16"
      transform="translate(162.25 510.83) rotate(-90)"
      width="284.58"
      x="194.25"
      y="158.29"
    />

    <rect
      :class="{ active: '2345689'.includes(data) }"
      height="32"
      rx="16"
      ry="16"
      width="284.58"
      x="32"
      y="316.58"
    />

    <rect
      :class="{ active: '0268'.includes(data) }"
      height="32"
      rx="16"
      ry="16"
      transform="translate(-474.87 506.87) rotate(-90)"
      width="284.58"
      x="-126.29"
      y="474.87"
    />

    <rect
      :class="{ active: '013456789'.includes(data) }"
      height="32"
      rx="16"
      ry="16"
      transform="translate(-148.48 821.55) rotate(-90)"
      width="284.58"
      x="194.25"
      y="469.02"
    />

    <rect
      :class="{ active: '0235689'.includes(data) }"
      height="32"
      rx="16"
      ry="16"
      width="284.58"
      x="35.96"
      y="627.31"
    />

    <circle :class="{ active: data === ':' }" cx="178.25" cy="174.29" r="19.38" />
    <circle :class="{ active: data === ':' }" cx="178.25" cy="485.02" r="19.38" />
  </svg>
</template>

<script setup>
  defineProps({
    color: String,
    data: String,
  })
</script>

<style scoped>
  svg {
    width: 100px;
    height: 150px;
    filter: drop-shadow(0px 0px 5px yellow);
  }

  rect,
  circle {
    fill: transparent;
  }

  .active {
    fill: v-bind(color);
  }
</style>
