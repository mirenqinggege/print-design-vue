<script setup lang="ts">
/**
 * 画布组件 - 中间画布区域
 * 支持拖拽放置元素、网格背景、元素渲染
 */
import { computed, ref } from 'vue'
import type { ElementType, Element } from '@/types'
import { useTemplateStore } from '@/stores/template'
import { useElementStore } from '@/stores/element'

const templateStore = useTemplateStore()
const elementStore = useElementStore()

const scale = 4 // 1mm = 4px 用于预览
const gridSize = 5 // 网格大小 mm

// 拖拽状态
const isDragging = ref(false)
const dragStartPos = ref({ x: 0, y: 0 })
const elementStartPos = ref({ x: 0, y: 0 })
const draggingElementId = ref<string | null>(null)

// 画布像素尺寸
const canvasStyle = computed(() => {
  const { width, height } = templateStore.templateSize
  return {
    width: `${width * scale}px`,
    height: `${height * scale}px`,
  }
})

// 网格背景
const gridBackground = computed(() => {
  return `
    linear-gradient(to right, #e5e7eb 1px, transparent 1px),
    linear-gradient(to bottom, #e5e7eb 1px, transparent 1px)
  `
})

function onDragOver(event: DragEvent) {
  event.preventDefault()
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'copy'
  }
}

function onDrop(event: DragEvent) {
  event.preventDefault()
  const type = event.dataTransfer?.getData('element-type') as ElementType | undefined
  if (!type) return

  // 计算放置位置（相对于画布）
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const x = (event.clientX - rect.left) / scale
  const y = (event.clientY - rect.top) / scale

  // 使用 elementStore 创建元素
  const element = elementStore.addElement(type, {
    x: Math.round(x),
    y: Math.round(y),
  })

  // 选中新创建的元素
  elementStore.selectElement(element.id)
}

function selectElement(id: string, event: MouseEvent) {
  event.stopPropagation()
  elementStore.selectElement(id, event.ctrlKey || event.metaKey)
}

function clearSelection() {
  elementStore.clearSelection()
}

function isSelected(id: string): boolean {
  return elementStore.selectedElementIds.has(id)
}

// 开始拖拽元素
function startDrag(el: Element, event: MouseEvent) {
  if (el.locked) return

  event.stopPropagation()
  isDragging.value = true
  draggingElementId.value = el.id

  // 记录鼠标起始位置
  dragStartPos.value = { x: event.clientX, y: event.clientY }
  // 记录元素起始位置
  elementStartPos.value = { x: el.x, y: el.y }

  // 选中元素
  elementStore.selectElement(el.id, event.ctrlKey || event.metaKey)

  // 添加全局事件监听
  document.addEventListener('mousemove', onDragMove)
  document.addEventListener('mouseup', onDragEnd)
}

// 拖拽移动
function onDragMove(event: MouseEvent) {
  if (!isDragging.value || !draggingElementId.value) return

  const element = elementStore.getElement(draggingElementId.value!)
  if (!element) return

  // 计算移动距离（像素 -> mm）
  const dx = (event.clientX - dragStartPos.value.x) / scale
  const dy = (event.clientY - dragStartPos.value.y) / scale

  // 获取画布尺寸
  const { width: canvasWidth, height: canvasHeight } = templateStore.templateSize

  // 计算新位置，限制在画布范围内
  const newX = Math.max(0, Math.min(elementStartPos.value.x + dx, canvasWidth - element.width))
  const newY = Math.max(0, Math.min(elementStartPos.value.y + dy, canvasHeight - element.height))

  elementStore.updateElement(draggingElementId.value, {
    x: newX,
    y: newY,
  })
}

// 结束拖拽
function onDragEnd() {
  isDragging.value = false
  draggingElementId.value = null

  // 移除全局事件监听
  document.removeEventListener('mousemove', onDragMove)
  document.removeEventListener('mouseup', onDragEnd)
}
</script>

