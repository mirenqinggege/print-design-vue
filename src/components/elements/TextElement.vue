<script setup lang="ts">
/**
 * 文本元素组件
 * 支持字体、大小、颜色、对齐等样式
 */
import type { TextElement } from '@/types'

defineProps<{
  element: TextElement
  scale: number
}>()
</script>

<template>
  <div
    class="w-full h-full flex overflow-hidden"
    :style="{
      fontFamily: element.style.fontFamily,
      fontSize: `${element.style.fontSize}px`,
      fontWeight: element.style.fontWeight,
      fontStyle: element.style.fontStyle,
      color: element.style.color,
      textAlign: element.style.textAlign,
      textDecoration: element.style.textDecoration,
      backgroundColor: element.style.backgroundColor,
      lineHeight: element.style.lineHeight,
      alignItems: element.style.verticalAlign === 'top' ? 'flex-start' :
                 element.style.verticalAlign === 'bottom' ? 'flex-end' : 'center',
      wordBreak: 'break-word',
      whiteSpace: 'pre-wrap',
    }"
  >
    {{ element.content }}
  </div>
</template>
