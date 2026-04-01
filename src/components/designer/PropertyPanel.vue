<script setup lang="ts">
/**
 * 属性面板 - 右侧属性编辑区
 * 用于编辑选中元素的属性
 */
import { computed } from 'vue'
import { useElementStore } from '@/stores/element'
import { useTemplateStore } from '@/stores/template'
import type { TextStyle } from '@/types'

const elementStore = useElementStore()
const templateStore = useTemplateStore()

const selectedElement = computed(() => elementStore.singleSelectedElement)
const hasSelection = computed(() => elementStore.hasSelection)

// 更新元素位置
function updatePosition(field: 'x' | 'y', value: number) {
  if (!selectedElement.value) return
  elementStore.updateElement(selectedElement.value.id, { [field]: value })
}

// 更新元素尺寸
function updateSize(field: 'width' | 'height', value: number) {
  if (!selectedElement.value) return
  elementStore.updateElement(selectedElement.value.id, { [field]: value })
}

// 更新文本内容
function updateTextContent(value: string) {
  if (!selectedElement.value || selectedElement.value.type !== 'text') return
  elementStore.updateElement(selectedElement.value.id, { content: value })
}

// 更新文本样式
function updateTextStyle(updates: Partial<TextStyle>) {
  if (!selectedElement.value || selectedElement.value.type !== 'text') return
  elementStore.updateElement(selectedElement.value.id, {
    style: { ...selectedElement.value.style, ...updates },
  })
}

// 删除选中元素
function deleteElement() {
  if (!selectedElement.value) return
  elementStore.deleteElement(selectedElement.value.id)
}

// 复制元素
function duplicateElement() {
  if (!selectedElement.value) return
  const newElement = elementStore.duplicateElement(selectedElement.value.id)
  if (newElement) {
    elementStore.selectElement(newElement.id)
  }
}

// 更新模板信息
function updateTemplateInfo(field: 'name' | 'width' | 'height', value: string | number) {
  templateStore.updateTemplateInfo({ [field]: value })
}
</script>

<template>
  <aside class="w-72 bg-white border-l border-gray-300 flex flex-col">
    <!-- 面板标题 -->
    <div class="px-4 py-3 border-b border-gray-200">
      <h2 class="text-sm font-medium text-gray-700">
        {{ hasSelection ? '元素属性' : '属性' }}
      </h2>
    </div>

    <!-- 无选中状态 -->
    <div
      v-if="!hasSelection"
      class="flex-1 overflow-auto p-4"
    >
      <p class="text-sm text-gray-400 mb-4">请选择一个元素</p>

      <!-- 模板设置 -->
      <div class="space-y-3 pt-4 border-t border-gray-200">
        <h3 class="text-xs font-medium text-gray-500 uppercase">模板设置</h3>

        <label class="block">
          <span class="text-xs text-gray-600">模板名称</span>
          <input
            type="text"
            class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            :value="templateStore.templateName"
            :disabled="!templateStore.hasTemplate"
            @input="updateTemplateInfo('name', ($event.target as HTMLInputElement).value)"
          >
        </label>

        <div class="grid grid-cols-2 gap-3">
          <label class="block">
            <span class="text-xs text-gray-600">宽度 (mm)</span>
            <input
              type="number"
              class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              :value="templateStore.templateSize.width"
              :disabled="!templateStore.hasTemplate"
              min="1"
              @input="updateTemplateInfo('width', Number(($event.target as HTMLInputElement).value))"
            >
          </label>
          <label class="block">
            <span class="text-xs text-gray-600">高度 (mm)</span>
            <input
              type="number"
              class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              :value="templateStore.templateSize.height"
              :disabled="!templateStore.hasTemplate"
              min="1"
              @input="updateTemplateInfo('height', Number(($event.target as HTMLInputElement).value))"
            >
          </label>
        </div>
      </div>
    </div>

    <!-- 属性编辑区域 -->
    <div
      v-else-if="selectedElement"
      class="flex-1 overflow-auto p-4"
    >
      <!-- 位置/尺寸 -->
      <div class="mb-6">
        <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">位置与尺寸</h3>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-gray-600 mb-1">X (mm)</label>
            <input
              type="number"
              class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              :value="selectedElement.x"
              min="0"
              @input="updatePosition('x', Number(($event.target as HTMLInputElement).value))"
            >
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">Y (mm)</label>
            <input
              type="number"
              class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              :value="selectedElement.y"
              min="0"
              @input="updatePosition('y', Number(($event.target as HTMLInputElement).value))"
            >
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">宽度 (mm)</label>
            <input
              type="number"
              class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              :value="selectedElement.width"
              min="1"
              @input="updateSize('width', Number(($event.target as HTMLInputElement).value))"
            >
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">高度 (mm)</label>
            <input
              type="number"
              class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              :value="selectedElement.height"
              min="1"
              @input="updateSize('height', Number(($event.target as HTMLInputElement).value))"
            >
          </div>
        </div>
      </div>

      <!-- 旋转角度 -->
      <div class="mb-6">
        <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">旋转</h3>
        <label class="block text-xs text-gray-600 mb-1">角度 (°)</label>
        <input
          type="number"
          class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
          :value="selectedElement.rotation"
          min="0"
          max="360"
          @input="elementStore.updateElement(selectedElement.id, { rotation: Number(($event.target as HTMLInputElement).value) })"
        >
      </div>

      <!-- 文本元素专属属性 -->
      <template v-if="selectedElement.type === 'text'">
        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">文本内容</h3>
          <textarea
            class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
            rows="3"
            :value="selectedElement.content"
            @input="updateTextContent(($event.target as HTMLTextAreaElement).value)"
          />
        </div>

        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">文本样式</h3>
          <div class="space-y-3">
            <label class="block">
              <span class="text-xs text-gray-600">字体大小</span>
              <input
                type="number"
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.fontSize"
                min="6"
                max="72"
                @input="updateTextStyle({ fontSize: Number(($event.target as HTMLInputElement).value) })"
              >
            </label>
            <label class="block">
              <span class="text-xs text-gray-600">文字颜色</span>
              <input
                type="color"
                class="w-full mt-1 h-8 border border-gray-300 rounded cursor-pointer"
                :value="selectedElement.style.color"
                @input="updateTextStyle({ color: ($event.target as HTMLInputElement).value })"
              >
            </label>
          </div>
        </div>
      </template>

      <!-- 数据绑定（占位） -->
      <div class="mb-6">
        <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">数据绑定</h3>
        <p class="text-sm text-gray-400">选择数据源字段</p>
      </div>

      <!-- 显示条件（占位） -->
      <div class="mb-6">
        <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">显示条件</h3>
        <p class="text-sm text-gray-400">设置元素显示规则</p>
      </div>
    </div>

    <!-- 底部操作 -->
    <div
      v-if="hasSelection && selectedElement"
      class="px-4 py-3 border-t border-gray-200 space-y-2"
    >
      <button
        class="w-full px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded border border-gray-300"
        @click="duplicateElement"
      >
        复制元素
      </button>
      <button
        class="w-full px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded border border-red-200"
        @click="deleteElement"
      >
        删除元素
      </button>
    </div>
  </aside>
</template>
