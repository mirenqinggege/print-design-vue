<script setup lang="ts">
/**
 * 画布组件 - 中间画布区域
 * 支持拖拽放置元素、网格背景、元素渲染
 */
import { ref, computed } from 'vue'
import type { ElementType, Element } from '@/types'

const canvasWidth = 400 // mm
const canvasHeight = 300 // mm
const scale = 4 // 1mm = 4px 用于预览
const gridSize = 5 // 网格大小 mm

const elements = ref<Element[]>([])
const selectedIds = ref<string[]>([])

// 画布像素尺寸
const canvasStyle = computed(() => ({
  width: `${canvasWidth * scale}px`,
  height: `${canvasHeight * scale}px`,
}))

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

  // 创建新元素
  const newElement = createElement(type, x, y)
  elements.value.push(newElement)
  selectedIds.value = [newElement.id]
}

function createElement(type: ElementType, x: number, y: number): Element {
  const id = `el-${Date.now()}`
  const base = {
    id,
    x: Math.round(x),
    y: Math.round(y),
    rotation: 0,
    locked: false,
    visible: true,
    zIndex: elements.value.length,
  }

  switch (type) {
    case 'text':
      return {
        ...base,
        type: 'text',
        width: 50,
        height: 10,
        content: '文本内容',
        style: {
          fontFamily: 'Arial',
          fontSize: 12,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textAlign: 'left',
          verticalAlign: 'top',
          color: '#000000',
          lineHeight: 1.2,
          textDecoration: 'none',
        },
      }
    case 'image':
      return {
        ...base,
        type: 'image',
        width: 40,
        height: 40,
        src: '',
        fit: 'contain',
        opacity: 1,
      }
    case 'barcode':
      return {
        ...base,
        type: 'barcode',
        width: 60,
        height: 20,
        value: '12345678',
        format: 'CODE128',
        style: {
          lineColor: '#000000',
          background: '#FFFFFF',
          barWidth: 2,
          height: 60,
          displayValue: true,
          fontSize: 12,
          textAlign: 'center',
          margin: 2,
        },
      }
    case 'qrcode':
      return {
        ...base,
        type: 'qrcode',
        width: 30,
        height: 30,
        value: 'https://example.com',
        style: {
          colorDark: '#000000',
          colorLight: '#FFFFFF',
          errorCorrectionLevel: 'M',
          margin: 2,
        },
      }
    case 'shape':
      return {
        ...base,
        type: 'shape',
        width: 40,
        height: 40,
        shapeType: 'rect',
        style: {
          fill: '#FFFFFF',
          stroke: '#000000',
          strokeWidth: 1,
          radius: 0,
        },
      }
    case 'table':
      return {
        ...base,
        type: 'table',
        width: 80,
        height: 40,
        columns: [
          { key: 'col1', title: '列1', width: 50 },
          { key: 'col2', title: '列2', width: 50 },
        ],
        style: {
          headerStyle: { backgroundColor: '#F3F4F6' },
          cellStyle: {},
          borderWidth: 1,
          borderColor: '#D1D5DB',
          showHeader: true,
        },
      }
    case 'line':
      return {
        ...base,
        type: 'line',
        width: 50,
        height: 1,
        style: {
          stroke: '#000000',
          strokeWidth: 1,
          strokeStyle: 'solid',
        },
      }
  }
}

function selectElement(id: string, event: MouseEvent) {
  event.stopPropagation()
  if (event.ctrlKey || event.metaKey) {
    // 多选
    const index = selectedIds.value.indexOf(id)
    if (index > -1) {
      selectedIds.value.splice(index, 1)
    } else {
      selectedIds.value.push(id)
    }
  } else {
    selectedIds.value = [id]
  }
}

function clearSelection() {
  selectedIds.value = []
}

function isSelected(id: string): boolean {
  return selectedIds.value.includes(id)
}
</script>

<template>
  <div class="flex items-center justify-center min-h-full">
    <div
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
        v-for="el in elements"
        :key="el.id"
        class="absolute cursor-move"
        :class="[
          el.locked ? 'pointer-events-none' : '',
          isSelected(el.id) ? 'ring-2 ring-blue-500 ring-offset-1' : 'hover:ring-1 hover:ring-blue-300',
        ]"
        :style="{
          left: `${el.x * scale}px`,
          top: `${el.y * scale}px`,
          width: `${el.width * scale}px`,
          height: `${el.height * scale}px`,
          transform: `rotate(${el.rotation}deg)`,
          zIndex: el.zIndex,
        }"
        @click="selectElement(el.id, $event)"
      >
        <!-- 文本元素 -->
        <div
          v-if="el.type === 'text'"
          class="w-full h-full flex items-center overflow-hidden"
          :style="{
            fontFamily: el.style.fontFamily,
            fontSize: `${el.style.fontSize * scale / 4}px`,
            fontWeight: el.style.fontWeight,
            fontStyle: el.style.fontStyle,
            color: el.style.color,
            textAlign: el.style.textAlign,
            textDecoration: el.style.textDecoration,
          }"
        >
          {{ el.content }}
        </div>

        <!-- 形状元素 -->
        <div
          v-else-if="el.type === 'shape'"
          class="w-full h-full"
          :style="{
            backgroundColor: el.style.fill,
            border: `${el.style.strokeWidth}px solid ${el.style.stroke}`,
            borderRadius: el.shapeType === 'rect' ? `${el.style.radius}px` : el.shapeType === 'circle' ? '50%' : '0',
          }"
        />

        <!-- 线条元素 -->
        <div
          v-else-if="el.type === 'line'"
          class="w-full"
          :style="{
            height: `${el.style.strokeWidth}px`,
            backgroundColor: el.style.stroke,
            borderStyle: el.style.strokeStyle,
          }"
        />

        <!-- 其他元素占位 -->
        <div
          v-else
          class="w-full h-full flex items-center justify-center text-xs text-gray-400 bg-gray-50 border border-dashed border-gray-300"
        >
          {{ el.type }}
        </div>
      </div>

      <!-- 画布尺寸标注 -->
      <div class="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs text-gray-500">
        {{ canvasWidth }} × {{ canvasHeight }} mm
      </div>
    </div>
  </div>
</template>
