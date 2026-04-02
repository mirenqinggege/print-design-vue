<script setup lang="ts">
/**
 * 二维码元素组件
 * 使用 qrcode 库生成二维码
 * 支持前景色、背景色、容错级别、边距设置
 */
import { ref, watch, onMounted, computed } from 'vue'
import QRCode from 'qrcode'
import type { QRCodeElement } from '@/types'

const props = defineProps<{
  element: QRCodeElement
  scale: number
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)

// 二维码配置
const qrOptions = computed(() => {
  const { style } = props.element
  return {
    color: {
      dark: style.colorDark,
      light: style.colorLight,
    },
    errorCorrectionLevel: style.errorCorrectionLevel,
    margin: style.margin,
    width: Math.min(props.element.width, props.element.height) * props.scale,
  }
})

// 生成二维码
const generateQRCode = async () => {
  if (!canvasRef.value || !props.element.value) return

  try {
    await QRCode.toCanvas(canvasRef.value, props.element.value, qrOptions.value)
  } catch (error) {
    console.error('二维码生成失败:', error)
    // 显示错误占位
    if (canvasRef.value) {
      const ctx = canvasRef.value.getContext('2d')
      if (ctx) {
        ctx.fillStyle = '#f3f4f6'
        ctx.fillRect(0, 0, canvasRef.value.width, canvasRef.value.height)
        ctx.fillStyle = '#9ca3af'
        ctx.font = '12px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('无效二维码', canvasRef.value.width / 2, canvasRef.value.height / 2)
      }
    }
  }
}

// 监听值和样式变化
watch(
  () => [props.element.value, props.element.style, props.element.width, props.element.height],
  generateQRCode,
  { deep: true }
)

onMounted(generateQRCode)
</script>

<template>
  <div class="w-full h-full flex items-center justify-center overflow-hidden bg-white">
    <canvas
      ref="canvasRef"
      class="max-w-full max-h-full"
    />
  </div>
</template>
