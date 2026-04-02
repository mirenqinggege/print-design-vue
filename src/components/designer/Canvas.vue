<script setup lang="ts">
/**
 * 画布组件 - 中间画布区域
 * 支持拖拽放置元素、网格背景、元素渲染、选中缩放旋转
 */
import { computed, ref } from 'vue'
import type { ElementType, Element } from '@/types'
import { useTemplateStore } from '@/stores/template'
import { useElementStore } from '@/stores/element'
import DragHandle from '@/components/common/DragHandle.vue'
import TextElement from '@/components/elements/TextElement.vue'
import ShapeElement from '@/components/elements/ShapeElement.vue'
import LineElement from '@/components/elements/LineElement.vue'
import ImageElement from '@/components/elements/ImageElement.vue'
import BarcodeElement from '@/components/elements/BarcodeElement.vue'
import QRCodeElement from '@/components/elements/QRCodeElement.vue'
import TableElement from '@/components/elements/TableElement.vue'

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

// 单选元素（用于显示手柄）
const singleSelectedElement = computed(() => elementStore.singleSelectedElement)

// 拖拽添加元素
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

// 开始拖拽移动元素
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

// 缩放处理
function onResize(elementId: string, delta: { x?: number; y?: number; width?: number; height?: number }) {
  const updates: Partial<Element> = {}

  if (delta.x !== undefined) updates.x = delta.x
  if (delta.y !== undefined) updates.y = delta.y
  if (delta.width !== undefined) updates.width = delta.width
  if (delta.height !== undefined) updates.height = delta.height

  elementStore.updateElement(elementId, updates)
}

// 旋转处理
function onRotate(elementId: string, angle: number) {
  elementStore.updateElement(elementId, { rotation: angle })
}

// 判断元素类型
function isTextElement(el: Element): el is import('@/types').TextElement {
  return el.type === 'text'
}

function isShapeElement(el: Element): el is import('@/types').ShapeElement {
  return el.type === 'shape'
}

function isLineElement(el: Element): el is import('@/types').LineElement {
  return el.type === 'line'
}

function isImageElement(el: Element): el is import('@/types').ImageElement {
  return el.type === 'image'
}

function isBarcodeElement(el: Element): el is import('@/types').BarcodeElement {
  return el.type === 'barcode'
}

function isQRCodeElement(el: Element): el is import('@/types').QRCodeElement {
  return el.type === 'qrcode'
}

function isTableElement(el: Element): el is import('@/types').TableElement {
  return el.type === 'table'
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
        <TextElement
          v-if="isTextElement(el)"
          :element="el"
          :scale="scale"
        />

        <!-- 图片元素 -->
        <ImageElement
          v-else-if="isImageElement(el)"
          :element="el"
          :scale="scale"
        />

        <!-- 条形码元素 -->
        <BarcodeElement
          v-else-if="isBarcodeElement(el)"
          :element="el"
          :scale="scale"
        />

        <!-- 二维码元素 -->
        <QRCodeElement
          v-else-if="isQRCodeElement(el)"
          :element="el"
          :scale="scale"
        />

        <!-- 形状元素 -->
        <ShapeElement
          v-else-if="isShapeElement(el)"
          :element="el"
          :scale="scale"
        />

        <!-- 线条元素 -->
        <LineElement
          v-else-if="isLineElement(el)"
          :element="el"
          :scale="scale"
        />

        <!-- 表格元素 -->
        <TableElement
          v-else-if="isTableElement(el)"
          :element="el"
          :scale="scale"
        />
      </div>

      <!-- 拖拽手柄（仅当单选时显示） -->
      <DragHandle
        v-if="singleSelectedElement && !singleSelectedElement.locked"
        :element-id="singleSelectedElement.id"
        :x="singleSelectedElement.x"
        :y="singleSelectedElement.y"
        :width="singleSelectedElement.width"
        :height="singleSelectedElement.height"
        :rotation="singleSelectedElement.rotation"
        :scale="scale"
        @resize="onResize"
        @rotate="onRotate"
      />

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
