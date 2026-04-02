<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="modelValue" class="fixed inset-0 z-50 flex items-center justify-center">
        <!-- 遮罩层 -->
        <div class="absolute inset-0 bg-black bg-opacity-50" @click="handleClose"></div>

        <!-- 弹窗内容 -->
        <div class="relative bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
          <!-- 头部 -->
          <div class="flex items-center justify-between px-6 py-4 border-b">
            <h2 class="text-xl font-semibold">批量打印</h2>
            <button
              class="text-gray-400 hover:text-gray-600 transition-colors"
              @click="handleClose"
              :disabled="isPrinting"
            >
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- 主体内容 -->
          <div class="flex-1 overflow-hidden flex">
            <!-- 左侧：数据列表 -->
            <div class="w-1/2 border-r flex flex-col">
              <div class="px-4 py-3 bg-gray-50 border-b flex items-center justify-between">
                <label class="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    :checked="isAllSelected"
                    :indeterminate="isIndeterminate"
                    class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                    @change="toggleSelectAll"
                  />
                  <span class="ml-2 text-sm font-medium text-gray-700">
                    全选 ({{ selectedCount }}/{{ dataList.length }})
                  </span>
                </label>
                <button
                  class="text-sm text-blue-600 hover:text-blue-800"
                  @click="refreshData"
                  :disabled="isPrinting"
                >
                  刷新
                </button>
              </div>

              <div class="flex-1 overflow-y-auto">
                <div
                  v-for="(item, index) in dataList"
                  :key="index"
                  class="px-4 py-3 border-b hover:bg-gray-50 flex items-center cursor-pointer"
                  :class="{ 'bg-blue-50': selectedIndices.has(index) }"
                  @click="toggleSelect(index)"
                >
                  <input
                    type="checkbox"
                    :checked="selectedIndices.has(index)"
                    class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 mr-3"
                    @click.stop
                    @change="toggleSelect(index)"
                  />
                  <div class="flex-1 min-w-0">
                    <div class="text-sm font-medium text-gray-900 truncate">
                      {{ getItemDisplayText(item, index) }}
                    </div>
                    <div class="text-xs text-gray-500 mt-0.5">
                      #{{ index + 1 }}
                    </div>
                  </div>
                </div>

                <div v-if="dataList.length === 0" class="px-4 py-8 text-center text-gray-500">
                  暂无数据
                </div>
              </div>
            </div>

            <!-- 右侧：打印设置和进度 -->
            <div class="w-1/2 flex flex-col">
              <div class="flex-1 overflow-y-auto p-4">
                <!-- 打印设置 -->
                <div class="mb-6">
                  <h3 class="text-sm font-medium text-gray-700 mb-3">打印设置</h3>

                  <!-- 打印机选择 -->
                  <div class="mb-4">
                    <label class="block text-xs text-gray-600 mb-1">打印机</label>
                    <select
                      v-model="printSettings.printer"
                      class="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      :disabled="isPrinting || loadingPrinters"
                    >
                      <option value="">系统默认打印机</option>
                      <option v-for="printer in printers" :key="printer.name" :value="printer.name">
                        {{ printer.name }} {{ printer.isDefault ? '(默认)' : '' }}
                      </option>
                    </select>
                  </div>

                  <!-- 打印份数 -->
                  <div class="mb-4">
                    <label class="block text-xs text-gray-600 mb-1">打印份数</label>
                    <div class="flex items-center">
                      <button
                        class="px-2 py-1 text-sm border border-gray-300 rounded-l-md hover:bg-gray-100"
                        @click="decrementCopies"
                        :disabled="printSettings.copies <= 1 || isPrinting"
                      >
                        -
                      </button>
                      <input
                        v-model.number="printSettings.copies"
                        type="number"
                        min="1"
                        max="99"
                        class="w-14 px-2 py-1 text-sm text-center border-t border-b border-gray-300 focus:outline-none"
                        :disabled="isPrinting"
                        @change="validateCopies"
                      />
                      <button
                        class="px-2 py-1 text-sm border border-gray-300 rounded-r-md hover:bg-gray-100"
                        @click="incrementCopies"
                        :disabled="printSettings.copies >= 99 || isPrinting"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <!-- 静默打印 -->
                  <label class="flex items-center cursor-pointer">
                    <input
                      v-model="printSettings.silent"
                      type="checkbox"
                      class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                      :disabled="isPrinting"
                    />
                    <span class="ml-2 text-sm text-gray-700">静默打印</span>
                  </label>
                </div>

                <!-- 打印进度 -->
                <div v-if="isPrinting || progress" class="mb-6">
                  <h3 class="text-sm font-medium text-gray-700 mb-3">打印进度</h3>

                  <div class="bg-gray-50 rounded-lg p-4">
                    <!-- 进度条 -->
                    <div class="mb-3">
                      <div class="flex justify-between text-sm mb-1">
                        <span>{{ progressText }}</span>
                        <span>{{ progressPercent }}%</span>
                      </div>
                      <div class="w-full bg-gray-200 rounded-full h-2">
                        <div
                          class="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          :style="{ width: progressPercent + '%' }"
                          :class="{ 'bg-red-500': progress?.status === 'failed', 'bg-yellow-500': progress?.status === 'cancelled' }"
                        ></div>
                      </div>
                    </div>

                    <!-- 状态信息 -->
                    <div class="text-sm">
                      <p v-if="progress?.status === 'printing'" class="text-blue-600">
                        正在打印: {{ progress.current }}/{{ progress.total }}
                      </p>
                      <p v-else-if="progress?.status === 'completed'" class="text-green-600">
                        打印完成
                      </p>
                      <p v-else-if="progress?.status === 'failed'" class="text-red-600">
                        打印失败: {{ progress.error }}
                      </p>
                      <p v-else-if="progress?.status === 'cancelled'" class="text-yellow-600">
                        已取消
                      </p>
                    </div>
                  </div>
                </div>

                <!-- 打印结果统计 -->
                <div v-if="printResults.length > 0 && !isPrinting" class="mb-6">
                  <h3 class="text-sm font-medium text-gray-700 mb-3">打印结果</h3>
                  <div class="text-sm space-y-1">
                    <p class="text-green-600">成功: {{ successCount }} 条</p>
                    <p v-if="failedCount > 0" class="text-red-600">失败: {{ failedCount }} 条</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 底部按钮 -->
          <div class="px-6 py-4 border-t flex justify-between">
            <button
              v-if="isPrinting"
              class="px-4 py-2 bg-red-100 text-red-700 rounded-md hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-red-500"
              @click="handleCancel"
            >
              取消打印
            </button>
            <div v-else></div>

            <div class="flex space-x-3">
              <button
                class="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
                :disabled="isPrinting"
                @click="handleClose"
              >
                关闭
              </button>
              <button
                class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                :disabled="!canPrint || isPrinting"
                @click="handleStartPrint"
              >
                <span v-if="isPrinting">打印中...</span>
                <span v-else>开始打印 ({{ selectedCount }})</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted, watch } from 'vue'
