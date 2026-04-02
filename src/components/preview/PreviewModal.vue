<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="modelValue" class="fixed inset-0 z-50 flex items-center justify-center">
        <!-- 遮罩层 -->
        <div class="absolute inset-0 bg-black bg-opacity-50" @click="handleClose"></div>

        <!-- 弹窗内容 -->
        <div class="relative bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] flex flex-col">
          <!-- 头部 -->
          <div class="flex items-center justify-between px-6 py-4 border-b">
            <h2 class="text-xl font-semibold">打印预览 - {{ template?.name }}</h2>
            <button
              class="text-gray-400 hover:text-gray-600 transition-colors"
              @click="handleClose"
            >
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- 主体内容 -->
          <div class="flex-1 overflow-hidden flex">
            <!-- 左侧：预览区域 -->
            <div class="flex-1 bg-gray-100 overflow-auto p-8">
              <div
                class="bg-white shadow-lg mx-auto relative"
                :style="previewContainerStyle"
              >
                <!-- 预览内容 -->
                <div
                  v-if="previewData"
                  class="preview-content"
                  :style="previewContentStyle"
                >
                  <!-- 这里将渲染实际的打印内容 -->
                  <div ref="previewRef" class="w-full h-full relative">
                    <!-- 元素渲染 -->
                    <template v-for="element in template?.elements" :key="element.id">
                      <PreviewElement
                        :element="element"
                        :data="previewData"
                        :scale="previewScale"
                      />
                    </template>
                  </div>
                </div>

                <!-- 空状态 -->
                <div v-else class="flex items-center justify-center h-full text-gray-500">
                  暂无预览数据
                </div>
              </div>

              <!-- 缩放控制 -->
              <div class="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-white rounded-full shadow-lg px-4 py-2 flex items-center space-x-4">
                <button
                  class="p-1 hover:bg-gray-100 rounded"
                  @click="decreaseScale"
                  :disabled="previewScale <= 0.5"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 12H4" />
                  </svg>
                </button>
                <span class="text-sm font-medium min-w-[60px] text-center">{{ Math.round(previewScale * 100) }}%</span>
                <button
                  class="p-1 hover:bg-gray-100 rounded"
                  @click="increaseScale"
                  :disabled="previewScale >= 2"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                  </svg>
                </button>
              </div>
            </div>

            <!-- 右侧：数据选择和打印设置 -->
            <div class="w-80 border-l flex flex-col bg-white">
              <!-- 数据选择 -->
              <div class="p-4 border-b">
                <h3 class="text-sm font-medium text-gray-700 mb-3">预览数据</h3>
                <select
                  v-model="selectedDataIndex"
                  class="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option v-for="(item, index) in dataList" :key="index" :value="index">
                    {{ getItemDisplayText(item, index) }}
                  </option>
                </select>
                <p class="text-xs text-gray-500 mt-2">
                  共 {{ dataList.length }} 条数据
                </p>
              </div>

              <!-- 打印设置 -->
              <div class="flex-1 overflow-y-auto">
                <PrintSettings
                  ref="printSettingsRef"
                  :is-printing="isPrinting"
                  @print="handlePrint"
                  @export-pdf="handleExportPDF"
                />
              </div>

              <!-- 批量打印按钮 -->
              <div class="p-4 border-t">
                <button
                  class="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                  @click="showBatchPrintModal = true"
                >
                  批量打印 ({{ dataList.length }})
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 批量打印弹窗 -->
    <BatchPrintModal
      v-model="showBatchPrintModal"
      :template="template"
      :data-list="dataList"
      :display-field="displayField"
      @complete="handleBatchComplete"
      @cancel="handleBatchCancel"
    />
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { CSSProperties } from 'vue'
import { printService } from '@/services/printService'
import type { Template, PrintConfig } from '@/types'
import type { PrintSettings as PrintSettingsType } from './PrintSettings.vue'
import PrintSettings from './PrintSettings.vue'
import BatchPrintModal from './BatchPrintModal.vue'
import PreviewElement from './PreviewElement.vue'

