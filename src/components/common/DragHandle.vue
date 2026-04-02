<script setup lang="ts">
/**
 * 拖拽手柄组件
 * 用于选中元素的缩放和旋转
 */
import { computed, ref } from 'vue'

export type HandlePosition = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

export interface ResizeHandle {
  position: HandlePosition
  cursor: string
  x: number // 0-1 相对位置
  y: number // 0-1 相对位置
}

const props = defineProps<{
  elementId: string
  x: number // mm
  y: number // mm
  width: number // mm
  height: number // mm
  rotation: number
  scale: number // 像素/mm 比例
}>()

const emit = defineEmits<{
  resize: [elementId: string, delta: { x?: number; y?: number; width?: number; height?: number }]
  rotate: [elementId: string, angle: number]
  resizeStart: []
  resizeEnd: []
  rotateStart: []
  rotateEnd: []
}>()

// 8个缩放手柄配置
const resizeHandles: ResizeHandle[] = [
  { position: 'nw', cursor: 'nwse-resize', x: 0, y: 0 },
  { position: 'n', cursor: 'ns-resize', x: 0.5, y: 0 },
  { position: 'ne', cursor: 'nesw-resize', x: 1, y: 0 },
  { position: 'e', cursor: 'ew-resize', x: 1, y: 0.5 },
  { position: 'se', cursor: 'nwse-resize', x: 1, y: 1 },
  { position: 's', cursor: 'ns-resize', x: 0.5, y: 1 },
  { position: 'sw', cursor: 'nesw-resize', x: 0, y: 1 },
  { position: 'w', cursor: 'ew-resize', x: 0, y: 0.5 },
]

// 手柄大小（像素）
const handleSize = 8

// 旋转手柄距离（像素）
const rotateHandleDistance = 20

// 拖拽状态
const isResizing = ref(false)
const activeHandle = ref<HandlePosition | null>(null)
const resizeStartPos = ref({ x: 0, y: 0 })
const resizeStartRect = ref({ x: 0, y: 0, width: 0, height: 0 })

const isRotating = ref(false)
const rotateStartAngle = ref(0)
const rotateCenter = ref({ x: 0, y: 0 })

// 计算组件样式
const containerStyle = computed(() => ({
  left: `${props.x * props.scale}px`,
  top: `${props.y * props.scale}px`,
  width: `${props.width * props.scale}px`,
  height: `${props.height * props.scale}px`,
  transform: `rotate(${props.rotation}deg)`,
}))

// 获取手柄位置样式
function getHandleStyle(handle: ResizeHandle) {
  const px = props.width * props.scale * handle.x
  const py = props.height * props.scale * handle.y
  return {
    left: `${px - handleSize / 2}px`,
    top: `${py - handleSize / 2}px`,
    width: `${handleSize}px`,
    height: `${handleSize}px`,
    cursor: handle.cursor,
  }
}

// 计算旋转手柄位置
const rotateHandleStyle = computed(() => ({
  left: `${(props.width * props.scale) / 2 - handleSize / 2}px`,
  top: `${-rotateHandleDistance - handleSize / 2}px`,
  width: `${handleSize}px`,
  height: `${handleSize}px`,
}))

// 选中框边框样式
const borderStyle = computed(() => ({
  width: `${props.width * props.scale}px`,
  height: `${props.height * props.scale}px`,
}))

// 开始缩放
function startResize(handle: HandlePosition, event: MouseEvent) {
  event.stopPropagation()
  event.preventDefault()

  isResizing.value = true
  activeHandle.value = handle
  resizeStartPos.value = { x: event.clientX, y: event.clientY }
  resizeStartRect.value = {
    x: props.x,
    y: props.y,
    width: props.width,
    height: props.height,
  }

  emit('resizeStart')

  document.addEventListener('mousemove', onResizeMove)
  document.addEventListener('mouseup', onResizeEnd)
}