import { printService } from '@/services/printService'
import type { PrinterInfo, PrintResult } from '@/services/printService'
import type { Template, PrintConfig } from '@/types'
import type { BatchPrintProgress, PrintTask } from '@/services/printService'

const props = defineProps<{
  modelValue: boolean
  template: Template | null
  dataList: Record<string, any>[]
  displayField?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'complete', results: PrintResult[]): void
  (e: 'cancel'): void
}>()

// 打印机列表
const printers = ref<PrinterInfo[]>([])
const loadingPrinters = ref(false)

// 选中的数据索引
const selectedIndices = ref<Set<number>>(new Set())

// 打印设置
const printSettings = reactive({
  printer: '',
  copies: 1,
  silent: true
})

// 打印状态
const isPrinting = ref(false)
const progress = ref<BatchPrintProgress | null>(null)
const printResults = ref<PrintResult[]>([])

// 计算属性
const isAllSelected = computed(() => {
  return props.dataList.length > 0 && selectedIndices.value.size === props.dataList.length
})

const isIndeterminate = computed(() => {
  return selectedIndices.value.size > 0 && selectedIndices.value.size < props.dataList.length
})

const selectedCount = computed(() => selectedIndices.value.size)

const canPrint = computed(() => {
  return selectedCount.value > 0 && props.template !== null
})

const progressPercent = computed(() => {
  if (!progress.value || progress.value.total === 0) return 0
  return Math.round((progress.value.current / progress.value.total) * 100)
})

const progressText = computed(() => {
  if (!progress.value) return ''
  switch (progress.value.status) {
    case 'pending':
      return '准备中...'
    case 'printing':
      return `正在打印 ${progress.value.current}/${progress.value.total}`
    case 'completed':
      return '打印完成'
    case 'failed':
      return '打印失败'
    case 'cancelled':
      return '已取消'
    default:
      return ''
  }
})

