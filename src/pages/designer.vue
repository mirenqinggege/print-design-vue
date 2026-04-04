<script setup lang="ts">
/**
 * 设计器主页面 - 三栏布局
 * 左：元素面板 | 中：画布 | 右：属性面板
 */
import { onMounted, onUnmounted, ref } from 'vue'
import { useTemplateStore } from '@/stores/template'
import { useElementStore } from '@/stores/element'
import { useDataSourceStore } from '@/stores/dataSource'
import { useHistory } from '@/composables/useHistory'
import { useShortcuts } from '@/composables/useShortcuts'
import Toolbar from '@/components/designer/Toolbar.vue'
import ElementPanel from '@/components/designer/ElementPanel.vue'
import DataSourcePanel from '@/components/designer/DataSourcePanel.vue'
import Canvas from '@/components/designer/Canvas.vue'
import PropertyPanel from '@/components/designer/PropertyPanel.vue'
import Ruler from '@/components/common/Ruler.vue'

const templateStore = useTemplateStore()
const elementStore = useElementStore()
const dataSourceStore = useDataSourceStore()
const { pushState, undo, redo, canUndo, canRedo } = useHistory()

// 启用快捷键
useShortcuts()

// 标尺配置
const rulerVisible = ref(true)
const scale = 4 // 1mm = 4px
const scrollX = ref(0)
const scrollY = ref(0)

// 可视区域尺寸
const containerWidth = ref(0)
const containerHeight = ref(0)
const scrollContainerRef = ref<HTMLElement | null>(null)

// ResizeObserver 用于监听可视区域尺寸
let resizeObserver: ResizeObserver | null = null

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

  // 监听可视区域尺寸变化
  resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      containerWidth.value = entry.contentRect.width
      containerHeight.value = entry.contentRect.height
    }
  })
  if (scrollContainerRef.value) {
    resizeObserver.observe(scrollContainerRef.value)
  }
})

// 滚动处理（用于标尺同步）
function onScroll(event: Event) {
  const target = event.currentTarget as HTMLElement
  scrollX.value = target.scrollLeft
  scrollY.value = target.scrollTop
}

// 键盘快捷键处理（补充部分，主快捷键已在 useShortcuts 中处理）
function handleKeydown(e: KeyboardEvent) {
  const target = e.target as HTMLElement
  const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable

  // Escape 取消选中
  if (e.key === 'Escape') {
    elementStore.clearSelection()
    return
  }

  // 以下快捷键在输入框中不响应
  if (isInput) return

  // Ctrl+S / Cmd+S 保存
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault()
    templateStore.saveTemplate()
    return
  }

  // Ctrl+Z / Cmd+Z 撤销
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
    e.preventDefault()
    if (canUndo.value) {
      undo()
    }
    return
  }

  // Ctrl+Shift+Z / Ctrl+Y 重做
  if ((e.ctrlKey || e.metaKey) && ((e.key === 'z' && e.shiftKey) || e.key === 'y')) {
    e.preventDefault()
    if (canRedo.value) {
      redo()
    }
    return
  }

  // Delete / Backspace 删除选中元素
  if ((e.key === 'Delete' || e.key === 'Backspace') && elementStore.hasSelection) {
    e.preventDefault()
    pushState()
    elementStore.deleteSelectedElements()
    return
  }

  // Ctrl+A 全选
  if (e.key === 'a' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    elementStore.selectAll()
    return
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  resizeObserver?.disconnect()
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

      <!-- 中间画布区域（含标尺） -->
      <main class="flex-1 flex flex-col overflow-hidden">
        <!-- 顶部标尺行 -->
        <div class="flex flex-shrink-0">
          <!-- 左上角空白 -->
          <div v-if="rulerVisible" class="flex-shrink-0 w-6 h-6 bg-gray-100 border-b border-r border-gray-300" />

          <!-- 顶部标尺 -->
          <Ruler
            v-if="rulerVisible"
            orientation="horizontal"
            :length="containerWidth"
            :start-offset="-scrollX"
            :scale="1"
            :unit="scale"
          />
        </div>

        <!-- 左侧标尺 + 画布滚动区域 -->
        <div class="flex-1 flex min-h-0 overflow-hidden">
          <!-- 左侧标尺 -->
          <Ruler
            v-if="rulerVisible"
            orientation="vertical"
            :length="containerHeight"
            :start-offset="-scrollY"
            :scale="1"
            :unit="scale"
          />

          <!-- 画布滚动区域 -->
          <div
            ref="scrollContainerRef"
            class="flex-1 min-w-0 min-h-0 overflow-auto bg-gray-200"
            @scroll="onScroll"
          >
            <Canvas />
          </div>
        </div>
      </main>

      <!-- 右侧属性面板 -->
      <PropertyPanel />
    </div>
  </div>
</template>
