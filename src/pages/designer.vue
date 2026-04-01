<script setup lang="ts">
/**
 * 打印模板设计器页面
 */

import { onMounted, onUnmounted } from 'vue'
import { useTemplateStore } from '@/stores/template'
import { useElementStore } from '@/stores/element'

const templateStore = useTemplateStore()
const elementStore = useElementStore()

// 初始化
onMounted(async () => {
  // 加载模板列表
  await templateStore.loadTemplateList()

  // 如果没有当前模板，创建一个新模板
  if (!templateStore.hasTemplate) {
    templateStore.newTemplate()
  }
})

// 键盘快捷键处理
function handleKeydown(e: KeyboardEvent) {
  // Delete / Backspace 删除选中元素
  if ((e.key === 'Delete' || e.key === 'Backspace') && elementStore.hasSelection) {
    // 避免在输入框中触发
    const target = e.target as HTMLElement
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
      return
    }
    elementStore.deleteSelectedElements()
  }

  // Ctrl+A 全选
  if (e.key === 'a' && (e.ctrlKey || e.metaKey)) {
    const target = e.target as HTMLElement
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      return
    }
    e.preventDefault()
    elementStore.selectAll()
  }

  // Escape 取消选中
  if (e.key === 'Escape') {
    elementStore.clearSelection()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="designer-page h-screen flex flex-col bg-gray-100">
    <!-- 顶部工具栏 -->
    <header class="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between">
      <div class="flex items-center gap-4">
        <h1 class="text-lg font-semibold text-gray-800">打印模板设计器</h1>
        <span
          v-if="templateStore.templateName"
          class="text-sm text-gray-500"
        >
          {{ templateStore.templateName }}
          <span
            v-if="templateStore.isDirty"
            class="text-orange-500"
          >*</span>
        </span>
      </div>

      <div class="flex items-center gap-2">
        <button
          class="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
          @click="templateStore.newTemplate()"
        >
          新建
        </button>
        <button
          class="px-3 py-1.5 text-sm bg-blue-500 text-white hover:bg-blue-600 rounded transition-colors"
          :disabled="!templateStore.hasTemplate"
          @click="templateStore.saveTemplate()"
        >
          保存
        </button>
      </div>
    </header>

    <!-- 主内容区域 -->
    <div class="flex-1 flex overflow-hidden">
      <!-- 左侧元素面板 -->
      <aside class="w-48 bg-white border-r border-gray-200 p-3">
        <h2 class="text-sm font-medium text-gray-600 mb-3">元素</h2>
        <div class="space-y-1">
          <button
            class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded transition-colors"
            @click="elementStore.addElement('text')"
          >
            📝 文本
          </button>
          <button
            class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded transition-colors"
            @click="elementStore.addElement('image')"
          >
            🖼️ 图片
          </button>
          <button
            class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded transition-colors"
            @click="elementStore.addElement('barcode')"
          >
            📊 条形码
          </button>
          <button
            class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded transition-colors"
            @click="elementStore.addElement('qrcode')"
          >
            📱 二维码
          </button>
          <button
            class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded transition-colors"
            @click="elementStore.addElement('shape')"
          >
            ⬛ 形状
          </button>
          <button
            class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded transition-colors"
            @click="elementStore.addElement('line')"
          >
            ➖ 线条
          </button>
          <button
            class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded transition-colors"
            @click="elementStore.addElement('table')"
          >
            📋 表格
          </button>
        </div>
      </aside>

      <!-- 中间画布区域 -->
      <main class="flex-1 flex items-center justify-center overflow-auto p-8">
        <div
          class="bg-white shadow-lg relative"
          :style="{
            width: `${templateStore.templateSize.width * 3}px`,
            height: `${templateStore.templateSize.height * 3}px`,
          }"
          @click="elementStore.clearSelection()"
        >
          <!-- 元素渲染 -->
          <div
            v-for="element in elementStore.elements"
            :key="element.id"
            class="absolute cursor-move select-none"
            :class="{
              'ring-2 ring-blue-500': elementStore.selectedElementIds.has(element.id),
              'opacity-50': !element.visible,
            }"
            :style="{
              left: `${element.x * 3}px`,
              top: `${element.y * 3}px`,
              width: `${element.width * 3}px`,
              height: `${element.height * 3}px`,
              transform: `rotate(${element.rotation}deg)`,
              zIndex: element.zIndex,
            }"
            @click.stop="elementStore.selectElement(element.id, $event.shiftKey)"
            @mouseenter="elementStore.setHoveredElement(element.id)"
            @mouseleave="elementStore.setHoveredElement(null)"
          >
            <!-- 文本元素 -->
            <div
              v-if="element.type === 'text'"
              class="w-full h-full overflow-hidden"
              :style="{
                fontFamily: element.style.fontFamily,
                fontSize: `${element.style.fontSize * 3}px`,
                fontWeight: element.style.fontWeight,
                fontStyle: element.style.fontStyle,
                textAlign: element.style.textAlign,
                color: element.style.color,
                backgroundColor: element.style.backgroundColor,
                textDecoration: element.style.textDecoration,
              }"
            >
              {{ element.content }}
            </div>

            <!-- 形状元素 -->
            <div
              v-else-if="element.type === 'shape'"
              class="w-full h-full"
              :style="{
                backgroundColor: element.style.fill,
                border: `${element.style.strokeWidth}px solid ${element.style.stroke}`,
                borderRadius: element.shapeType === 'circle' ? '50%' : `${element.style.radius}px`,
              }"
            />

            <!-- 线条元素 -->
            <div
              v-else-if="element.type === 'line'"
              class="w-full"
              :style="{
                height: `${element.style.strokeWidth}px`,
                backgroundColor: element.style.stroke,
                backgroundRepeat: element.style.strokeStyle === 'dashed' ? 'repeat-x' : 'no-repeat',
              }"
            />

            <!-- 占位符 -->
            <div
              v-else
              class="w-full h-full flex items-center justify-center text-gray-400 text-xs border border-dashed border-gray-300"
            >
              {{ element.type }}
            </div>
          </div>
        </div>
      </main>

      <!-- 右侧属性面板 -->
      <aside class="w-64 bg-white border-l border-gray-200 p-3 overflow-y-auto">
        <h2 class="text-sm font-medium text-gray-600 mb-3">属性</h2>

        <div
          v-if="elementStore.singleSelectedElement"
          class="space-y-4"
        >
          <!-- 位置和尺寸 -->
          <div class="space-y-2">
            <h3 class="text-xs font-medium text-gray-500">位置与尺寸</h3>
            <div class="grid grid-cols-2 gap-2">
              <label class="text-xs">
                X (mm)
                <input
                  type="number"
                  class="w-full mt-1 px-2 py-1 border border-gray-300 rounded text-sm"
                  :value="elementStore.singleSelectedElement.x"
                  @input="elementStore.updateElement(elementStore.singleSelectedElement!.id, { x: Number(($event.target as HTMLInputElement).value) })"
                >
              </label>
              <label class="text-xs">
                Y (mm)
                <input
                  type="number"
                  class="w-full mt-1 px-2 py-1 border border-gray-300 rounded text-sm"
                  :value="elementStore.singleSelectedElement.y"
                  @input="elementStore.updateElement(elementStore.singleSelectedElement!.id, { y: Number(($event.target as HTMLInputElement).value) })"
                >
              </label>
              <label class="text-xs">
                宽度 (mm)
                <input
                  type="number"
                  class="w-full mt-1 px-2 py-1 border border-gray-300 rounded text-sm"
                  :value="elementStore.singleSelectedElement.width"
                  @input="elementStore.updateElement(elementStore.singleSelectedElement!.id, { width: Number(($event.target as HTMLInputElement).value) })"
                >
              </label>
              <label class="text-xs">
                高度 (mm)
                <input
                  type="number"
                  class="w-full mt-1 px-2 py-1 border border-gray-300 rounded text-sm"
                  :value="elementStore.singleSelectedElement.height"
                  @input="elementStore.updateElement(elementStore.singleSelectedElement!.id, { height: Number(($event.target as HTMLInputElement).value) })"
                >
              </label>
            </div>
          </div>

          <!-- 文本内容 -->
          <div
            v-if="elementStore.singleSelectedElement.type === 'text'"
            class="space-y-2"
          >
            <h3 class="text-xs font-medium text-gray-500">文本内容</h3>
            <textarea
              class="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              rows="3"
              :value="elementStore.singleSelectedElement.content"
              @input="elementStore.updateElement(elementStore.singleSelectedElement!.id, { content: ($event.target as HTMLTextAreaElement).value })"
            />
          </div>

          <!-- 操作按钮 -->
          <div class="space-y-2 pt-2 border-t border-gray-200">
            <button
              class="w-full px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
              @click="elementStore.duplicateElement(elementStore.singleSelectedElement!.id)"
            >
              复制
            </button>
            <button
              class="w-full px-3 py-1.5 text-sm bg-red-50 text-red-600 hover:bg-red-100 rounded transition-colors"
              @click="elementStore.deleteElement(elementStore.singleSelectedElement!.id)"
            >
              删除
            </button>
          </div>
        </div>

        <div
          v-else
          class="text-sm text-gray-400"
        >
          选择一个元素以编辑其属性
        </div>

        <!-- 模板设置 -->
        <div class="mt-6 pt-4 border-t border-gray-200 space-y-3">
          <h3 class="text-xs font-medium text-gray-500">模板设置</h3>
          <label class="text-xs block">
            模板名称
            <input
              type="text"
              class="w-full mt-1 px-2 py-1 border border-gray-300 rounded text-sm"
              :value="templateStore.templateName"
              @input="templateStore.updateTemplateInfo({ name: ($event.target as HTMLInputElement).value })"
            >
          </label>
          <div class="grid grid-cols-2 gap-2">
            <label class="text-xs">
              宽度 (mm)
              <input
                type="number"
                class="w-full mt-1 px-2 py-1 border border-gray-300 rounded text-sm"
                :value="templateStore.templateSize.width"
                @input="templateStore.updateTemplateInfo({ width: Number(($event.target as HTMLInputElement).value) })"
              >
            </label>
            <label class="text-xs">
              高度 (mm)
              <input
                type="number"
                class="w-full mt-1 px-2 py-1 border border-gray-300 rounded text-sm"
                :value="templateStore.templateSize.height"
                @input="templateStore.updateTemplateInfo({ height: Number(($event.target as HTMLInputElement).value) })"
              >
            </label>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
