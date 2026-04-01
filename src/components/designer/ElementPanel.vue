<script setup lang="ts">
/**
 * 元素面板 - 左侧拖拽元素列表
 * 支持拖拽元素到画布创建实例
 */
import type { ElementType } from '@/types'

interface ElementItem {
  type: ElementType
  label: string
  icon: string
}

const elementList: ElementItem[] = [
  { type: 'text', label: '文本', icon: 'T' },
  { type: 'image', label: '图片', icon: '🖼' },
  { type: 'barcode', label: '条形码', icon: '|||' },
  { type: 'qrcode', label: '二维码', icon: '▣' },
  { type: 'shape', label: '形状', icon: '□' },
  { type: 'table', label: '表格', icon: '▦' },
  { type: 'line', label: '线条', icon: '—' },
]

function onDragStart(event: DragEvent, item: ElementItem) {
  if (!event.dataTransfer) return
  event.dataTransfer.setData('element-type', item.type)
  event.dataTransfer.effectAllowed = 'copy'
}
</script>

<template>
  <aside class="w-56 bg-white border-r border-gray-300 flex flex-col">
    <!-- 面板标题 -->
    <div class="px-4 py-3 border-b border-gray-200">
      <h2 class="text-sm font-medium text-gray-700">元素</h2>
    </div>

    <!-- 元素列表 -->
    <div class="flex-1 overflow-auto p-2">
      <div
        v-for="item in elementList"
        :key="item.type"
        draggable="true"
        class="flex items-center gap-3 px-3 py-2.5 mb-1 rounded-md cursor-grab
               hover:bg-blue-50 hover:text-blue-600
               active:cursor-grabbing select-none"
        @dragstart="onDragStart($event, item)"
      >
        <span class="w-8 h-8 flex items-center justify-center bg-gray-100 rounded text-base">
          {{ item.icon }}
        </span>
        <span class="text-sm">{{ item.label }}</span>
      </div>
    </div>

    <!-- 提示信息 -->
    <div class="px-4 py-3 border-t border-gray-200 text-xs text-gray-500">
      拖拽元素到画布
    </div>
  </aside>
</template>
