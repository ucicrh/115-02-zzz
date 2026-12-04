<template>
  <div class="slot-card">
    <div class="header">
      <slot name="header"></slot>
    </div>
    <div class="body">
      <slot></slot>
    </div>
    <div class="footer">
      <slot name="footer"></slot>
    </div>
  </div>
</template>



<style scoped>
.slot-card {
  outline: 1px solid black;
  margin: 10px;
  color: white;

  .header,
  .footer {
    background-color: gray;
  }
  .body {
    background-color: black;
  }
}
</style>
