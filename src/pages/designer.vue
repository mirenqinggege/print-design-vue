<script setup lang="ts">
/**
 * 设计器主页面 - 三栏布局
 * 左：元素面板 | 中：画布 | 右：属性面板
 */
import { onMounted, onUnmounted } from 'vue'
import { useTemplateStore } from '@/stores/template'
import { useElementStore } from '@/stores/element'
import { useDataSourceStore } from '@/stores/dataSource'
import { useHistory } from '@/composables/useHistory'
import Toolbar from '@/components/designer/Toolbar.vue'
import ElementPanel from '@/components/designer/ElementPanel.vue'
import DataSourcePanel from '@/components/designer/DataSourcePanel.vue'
import Canvas from '@/components/designer/Canvas.vue'
import PropertyPanel from '@/components/designer/PropertyPanel.vue'

const templateStore = useTemplateStore()
const elementStore = useElementStore()
const dataSourceStore = useDataSourceStore()
const { pushState, undo, redo, canUndo, canRedo } = useHistory()

// 初始化
onMounted(async () => {
  // 加载模板列表
  await templateStore.loadTemplateList()

  // 加载数据源列表
  await dataSourceStore.loadDataSources()

  // 如果没有当前模板，创建一个新模板
  if (!templateStore.hasTemplate) {
    templateStore.newTemplate()
  }
})

// 键盘快捷键处理
function handleKeydown(e: KeyboardEvent) {
  const target = e.target as HTMLElement
  const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable

  // Ctrl+S / Cmd+S 保存
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault()
    templateStore.saveTemplate()
    return
  }

  // Ctrl+Z / Cmd+Z 撤销
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
    if (isInput) return
    e.preventDefault()
    if (canUndo.value) {
      undo()
    }
    return
  }

  // Ctrl+Shift+Z / Ctrl+Y 重做
  if ((e.ctrlKey || e.metaKey) && ((e.key === 'z' && e.shiftKey) || e.key === 'y')) {
    if (isInput) return
    e.preventDefault()
    if (canRedo.value) {
      redo()
    }
    return
  }

  // Delete / Backspace 删除选中元素
  if ((e.key === 'Delete' || e.key === 'Backspace') && elementStore.hasSelection) {
    if (isInput) return
    e.preventDefault()
    pushState()
    elementStore.deleteSelectedElements()
    return
  }

  // Ctrl+A 全选
  if (e.key === 'a' && (e.ctrlKey || e.metaKey)) {
    if (isInput) return
    e.preventDefault()
    elementStore.selectAll()
    return
  }

  // Escape 取消选中
  if (e.key === 'Escape') {
    elementStore.clearSelection()
    return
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
      <!-- 左侧面板（元素 + 数据源） -->
      <DataSourcePanel>
        <ElementPanel />
      </DataSourcePanel>

      <!-- 中间画布区域 -->
      <main class="flex-1 overflow-auto bg-gray-200 p-4">
        <Canvas />
      </main>

      <!-- 右侧属性面板 -->
      <PropertyPanel />
    </div>
  </div>
</template>
