<script setup lang="ts">
/**
 * 设计器主页面 - 三栏布局
 * 左：元素面板 | 中：画布 | 右：属性面板
 */
import Toolbar from '@/components/designer/Toolbar.vue'
import ElementPanel from '@/components/designer/ElementPanel.vue'
import Canvas from '@/components/designer/Canvas.vue'
import PropertyPanel from '@/components/designer/PropertyPanel.vue'
</script>

<template>
  <div class="h-screen flex flex-col bg-gray-100 overflow-hidden">
    <!-- 顶部工具栏 -->
    <Toolbar />

    <!-- 主体区域：三栏布局 -->
    <div class="flex-1 flex overflow-hidden">
      <!-- 左侧元素面板 -->
      <ElementPanel />

      <!-- 中间画布区域 -->
      <main class="flex-1 overflow-auto bg-gray-200 p-4">
        <Canvas />
      </main>

      <!-- 右侧属性面板 -->
      <PropertyPanel />
    </div>
  </div>
</template>