// 缩放移动
function onResizeMove(event: MouseEvent) {
  if (!isResizing.value || !activeHandle.value) return

  // 计算鼠标移动距离（像素 -> mm）
  const dx = (event.clientX - resizeStartPos.value.x) / props.scale
  const dy = (event.clientY - resizeStartPos.value.y) / props.scale

  const handle = activeHandle.value
  const rect = resizeStartRect.value

  let delta: { x?: number; y?: number; width?: number; height?: number } = {}

  // 根据手柄位置计算变化
  // 西侧手柄：x 和 width 变化
  if (handle.includes('w')) {
    const newX = Math.min(rect.x + dx, rect.x + rect.width - 5) // 最小宽度 5mm
    delta.x = newX
    delta.width = rect.width - (newX - rect.x)
  }
  // 东侧手柄：width 变化
  if (handle.includes('e')) {
    delta.width = Math.max(5, rect.width + dx)
  }
  // 北侧手柄：y 和 height 变化
  if (handle.includes('n')) {
    const newY = Math.min(rect.y + dy, rect.y + rect.height - 5) // 最小高度 5mm
    delta.y = newY
    delta.height = rect.height - (newY - rect.y)
  }
  // 南侧手柄：height 变化
  if (handle.includes('s')) {
    delta.height = Math.max(5, rect.height + dy)
  }

  emit('resize', props.elementId, delta)
}

// 结束缩放
function onResizeEnd() {
  isResizing.value = false
  activeHandle.value = null
  emit('resizeEnd')

  document.removeEventListener('mousemove', onResizeMove)
  document.removeEventListener('mouseup', onResizeEnd)
}

// 开始旋转
function startRotate(event: MouseEvent) {
  event.stopPropagation()
  event.preventDefault()

  isRotating.value = true

  // 计算旋转中心（画布坐标）
  const rect = (event.target as HTMLElement)
    .closest('.drag-handle-container')
    ?.getBoundingClientRect()

  if (rect) {
    rotateCenter.value = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    }
  }

  // 计算初始角度
  rotateStartAngle.value = Math.atan2(
    event.clientY - rotateCenter.value.y,
    event.clientX - rotateCenter.value.x
  ) * (180 / Math.PI)

  emit('rotateStart')

  document.addEventListener('mousemove', onRotateMove)
  document.addEventListener('mouseup', onRotateEnd)
}

// 旋转移动
function onRotateMove(event: MouseEvent) {
  if (!isRotating.value) return

  // 计算当前角度
  const currentAngle = Math.atan2(
    event.clientY - rotateCenter.value.y,
    event.clientX - rotateCenter.value.x
  ) * (180 / Math.PI)

  // 计算角度差
  let deltaAngle = currentAngle - rotateStartAngle.value
  const newAngle = props.rotation + deltaAngle

  // 标准化角度到 -180 到 180
  const normalizedAngle = ((newAngle + 180) % 360) - 180

  emit('rotate', props.elementId, normalizedAngle)

  rotateStartAngle.value = currentAngle
}

// 结束旋转
function onRotateEnd() {
  isRotating.value = false
  emit('rotateEnd')

  document.removeEventListener('mousemove', onRotateMove)
  document.removeEventListener('mouseup', onRotateEnd)
}
</script>

<template>
  <div
    class="drag-handle-container absolute pointer-events-none"
    :style="containerStyle"
  >
    <!-- 选中框边框 -->
    <div
      class="absolute border-2 border-blue-500 pointer-events-none"
      :style="borderStyle"
    />

    <!-- 缩放手柄 -->
    <div
      v-for="handle in resizeHandles"
      :key="handle.position"
      class="absolute bg-white border-2 border-blue-500 pointer-events-auto"
      :style="getHandleStyle(handle)"
      @mousedown="startResize(handle.position, $event)"
    />

    <!-- 旋转手柄 -->
    <div
      class="absolute bg-blue-500 rounded-full pointer-events-auto cursor-crosshair"
      :style="rotateHandleStyle"
      @mousedown="startRotate($event)"
    />

    <!-- 旋转连接线 -->
    <div
      class="absolute w-px bg-blue-500 pointer-events-none"
      :style="{
        left: `${(width * scale) / 2}px`,
        top: `${-rotateHandleDistance}px`,
        height: `${rotateHandleDistance}px`,
      }"
    />
  </div>
</template>
