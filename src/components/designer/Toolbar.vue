<script setup lang="ts">
/**
 * 工具栏组件 - 顶部工具栏
 * 包含：保存、预览、打印、导出、撤销/重做等功能
 */
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useTemplateStore } from '@/stores/template'
import { useDataSourceStore } from '@/stores/dataSource'
import { useHistory } from '@/composables/useHistory'
import PreviewModal from '@/components/preview/PreviewModal.vue'

const router = useRouter()
const templateStore = useTemplateStore()
const dataSourceStore = useDataSourceStore()
const { canUndo, canRedo, undo, redo } = useHistory()

const isSaving = ref(false)
const saveMessage = ref('')
const showPreview = ref(false)

const templateName = computed({
  get: () => templateStore.templateName,
  set: (value) => templateStore.updateTemplateInfo({ name: value }),
})

const hasTemplate = computed(() => templateStore.hasTemplate)
const isDirty = computed(() => templateStore.isDirty)

// 当前模板
const currentTemplate = computed(() => templateStore.currentTemplate)

// 预览数据（使用当前选中的数据源数据）
const previewData = computed(() => {
  if (dataSourceStore.selectedDataSource?.data) {
    return dataSourceStore.selectedDataSource.data
  }
  return []
})

async function onSave() {
  if (!hasTemplate.value || isSaving.value) return

  isSaving.value = true
  saveMessage.value = ''
  try {
    await templateStore.saveTemplate()
    saveMessage.value = '已保存'
    setTimeout(() => {
      saveMessage.value = ''
    }, 2000)
  } catch (error) {
    saveMessage.value = '保存失败'
    console.error('保存失败:', error)
  } finally {
    isSaving.value = false
  }
}

function onPreview() {
  if (!hasTemplate.value) return
  showPreview.value = true
}

function onPrint() {
  // 打开预览弹窗，用户可以在弹窗中点击打印
  onPreview()
}

function onExport() {
  // 打开预览弹窗，用户可以在弹窗中选择导出格式
  onPreview()
}

function onUndo() {
  undo()
}

function onRedo() {
  redo()
}

function onZoomIn() {
  // TODO: 放大
  console.log('放大')
}

function onZoomOut() {
  // TODO: 缩小
  console.log('缩小')
}

function goToTemplates() {
  router.push('/templates')
}
</script>

<template>
  <header class="h-12 bg-white border-b border-gray-300 flex items-center px-4 gap-4">
    <!-- 左侧：模板名称 -->
    <div class="flex items-center gap-2">
      <button
        class="p-1.5 rounded hover:bg-gray-100"
        title="返回模板列表"
        @click="goToTemplates"
      >
        <svg
          class="w-4 h-4 text-gray-600"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
      </button>
      <span class="text-sm text-gray-500">模板:</span>
      <input
        v-model="templateName"
        type="text"
        class="px-2 py-1 text-sm border border-transparent hover:border-gray-300 focus:border-blue-500 focus:outline-none rounded"
        :disabled="!hasTemplate"
      >
      <span
        v-if="isDirty"
        class="text-orange-500 text-sm"
        title="未保存"
      >*</span>
      <span
        v-if="saveMessage"
        class="text-green-600 text-xs"
      >{{ saveMessage }}</span>
    </div>

    <!-- 分隔线 -->
    <div class="w-px h-6 bg-gray-300" />

    <!-- 操作按钮组 -->
    <div class="flex items-center gap-1">
      <!-- 撤销/重做 -->
      <button
        class="p-1.5 rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
        :disabled="!canUndo"
        title="撤销 (Ctrl+Z)"
        @click="onUndo"
      >
        <svg
          class="w-4 h-4 text-gray-600"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M3 10h10a5 5 0 0 1 5 5v2M3 10l4-4M3 10l4 4" />
        </svg>
      </button>
      <button
        class="p-1.5 rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
        :disabled="!canRedo"
        title="重做 (Ctrl+Y)"
        @click="onRedo"
      >
        <svg
          class="w-4 h-4 text-gray-600"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M21 10H11a5 5 0 0 0-5 5v2M21 10l-4-4M21 10l-4 4" />
        </svg>
      </button>
    </div>

    <!-- 分隔线 -->
    <div class="w-px h-6 bg-gray-300" />

    <!-- 缩放控制 -->
    <div class="flex items-center gap-1">
      <button
        class="p-1.5 rounded hover:bg-gray-100"
        title="缩小"
        @click="onZoomOut"
      >
        <svg
          class="w-4 h-4 text-gray-600"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35M8 11h6" />
        </svg>
      </button>
      <span class="text-xs text-gray-500 w-12 text-center">100%</span>
      <button
        class="p-1.5 rounded hover:bg-gray-100"
        title="放大"
        @click="onZoomIn"
      >
        <svg
          class="w-4 h-4 text-gray-600"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
        </svg>
      </button>
    </div>

    <!-- 右侧：保存、预览、打印、导出 -->
    <div class="ml-auto flex items-center gap-2">
      <button
        class="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded border border-gray-300 disabled:opacity-50"
        :disabled="!hasTemplate || isSaving"
        @click="onSave"
      >
        {{ isSaving ? '保存中...' : '保存' }}
      </button>
      <button
        class="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded border border-gray-300 disabled:opacity-50"
        :disabled="!hasTemplate"
        @click="onPreview"
      >
        预览
      </button>
      <button
        class="px-3 py-1.5 text-sm text-white bg-blue-500 hover:bg-blue-600 rounded disabled:opacity-50"
        :disabled="!hasTemplate"
        @click="onPrint"
      >
        打印
      </button>
      <button
        class="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded border border-gray-300 disabled:opacity-50"
        :disabled="!hasTemplate"
        @click="onExport"
      >
        导出
      </button>
    </div>
  </header>

  <!-- 预览弹窗 -->
  <PreviewModal
    v-model="showPreview"
    :template="currentTemplate"
    :data-array="previewData"
  />
</template>
