<script setup lang="ts">
/**
 * 线条元素组件
 * 支持实线、虚线、点线
 */
import { computed } from 'vue'
import type { LineElement } from '@/types'

const props = defineProps<{
  element: LineElement
  scale: number
}>()

// 线条样式
const lineStyle = computed(() => {
  const { style } = props.element

  return {
    height: `${style.strokeWidth}px`,
    backgroundColor: style.stroke,
    backgroundRepeat: 'repeat-x',
    // 虚线和点线使用渐变模拟
    backgroundImage:
      style.strokeStyle === 'dashed'
        ? `repeating-linear-gradient(90deg, ${style.stroke} 0, ${style.stroke} 8px, transparent 8px, transparent 12px)`
        : style.strokeStyle === 'dotted'
        ? `repeating-linear-gradient(90deg, ${style.stroke} 0, ${style.stroke} 3px, transparent 3px, transparent 6px)`
        : 'none',
  }
})
</script>

<template>
  <div
    class="w-full"
    :style="lineStyle"
  />
</template>
