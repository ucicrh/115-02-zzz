<template>
  <v-container>
    <v-row>
      <v-col cols="12">
        <h1 class="text-center">設定</h1>
      </v-col>

      <v-col cols="12">
        <v-radio-group v-model="settings.selectedAlarmId">
          <v-table>
            <thead>
              <tr>
                <th>名稱</th>
                <th>試聽</th>
                <th>選擇</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="alarm in ALARMS" :key="alarm.id">
                <td>{{ alarm.name }}</td>

                <td>
                  <audio controls :src="alarm.file"></audio>
                </td>

                <td>
                  <v-radio :value="alarm.id"></v-radio>
                </td>
              </tr>
            </tbody>
          </v-table>
        </v-radio-group>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ALARMS } from '@/constants/alarms'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
</script>

<route lang="yaml">
meta:
  title: 設定
</route>