const props = defineProps<{
  modelValue: boolean
  template: Template | null
  dataList: Record<string, any>[]
  displayField?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

// 引用
const printSettingsRef = ref<InstanceType<typeof PrintSettings>>()
const previewRef = ref<HTMLElement>()

// 状态
const selectedDataIndex = ref(0)
const previewScale = ref(1)
const isPrinting = ref(false)
const showBatchPrintModal = ref(false)

// 计算属性
const previewData = computed(() => {
  if (props.dataList.length === 0) return null
  return props.dataList[selectedDataIndex.value] || props.dataList[0]
})

const previewContainerStyle = computed<CSSProperties>(() => {
  if (!props.template) return {}

  const width = props.template.width * 3.78 * previewScale.value // mm to px (approximate)
  const height = props.template.height * 3.78 * previewScale.value

  return {
    width: `${width}px`,
    height: `${height}px`,
    minWidth: `${width}px`,
    minHeight: `${height}px`
  }
})

const previewContentStyle = computed<CSSProperties>(() => {
  if (!props.template) return {}

  return {
    width: '100%',
    height: '100%',
    position: 'relative'
  }
})

/**
 * 获取数据显示文本
 */
function getItemDisplayText(item: Record<string, any>, index: number): string {
  if (props.displayField && item[props.displayField]) {
    return `#${index + 1} - ${item[props.displayField]}`
  }

  const priorityFields = ['name', 'title', 'orderNo', 'id', 'code']
  for (const field of priorityFields) {
    if (item[field]) {
      return `#${index + 1} - ${item[field]}`
    }
  }

  return `数据项 #${index + 1}`
}

/**
 * 增加缩放比例
 */
function increaseScale() {
  if (previewScale.value < 2) {
    previewScale.value = Math.min(2, previewScale.value + 0.1)
  }
}

/**
 * 减少缩放比例
 */
function decreaseScale() {
  if (previewScale.value > 0.5) {
    previewScale.value = Math.max(0.5, previewScale.value - 0.1)
  }
}

/**
 * 处理打印
 */
async function handlePrint(settings: PrintSettingsType) {
  if (!props.template || !previewData.value) return

  isPrinting.value = true

  try {
    const printConfig: PrintConfig = {
      copies: settings.copies,
      paperSize: getPaperDimensions(settings.paperSize),
      orientation: settings.orientation,
      margins: { ...settings.margins }
    }

    const task = {
      id: `preview-print-${Date.now()}`,
      template: props.template,
      data: previewData.value,
      config: printConfig
    }

    const result = await printService.print(task, settings.printer, settings.silent)

    if (result.success) {
      alert('打印成功')
    } else {
      alert(`打印失败: ${result.error}`)
    }
  } catch (error) {
    console.error('打印失败:', error)
    alert('打印失败')
  } finally {
    isPrinting.value = false
  }
}

/**
 * 处理导出 PDF
 */
async function handleExportPDF(settings: PrintSettingsType) {
  if (!props.template || !previewData.value) return

  isPrinting.value = true

  try {
    const printConfig: PrintConfig = {
      copies: 1,
      paperSize: getPaperDimensions(settings.paperSize),
      orientation: settings.orientation,
      margins: { ...settings.margins }
    }

    const task = {
      id: `preview-pdf-${Date.now()}`,
      template: props.template,
      data: previewData.value,
      config: printConfig
    }

    const result = await printService.printToPDF(task)

    if (result.success && result.data) {
      // 下载 PDF - 将 Uint8Array 转换为 ArrayBuffer
      const arrayBuffer = result.data.buffer.slice(
        result.data.byteOffset,
        result.data.byteOffset + result.data.byteLength
      ) as ArrayBuffer
      const blob = new Blob([arrayBuffer], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${props.template.name}_${Date.now()}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } else {
      alert(`导出 PDF 失败: ${result.error}`)
    }
  } catch (error) {
    console.error('导出 PDF 失败:', error)
    alert('导出 PDF 失败')
  } finally {
    isPrinting.value = false
  }
}

/**
 * 获取纸张尺寸
 */
function getPaperDimensions(paperSize: string): { width: number; height: number } {
  const dimensions: Record<string, { width: number; height: number }> = {
    a4: { width: 210, height: 297 },
    a5: { width: 148, height: 210 },
    letter: { width: 216, height: 279 },
    'thermal-80': { width: 80, height: 200 },
    'thermal-58': { width: 58, height: 200 },
    'label-40x30': { width: 40, height: 30 },
    'label-50x30': { width: 50, height: 30 },
    'label-100x70': { width: 100, height: 70 }
  }

  if (paperSize === 'custom') {
    // 使用模板尺寸
    return {
      width: props.template?.width || 210,
      height: props.template?.height || 297
    }
  }

  return dimensions[paperSize] || dimensions.a4
}

/**
 * 批量打印完成
 */
function handleBatchComplete(results: any[]) {
  const successCount = results.filter(r => r.success).length
  alert(`批量打印完成: ${successCount}/${results.length} 成功`)
}

/**
 * 批量打印取消
 */
function handleBatchCancel() {
  console.log('批量打印已取消')
}

/**
 * 关闭弹窗
 */
function handleClose() {
  emit('update:modelValue', false)
}

// 监听弹窗打开
watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      selectedDataIndex.value = 0
      previewScale.value = 1
    }
  }
)

// 监听数据列表变化
watch(
  () => props.dataList,
  () => {
    selectedDataIndex.value = 0
  },
  { deep: true }
)
</script>

<style scoped>
/* 弹窗动画 */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .relative,
.modal-leave-active .relative {
  transition: transform 0.3s ease;
}

.modal-enter-from .relative,
.modal-leave-to .relative {
  transform: scale(0.95);
}

.preview-content {
  background: white;
}
</style>
