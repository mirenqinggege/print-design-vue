<script setup lang="ts">
/**
 * 图片元素组件
 * 支持图片上传、objectFit、透明度设置
 */
import { computed } from 'vue'
import type { ImageElement } from '@/types'

const props = defineProps<{
  element: ImageElement
  scale: number
}>()

// 计算图片样式
const imageStyle = computed(() => ({
  objectFit: props.element.fit,
  opacity: props.element.opacity,
  width: '100%',
  height: '100%',
}))

// 是否有图片
const hasImage = computed(() => !!props.element.src)
</script>

<template>
  <div class="w-full h-full overflow-hidden">
    <!-- 有图片时显示图片 -->
    <img
      v-if="hasImage"
      :src="element.src"
      :style="imageStyle"
      class="block"
      alt=""
      draggable="false"
    >
    <!-- 无图片时显示占位 -->
    <div
      v-else
      class="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-8 h-8"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
    </div>
  </div>
</template>
