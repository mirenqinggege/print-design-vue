<script setup lang="ts">
/**
 * 形状元素组件
 * 支持矩形、圆形、椭圆、三角形
 */
import { computed } from 'vue'
import type { ShapeElement } from '@/types'

const props = defineProps<{
  element: ShapeElement
  scale: number
}>()

// 计算形状样式
const shapeStyle = computed(() => {
  const { shapeType, style } = props.element

  const base: Record<string, string> = {
    backgroundColor: style.fill,
    border: `${style.strokeWidth}px solid ${style.stroke}`,
  }

  switch (shapeType) {
    case 'circle':
      return { ...base, borderRadius: '50%' }
    case 'ellipse':
      return { ...base, borderRadius: '50%' }
    case 'rect':
      return { ...base, borderRadius: `${style.radius}px` }
    default:
      return { ...base, borderRadius: `${style.radius}px` }
  }
})
</script>

<template>
  <div
    class="w-full h-full"
    :style="shapeStyle"
  />
</template>
