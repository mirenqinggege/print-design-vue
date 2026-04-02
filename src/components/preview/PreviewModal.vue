<script setup lang="ts">
/**
 * 打印预览弹窗组件
 * 显示渲染后的模板效果，支持翻页查看和导出
 */
import { ref, computed, watch, nextTick } from 'vue'
import type { Template } from '@/types'
import { renderTemplate } from '@/services/canvasRenderer'
import { exportToPDFBatch } from '@/utils/export/pdfExport'
import { exportToImageBatch, type ImageFormat } from '@/utils/export/imageExport'

const props = defineProps<{
  modelValue: boolean
  template: Template | null
  dataArray: Record<string, any>[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

// ==================== 状态 ====================

/** 当前页码 */
const currentPage = ref(1)

/** 是否正在加载 */
const isLoading = ref(false)

/** 是否正在导出 */
const isExporting = ref(false)

/** 导出消息 */
const exportMessage = ref('')

/** 预览容器引用 */
const previewContainerRef = ref<HTMLDivElement | null>(null)

/** 当前预览的 HTML */
const previewHtml = ref('')

// ==================== 计算属性 ====================

/** 总页数 */
const totalPages = computed(() => {
  return Math.max(1, props.dataArray.length)
})

/** 是否有数据 */
const hasData = computed(() => props.dataArray.length > 0)

/** 当前页数据 */
const currentData = computed(() => {
  if (!hasData.value) return {}
  return props.dataArray[currentPage.value - 1] || {}
})

/** 是否可以上一页 */
const canPrevPage = computed(() => currentPage.value > 1)

/** 是否可以下一页 */
const canNextPage = computed(() => currentPage.value < totalPages.value)

/** 预览尺寸 */
const previewSize = computed(() => {
  if (!props.template) return { width: 0, height: 0 }
  // 使用 1.5 倍缩放进行预览
  const scale = 1.5
  const MM_TO_PX = 3.7795275591
  return {
    width: props.template.width * MM_TO_PX * scale,
    height: props.template.height * MM_TO_PX * scale,
  }
})

// ==================== 方法 ====================

/**
 * 渲染当前页
 */
async function renderCurrentPage() {
  if (!props.template) return

  isLoading.value = true

  try {
    // 使用 requestAnimationFrame 确保 UI 更新
    await nextTick()

    // 渲染模板
    const html = await renderTemplate(props.template, currentData.value, {
      scale: 1.5,
      dpi: 96,
    })

    previewHtml.value = html
  } finally {
    isLoading.value = false
  }
}

/**
 * 上一页
 */
function prevPage() {
  if (canPrevPage.value) {
    currentPage.value--
    renderCurrentPage()
  }
}

/**
 * 下一页
 */
function nextPage() {
  if (canNextPage.value) {
    currentPage.value++
    renderCurrentPage()
  }
}

/**
 * 跳转到指定页
 */
function goToPage(page: number) {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    renderCurrentPage()
  }
}

// 导出给模板使用
defineExpose({ goToPage })

/**
 * 关闭弹窗
 */
function close() {
  emit('update:modelValue', false)
}

/**
 * 导出 PDF
 */
async function exportPDF() {
  if (!props.template || isExporting.value) return

  isExporting.value = true
  exportMessage.value = '正在生成 PDF...'

  try {
    const dataToExport = hasData.value ? props.dataArray : [{}]
    await exportToPDFBatch(props.template, dataToExport, {
      filename: `${props.template.name || 'template'}.pdf`,
      scale: 2,
      multiPage: true,
    })
    exportMessage.value = 'PDF 导出成功'
    setTimeout(() => {
      exportMessage.value = ''
    }, 2000)
  } catch (error) {
    console.error('PDF 导出失败:', error)
    exportMessage.value = 'PDF 导出失败'
    setTimeout(() => {
      exportMessage.value = ''
    }, 2000)
  } finally {
    isExporting.value = false
  }
}

/**
 * 导出图片
 */
async function exportImage(format: ImageFormat = 'png') {
  if (!props.template || isExporting.value) return

  isExporting.value = true
  exportMessage.value = `正在生成 ${format.toUpperCase()}...`

  try {
    const dataToExport = hasData.value ? props.dataArray : [{}]
    await exportToImageBatch(props.template, dataToExport, {
      filename: props.template.name || 'template',
      format,
      scale: 2,
    })
    exportMessage.value = '图片导出成功'
    setTimeout(() => {
      exportMessage.value = ''
    }, 2000)
  } catch (error) {
    console.error('图片导出失败:', error)
    exportMessage.value = '图片导出失败'
    setTimeout(() => {
      exportMessage.value = ''
    }, 2000)
  } finally {
    isExporting.value = false
  }
}

/**
 * 打印
 */
function print() {
  if (!previewContainerRef.value) return

  const printWindow = window.open('', '_blank')
  if (!printWindow) return

  const printContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>打印 - ${props.template?.name || 'Template'}</title>
      <style>
        @page {
          size: ${props.template?.width}mm ${props.template?.height}mm;
          margin: 0;
        }
        body {
          margin: 0;
          padding: 0;
        }
        .print-page {
          width: ${props.template?.width}mm;
          height: ${props.template?.height}mm;
          page-break-after: always;
          page-break-inside: avoid;
        }
        .print-page:last-child {
          page-break-after: auto;
        }
      </style>
    </head>
    <body>
      ${previewHtml.value}
    </body>
    </html>
  `

  printWindow.document.write(printContent)
  printWindow.document.close()
  printWindow.focus()

  // 等待图片加载完成后打印
  setTimeout(() => {
    printWindow.print()
    printWindow.close()
  }, 500)
}

// ==================== 监听 ====================

// 监听弹窗显示状态
watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      currentPage.value = 1
      renderCurrentPage()
    }
  }
)

// 监听模板或数据变化
watch(
  () => [props.template, props.dataArray],
  () => {
    if (props.modelValue) {
      currentPage.value = 1
      renderCurrentPage()
    }
  },
  { deep: true }
)
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-50 flex items-center justify-center"
        @click.self="close"
      >
        <!-- 遮罩层 -->
        <div class="absolute inset-0 bg-black/50" />

        <!-- 弹窗内容 -->
        <div class="relative bg-white rounded-lg shadow-xl flex flex-col max-w-[90vw] max-h-[90vh]">
          <!-- 头部 -->
          <div class="flex items-center justify-between px-4 py-3 border-b border-gray-200">
            <h3 class="text-lg font-medium text-gray-900">
              打印预览
              <span v-if="template" class="text-sm text-gray-500 ml-2">
                {{ template.name }}
              </span>
            </h3>
            <button
              class="p-1.5 rounded hover:bg-gray-100 text-gray-500"
              @click="close"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- 工具栏 -->
          <div class="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200">
            <!-- 分页控制 -->
            <div class="flex items-center gap-2">
              <button
                class="p-1.5 rounded hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed"
                :disabled="!canPrevPage || isLoading"
                @click="prevPage"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <span class="text-sm text-gray-700">
                {{ currentPage }} / {{ totalPages }}
              </span>
              <button
                class="p-1.5 rounded hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed"
                :disabled="!canNextPage || isLoading"
                @click="nextPage"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <span v-if="!hasData" class="text-xs text-orange-500 ml-2">
                无数据源，使用空数据预览
              </span>
            </div>

            <!-- 导出按钮 -->
            <div class="flex items-center gap-2">
              <span v-if="exportMessage" class="text-sm text-green-600">
                {{ exportMessage }}
              </span>
              <button
                class="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-200 rounded border border-gray-300 disabled:opacity-50"
                :disabled="isExporting"
                @click="exportImage('png')"
              >
                导出 PNG
              </button>
              <button
                class="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-200 rounded border border-gray-300 disabled:opacity-50"
                :disabled="isExporting"
                @click="exportImage('jpeg')"
              >
                导出 JPEG
              </button>
              <button
                class="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-200 rounded border border-gray-300 disabled:opacity-50"
                :disabled="isExporting"
                @click="exportPDF"
              >
                导出 PDF
              </button>
              <button
                class="px-3 py-1.5 text-sm text-white bg-blue-500 hover:bg-blue-600 rounded disabled:opacity-50"
                :disabled="isExporting"
                @click="print"
              >
                打印
              </button>
            </div>
          </div>

          <!-- 预览区域 -->
          <div class="flex-1 overflow-auto p-8 bg-gray-100">
            <div
              v-if="isLoading"
              class="flex items-center justify-center h-64"
            >
              <div class="flex items-center gap-2 text-gray-500">
                <svg class="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>加载中...</span>
              </div>
            </div>

            <div
              v-else-if="template"
              ref="previewContainerRef"
              class="mx-auto bg-white shadow-lg"
              :style="{
                width: `${previewSize.width}px`,
                height: `${previewSize.height}px`,
              }"
              v-html="previewHtml"
            />

            <div
              v-else
              class="flex items-center justify-center h-64 text-gray-500"
            >
              无模板数据
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
