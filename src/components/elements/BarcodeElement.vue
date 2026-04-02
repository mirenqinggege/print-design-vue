<script setup lang="ts">
/**
 * 条形码元素组件
 * 使用 JsBarcode 生成条形码
 * 支持格式：CODE128, CODE39, EAN13, EAN8, UPC, ITF14 等
 */
import { ref, watch, onMounted, computed } from 'vue'
import JsBarcode from 'jsbarcode'
import type { BarcodeElement } from '@/types'

const props = defineProps<{
  element: BarcodeElement
  scale: number
}>()

const barcodeRef = ref<SVGElement | null>(null)

// 条形码配置
const barcodeOptions = computed(() => {
  const { style } = props.element
  return {
    format: props.element.format,
    lineColor: style.lineColor,
    background: style.background,
    width: style.barWidth,
    height: style.height,
    displayValue: style.displayValue,
    fontSize: style.fontSize,
    textAlign: style.textAlign as 'left' | 'center' | 'right',
    margin: style.margin,
  }
})

// 生成条形码
const generateBarcode = () => {
  if (!barcodeRef.value || !props.element.value) return

  try {
    // 清空现有内容
    barcodeRef.value.innerHTML = ''

    JsBarcode(barcodeRef.value, props.element.value, barcodeOptions.value)
  } catch (error) {
    console.error('条形码生成失败:', error)
    // 显示错误占位
    if (barcodeRef.value) {
      barcodeRef.value.innerHTML = `
        <text x="50%" y="50%" text-anchor="middle" fill="#999" font-size="12">
          无效条形码
        </text>
      `
    }
  }
}

// 监听值和样式变化
watch(
  () => [props.element.value, props.element.style, props.element.format],
  generateBarcode,
  { deep: true }
)

onMounted(generateBarcode)
</script>

<template>
  <div class="w-full h-full flex items-center justify-center overflow-hidden bg-white">
    <svg
      ref="barcodeRef"
      class="max-w-full max-h-full"
    />
  </div>
</template>
