<template>
  <v-app>
    <v-app-bar color="primary">
      <v-container class="d-flex align-center">
        <v-app-bar-title>番茄鐘</v-app-bar-title>

        <v-btn v-for="link in links" :key="link.to" :prepend-icon="link.icon" :to="link.to">
          {{ link.text }}
        </v-btn>
      </v-container>
    </v-app-bar>

    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<script setup>
const links = [
  { icon: 'mdi-home', to: '/', text: '首頁' },
  { icon: 'mdi-format-list-checkbox', to: '/list', text: '事項' },
  { icon: 'mdi-cog', to: '/settings', text: '設定' },
]
</script>