const successCount = computed(() => {
  return printResults.value.filter((r: PrintResult) => r.success).length
})

const failedCount = computed(() => {
  return printResults.value.filter((r: PrintResult) => !r.success).length
})

/**
 * 获取数据显示文本
 */
function getItemDisplayText(item: Record<string, any>, index: number): string {
  if (props.displayField && item[props.displayField]) {
    return String(item[props.displayField])
  }

  // 尝试找到合适的显示字段
  const priorityFields = ['name', 'title', 'orderNo', 'id', 'code']
  for (const field of priorityFields) {
    if (item[field]) {
      return String(item[field])
    }
  }

  // 返回第一个字符串值
  for (const key in item) {
    if (typeof item[key] === 'string') {
      return item[key]
    }
  }

  return `数据项 #${index + 1}`
}

/**
 * 切换选中状态
 */
function toggleSelect(index: number) {
  if (selectedIndices.value.has(index)) {
    selectedIndices.value.delete(index)
  } else {
    selectedIndices.value.add(index)
  }
}

/**
 * 全选/取消全选
 */
function toggleSelectAll() {
  if (isAllSelected.value) {
    selectedIndices.value.clear()
  } else {
    selectedIndices.value = new Set(props.dataList.map((_, i) => i))
  }
}

/**
 * 加载打印机列表
 */
async function loadPrinters() {
  loadingPrinters.value = true
  try {
    printers.value = await printService.getPrinters()
  } catch (error) {
    console.error('加载打印机列表失败:', error)
  } finally {
    loadingPrinters.value = false
  }
}

/**
 * 刷新数据
 */
function refreshData() {
  // 重新加载数据，这里可以触发父组件刷新
  selectedIndices.value.clear()
  progress.value = null
  printResults.value = []
}

/**
 * 增加份数
 */
function incrementCopies() {
  if (printSettings.copies < 99) {
    printSettings.copies++
  }
}

/**
 * 减少份数
 */
function decrementCopies() {
  if (printSettings.copies > 1) {
    printSettings.copies--
  }
}

/**
 * 验证份数
 */
function validateCopies() {
  if (printSettings.copies < 1) {
    printSettings.copies = 1
  } else if (printSettings.copies > 99) {
    printSettings.copies = 99
  }
}

/**
 * 开始打印
 */
async function handleStartPrint() {
  if (!props.template || selectedCount.value === 0) return

  isPrinting.value = true
  progress.value = null
  printResults.value = []

  // 构建打印任务
  const tasks: PrintTask[] = Array.from(selectedIndices.value).map(index => {
    const data = props.dataList[index]
    const printConfig: PrintConfig = {
      copies: printSettings.copies,
      paperSize: {
        width: props.template!.width,
        height: props.template!.height
      },
      orientation: 'portrait',
      margins: { top: 0, right: 0, bottom: 0, left: 0 }
    }

    return {
      id: `print-${index}`,
      template: props.template!,
      data,
      config: printConfig
    }
  })

  try {
    const results = await printService.batchPrint({
      tasks,
      onProgress: (p) => {
        progress.value = p
      },
      onComplete: (results) => {
        printResults.value = results
        emit('complete', results)
      },
      onError: (error) => {
        console.error('批量打印错误:', error)
      }
    })

    printResults.value = results
  } catch (error) {
    console.error('批量打印失败:', error)
  } finally {
    isPrinting.value = false
  }
}

/**
 * 取消打印
 */
function handleCancel() {
  printService.cancelPrint()
  emit('cancel')
}

/**
 * 关闭弹窗
 */
function handleClose() {
  if (isPrinting.value) {
    // 如果正在打印，先取消
    handleCancel()
  }
  emit('update:modelValue', false)
}

// 监听弹窗打开
watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      loadPrinters()
      progress.value = null
      printResults.value = []
    }
  }
)

// 监听数据列表变化
watch(
  () => props.dataList,
  () => {
    selectedIndices.value.clear()
  },
  { deep: true }
)

onMounted(() => {
  loadPrinters()
})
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

/* 隐藏数字输入框的上下箭头 */
input[type='number']::-webkit-inner-spin-button,
input[type='number']::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

input[type='number'] {
  -moz-appearance: textfield;
}
</style>
