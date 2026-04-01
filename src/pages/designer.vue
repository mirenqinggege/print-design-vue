<script setup lang="ts">
/**
 * 设计器主页面 - 三栏布局
 * 左：元素面板 | 中：画布 | 右：属性面板
 */
import { onMounted, onUnmounted } from 'vue'
import { useTemplateStore } from '@/stores/template'
import { useElementStore } from '@/stores/element'
import Toolbar from '@/components/designer/Toolbar.vue'
import ElementPanel from '@/components/designer/ElementPanel.vue'
import Canvas from '@/components/designer/Canvas.vue'
import PropertyPanel from '@/components/designer/PropertyPanel.vue'

const templateStore = useTemplateStore()
const elementStore = useElementStore()

// 初始化
onMounted(async () => {
  // 加载模板列表
  await templateStore.loadTemplateList()

  // 如果没有当前模板，创建一个新模板
  if (!templateStore.hasTemplate) {
    templateStore.newTemplate()
  }
})

// 键盘快捷键处理
function handleKeydown(e: KeyboardEvent) {
  // Delete / Backspace 删除选中元素
  if ((e.key === 'Delete' || e.key === 'Backspace') && elementStore.hasSelection) {
    // 避免在输入框中触发
    const target = e.target as HTMLElement
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
      return
    }
    elementStore.deleteSelectedElements()
  }

  // Ctrl+A 全选
  if (e.key === 'a' && (e.ctrlKey || e.metaKey)) {
    const target = e.target as HTMLElement
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      return
    }
    e.preventDefault()
    elementStore.selectAll()
  }

  // Escape 取消选中
  if (e.key === 'Escape') {
    elementStore.clearSelection()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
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