<template>
  <div class="flex items-center justify-center min-h-full">
    <div
      v-if="templateStore.hasTemplate"
      class="relative bg-white shadow-lg"
      :style="{
        ...canvasStyle,
        backgroundImage: gridBackground,
        backgroundSize: `${gridSize * scale}px ${gridSize * scale}px`,
      }"
      @dragover="onDragOver"
      @drop="onDrop"
      @click="clearSelection"
    >
      <!-- 元素渲染 -->
      <div
        v-for="el in elementStore.elements"
        :key="el.id"
        class="absolute cursor-move select-none"
        :class="[
          el.locked ? 'pointer-events-none' : '',
          isSelected(el.id) ? 'ring-2 ring-blue-500 ring-offset-1' : 'hover:ring-1 hover:ring-blue-300',
          !el.visible ? 'opacity-50' : '',
        ]"
        :style="{
          left: `${el.x * scale}px`,
          top: `${el.y * scale}px`,
          width: `${el.width * scale}px`,
          height: `${el.height * scale}px`,
          transform: `rotate(${el.rotation}deg)`,
          zIndex: el.zIndex,
        }"
        @mousedown="startDrag(el, $event)"
        @click.stop="selectElement(el.id, $event)"
        @mouseenter="elementStore.setHoveredElement(el.id)"
        @mouseleave="elementStore.setHoveredElement(null)"
      >
        <!-- 文本元素 -->
        <div
          v-if="el.type === 'text'"
          class="w-full h-full flex items-center overflow-hidden"
          :style="{
            fontFamily: el.style.fontFamily,
            fontSize: `${el.style.fontSize}px`,
            fontWeight: el.style.fontWeight,
            fontStyle: el.style.fontStyle,
            color: el.style.color,
            textAlign: el.style.textAlign,
            textDecoration: el.style.textDecoration,
            backgroundColor: el.style.backgroundColor,
          }"
        >
          {{ el.content }}
        </div>

        <!-- 图片元素 -->
        <div
          v-else-if="el.type === 'image'"
          class="w-full h-full flex items-center justify-center bg-gray-100 border border-dashed border-gray-300"
        >
          <img
            v-if="el.src"
            :src="el.src"
            class="max-w-full max-h-full"
            :style="{ objectFit: el.fit, opacity: el.opacity }"
          />
          <span v-else class="text-xs text-gray-400">图片</span>
        </div>

        <!-- 条形码元素 -->
        <div
          v-else-if="el.type === 'barcode'"
          class="w-full h-full flex items-center justify-center bg-gray-50 text-xs text-gray-400"
        >
          条形码: {{ el.value }}
        </div>

        <!-- 二维码元素 -->
        <div
          v-else-if="el.type === 'qrcode'"
          class="w-full h-full flex items-center justify-center bg-gray-50 text-xs text-gray-400"
        >
          二维码
        </div>

        <!-- 形状元素 -->
        <div
          v-else-if="el.type === 'shape'"
          class="w-full h-full"
          :style="{
            backgroundColor: el.style.fill,
            border: `${el.style.strokeWidth}px solid ${el.style.stroke}`,
            borderRadius: el.shapeType === 'circle' ? '50%' : `${el.style.radius}px`,
          }"
        />

        <!-- 线条元素 -->
        <div
          v-else-if="el.type === 'line'"
          class="w-full"
          :style="{
            height: `${el.style.strokeWidth}px`,
            backgroundColor: el.style.stroke,
          }"
        />

        <!-- 表格元素 -->
        <div
          v-else-if="el.type === 'table'"
          class="w-full h-full flex items-center justify-center bg-gray-50 text-xs text-gray-400 border border-dashed border-gray-300"
        >
          表格 ({{ el.columns.length }}列)
        </div>
      </div>

      <!-- 画布尺寸标注 -->
      <div class="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs text-gray-500">
        {{ templateStore.templateSize.width }} × {{ templateStore.templateSize.height }} mm
      </div>
    </div>

    <!-- 无模板提示 -->
    <div
      v-else
      class="text-gray-400 text-sm"
    >
      请先创建或打开模板
    </div>
  </div>
</template>
