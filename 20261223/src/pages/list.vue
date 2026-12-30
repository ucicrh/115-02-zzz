<template>
  <v-container>
    <v-row>
      <v-col cols="12">
        <h1 class="text-center">未完成</h1>
      </v-col>

      <v-col cols="12">
        <v-text-field
          ref="newItemTextField"
          v-model="newItem"
          append-icon="mdi-plus"
          clearable
          hint="三個字以上才能新增"
          label="新增事項"
          :rules="[rules.required(), rules.minLength(3)]"
          variant="outlined"
          @click:append="addItem"
          @keydown.enter="addItem"
          @update:focused="onNewItemFocusUpdate"
        />

        <v-table>
          <thead>
            <tr>
              <th>名稱</th>
              <th>操作</th>
            </tr>
          </thead>

          <tbody>
            <list-item
              v-for="item in list.items"
              :key="item.id"
              :item="item"
              @delete="list.delItem(item.id)"
              @update="(text) => list.editItem(item.id, text)"
            />

            <tr v-if="list.items.length === 0">
              <td colspan="2">沒有事項</td>
            </tr>
          </tbody>
        </v-table>
      </v-col>

      <v-col cols="12">
        <h1 class="text-center">已完成</h1>
      </v-col>

      <v-col cols="12">
        <v-table>
          <thead>
            <tr>
              <th>名稱</th>
              <th>操作</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="item in list.finishedItems" :key="item.id">
              <td>{{ item.text }}</td>

              <td>
                <v-btn icon="mdi-delete" @click="list.delFinishedItem(item.id)"></v-btn>
              </td>
            </tr>

            <tr v-if="list.finishedItems.length === 0">
              <td colspan="2">沒有事項</td>
            </tr>
          </tbody>
        </v-table>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { nextTick, ref, useTemplateRef } from 'vue'
import { useRules } from 'vuetify'
import ListItem from '@/components/ListItem.vue'
import { useListStore } from '@/stores/list'

const rules = useRules()
const list = useListStore()

const newItem = ref('')
const newItemTextField = useTemplateRef('newItemTextField')

const addItem = () => {
  if (!newItemTextField.value.isValid) return

  list.addItem(newItem.value)

  newItemTextField.value.reset()
}

const onNewItemFocusUpdate = async (focus) => {
  if (!focus && !newItem.value) {
    await nextTick()
    newItemTextField.value.resetValidation()
  }
}
</script>

<route lang="yaml">
meta:
  title: 事項
</route>
