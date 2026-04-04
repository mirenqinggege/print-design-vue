<script setup lang="ts">
/**
 * 标尺组件
 * 用于显示水平和垂直刻度尺
 */

import { ref, computed, watch, onMounted } from 'vue'

const props = defineProps<{
  /** 方向：水平或垂直 */
  orientation: 'horizontal' | 'vertical'
  /** 标尺长度 (px) */
  length: number
  /** 起始偏移 (px) */
  startOffset: number
  /** 缩放比例 */
  scale: number
  /** 单位换算：1mm 对应多少 px */
  unit: number
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)

// 画布尺寸
const canvasWidth = computed(() => {
  return props.orientation === 'horizontal' ? props.length : 24
})

const canvasHeight = computed(() => {
  return props.orientation === 'vertical' ? props.length : 24
})

// 每毫米像素数（考虑缩放）
const pxPerMm = computed(() => props.unit * props.scale)

// 绘制标尺
function drawRuler() {
  const canvas = canvasRef.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const isHorizontal = props.orientation === 'horizontal'
  const width = isHorizontal ? props.length : 24
  const height = isHorizontal ? 24 : props.length

  // 清空画布
  ctx.clearRect(0, 0, width, height)

  // 设置背景
  ctx.fillStyle = '#f5f5f5'
  ctx.fillRect(0, 0, width, height)

  // 绘制边框线
  ctx.strokeStyle = '#ddd'
  ctx.lineWidth = 1
  if (isHorizontal) {
    ctx.beginPath()
    ctx.moveTo(0, height - 0.5)
    ctx.lineTo(width, height - 0.5)
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.moveTo(width - 0.5, 0)
    ctx.lineTo(width - 0.5, height)
    ctx.stroke()
  }

  // 计算可见范围（毫米）
  const startMm = Math.floor(-props.startOffset / pxPerMm.value)
  const endMm = Math.ceil((props.length - props.startOffset) / pxPerMm.value)

  // 设置文字样式
  ctx.font = '9px sans-serif'
  ctx.fillStyle = '#666'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  // 绘制刻度
  for (let mm = startMm; mm <= endMm; mm++) {
    // 计算刻度位置
    const pos = mm * pxPerMm.value + props.startOffset

    // 跳过不可见的刻度
    if (pos < 0 || pos > (isHorizontal ? width : height)) continue

    // 确定刻度类型和长度
    let tickLength = 0
    let showLabel = false

    if (mm % 10 === 0) {
      // 厘米刻度
      tickLength = 12
      showLabel = true
    } else if (mm % 5 === 0) {
      // 5mm 刻度
      tickLength = 8
    } else {
      // 1mm 刻度
      tickLength = 4
    }

    // 绘制刻度线
    ctx.strokeStyle = mm % 10 === 0 ? '#333' : mm % 5 === 0 ? '#666' : '#999'
    ctx.lineWidth = mm % 10 === 0 ? 1 : 0.5
    ctx.beginPath()

    if (isHorizontal) {
      ctx.moveTo(pos, height - tickLength)
      ctx.lineTo(pos, height)
    } else {
      ctx.moveTo(width - tickLength, pos)
      ctx.lineTo(width, pos)
    }
    ctx.stroke()

    // 绘制标签
    if (showLabel && mm >= 0) {
      const label = mm / 10
      if (isHorizontal) {
        ctx.fillText(String(label), pos, 8)
      } else {
        ctx.save()
        ctx.translate(8, pos)
        ctx.rotate(-Math.PI / 2)
        ctx.fillText(String(label), 0, 0)
        ctx.restore()
      }
    }
  }
}

// 监听变化重绘
watch(
  () => [props.length, props.startOffset, props.scale, props.unit],
  () => {
    requestAnimationFrame(drawRuler)
  }
)

onMounted(() => {
  drawRuler()
})
</script>

<template>
  <div class="ruler" :class="orientation">
    <canvas ref="canvasRef" :width="canvasWidth" :height="canvasHeight" />
  </div>
</template>

<style scoped>
.ruler {
  flex-shrink: 0;
  background-color: #f5f5f5;
  user-select: none;
  pointer-events: none;
}

.ruler.horizontal {
  height: 24px;
  border-bottom: 1px solid #ddd;
}

.ruler.vertical {
  width: 24px;
  border-right: 1px solid #ddd;
}

canvas {
  display: block;
}
</style>
