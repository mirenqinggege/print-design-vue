<script setup lang="ts">
import { useAppStore } from '@/stores'

const appStore = useAppStore()
</script>

<template>
  <div class="home">
    <h1>首页</h1>
    <p>计数器: {{ appStore.count }}</p>
    <button @click="appStore.increment">增加</button>
  </div>
</template>

<style scoped>
.home {
  text-align: center;
  padding: 20px;
}

button {
  margin-top: 10px;
  padding: 8px 16px;
  cursor: pointer;
}
</style>
