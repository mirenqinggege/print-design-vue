<template>
  <div class="print-settings">
    <h3 class="text-lg font-semibold mb-4">打印设置</h3>

    <!-- 打印机选择 -->
    <div class="mb-4">
      <label class="block text-sm font-medium text-gray-700 mb-1">打印机</label>
      <select
        v-model="settings.printer"
        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        :disabled="loadingPrinters"
      >
        <option value="">系统默认打印机</option>
        <option v-for="printer in printers" :key="printer.name" :value="printer.name">
          {{ printer.name }} {{ printer.isDefault ? '(默认)' : '' }}
        </option>
      </select>
      <p v-if="loadingPrinters" class="text-sm text-gray-500 mt-1">正在加载打印机列表...</p>
      <p v-if="printerError" class="text-sm text-red-500 mt-1">{{ printerError }}</p>
    </div>

    <!-- 打印份数 -->
    <div class="mb-4">
      <label class="block text-sm font-medium text-gray-700 mb-1">打印份数</label>
      <div class="flex items-center">
        <button
          class="px-3 py-1 border border-gray-300 rounded-l-md hover:bg-gray-100"
          @click="decrementCopies"
          :disabled="settings.copies <= 1"
        >
          -
        </button>
        <input
          v-model.number="settings.copies"
          type="number"
          min="1"
          max="99"
          class="w-16 px-3 py-1 text-center border-t border-b border-gray-300 focus:outline-none"
          @change="validateCopies"
        />
        <button
          class="px-3 py-1 border border-gray-300 rounded-r-md hover:bg-gray-100"
          @click="incrementCopies"
          :disabled="settings.copies >= 99"
        >
          +
        </button>
      </div>
    </div>

    <!-- 纸张大小 -->
    <div class="mb-4">
      <label class="block text-sm font-medium text-gray-700 mb-1">纸张大小</label>
      <select
        v-model="settings.paperSize"
        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="a4">A4 (210mm × 297mm)</option>
        <option value="a5">A5 (148mm × 210mm)</option>
        <option value="letter">Letter (216mm × 279mm)</option>
        <option value="thermal-80">热敏纸 80mm</option>
        <option value="thermal-58">热敏纸 58mm</option>
        <option value="label-40x30">标签 40×30mm</option>
        <option value="label-50x30">标签 50×30mm</option>
        <option value="label-100x70">标签 100×70mm</option>
        <option value="custom">自定义</option>
      </select>
    </div>

    <!-- 自定义纸张尺寸 -->
    <div v-if="settings.paperSize === 'custom'" class="mb-4 p-3 bg-gray-50 rounded-md">
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-sm text-gray-600 mb-1">宽度 (mm)</label>
          <input
            v-model.number="customWidth"
            type="number"
            min="10"
            max="500"
            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label class="block text-sm text-gray-600 mb-1">高度 (mm)</label>
          <input
            v-model.number="customHeight"
            type="number"
            min="10"
            max="500"
            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>
    </div>

    <!-- 打印方向 -->
    <div class="mb-4">
      <label class="block text-sm font-medium text-gray-700 mb-2">打印方向</label>
      <div class="flex space-x-4">
        <label class="flex items-center cursor-pointer">
          <input
            v-model="settings.orientation"
            type="radio"
            value="portrait"
            class="w-4 h-4 text-blue-600 focus:ring-blue-500"
          />
          <span class="ml-2 text-sm text-gray-700">纵向</span>
          <svg class="ml-2 w-6 h-6 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <rect x="6" y="4" width="12" height="16" rx="1" stroke-width="2" />
          </svg>
        </label>
        <label class="flex items-center cursor-pointer">
          <input
            v-model="settings.orientation"
            type="radio"
            value="landscape"
            class="w-4 h-4 text-blue-600 focus:ring-blue-500"
          />
          <span class="ml-2 text-sm text-gray-700">横向</span>
          <svg class="ml-2 w-6 h-6 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <rect x="4" y="6" width="16" height="12" rx="1" stroke-width="2" />
          </svg>
        </label>
      </div>
    </div>

    <!-- 页边距 -->
    <div class="mb-4">
      <label class="block text-sm font-medium text-gray-700 mb-2">页边距 (mm)</label>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-gray-500 mb-1">上</label>
          <input
            v-model.number="settings.margins.top"
            type="number"
            min="0"
            max="50"
            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1">右</label>
          <input
            v-model.number="settings.margins.right"
            type="number"
            min="0"
            max="50"
            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1">下</label>
          <input
            v-model.number="settings.margins.bottom"
            type="number"
            min="0"
            max="50"
            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1">左</label>
          <input
            v-model.number="settings.margins.left"
            type="number"
            min="0"
            max="50"
            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>
    </div>

    <!-- 其他选项 -->
    <div class="mb-4">
      <label class="flex items-center cursor-pointer">
        <input
          v-model="settings.silent"
          type="checkbox"
          class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
        />
        <span class="ml-2 text-sm text-gray-700">静默打印（不显示系统打印对话框）</span>
      </label>
    </div>

    <!-- 操作按钮 -->
    <div class="flex space-x-3 mt-6">
      <button
        class="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="isPrinting"
        @click="handlePrint"
      >
        <span v-if="isPrinting">打印中...</span>
        <span v-else>打印</span>
      </button>
      <button
        class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
        :disabled="isPrinting"
        @click="handleExportPDF"
      >
        导出 PDF
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch, computed } from 'vue'
import { printService } from '@/services/printService'
import type { PrinterInfo } from '@/services/printService'
import type { PrintConfig } from '@/types'

/**
 * 打印设置
 */
export interface PrintSettings {
  printer: string
  copies: number
  paperSize: string
  orientation: 'portrait' | 'landscape'
  margins: {
    top: number
    right: number
    bottom: number
    left: number
  }
  silent: boolean
}

const props = defineProps<{
  isPrinting?: boolean
}>()

// 使用 props 避免未使用警告 - 在模板中使用
// @ts-ignore - 用于在模板中访问
const _isPrintingDisabled = computed(() => props.isPrinting ?? false)
// 访问变量以避免未使用警告
void _isPrintingDisabled

const emit = defineEmits<{
  (e: 'print', settings: PrintSettings): void
  (e: 'exportPDF', settings: PrintSettings): void
  (e: 'update:settings', settings: PrintSettings): void
}>()

// 打印机列表
const printers = ref<PrinterInfo[]>([])
const loadingPrinters = ref(false)
const printerError = ref('')

// 自定义纸张尺寸
const customWidth = ref(210)
const customHeight = ref(297)

// 打印设置
const settings = reactive<PrintSettings>({
  printer: '',
  copies: 1,
  paperSize: 'a4',
  orientation: 'portrait',
  margins: {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  },
  silent: false
})

// 监听设置变化并通知父组件
watch(
  settings,
  (newSettings) => {
    emit('update:settings', { ...newSettings })
  },
  { deep: true }
)

/**
 * 加载打印机列表
 */
async function loadPrinters() {
  loadingPrinters.value = true
  printerError.value = ''

  try {
    printers.value = await printService.getPrinters()
  } catch (error) {
    printerError.value = '加载打印机列表失败'
    console.error('加载打印机列表失败:', error)
  } finally {
    loadingPrinters.value = false
  }
}

/**
 * 增加份数
 */
function incrementCopies() {
  if (settings.copies < 99) {
    settings.copies++
  }
}

/**
 * 减少份数
 */
function decrementCopies() {
  if (settings.copies > 1) {
    settings.copies--
  }
}

/**
 * 验证份数
 */
function validateCopies() {
  if (settings.copies < 1) {
    settings.copies = 1
  } else if (settings.copies > 99) {
    settings.copies = 99
  }
}

/**
 * 处理打印
 */
function handlePrint() {
  emit('print', { ...settings })
}

/**
 * 处理导出 PDF
 */
function handleExportPDF() {
  emit('exportPDF', { ...settings })
}

/**
 * 获取打印配置
 */
function getPrintConfig(): PrintConfig {
  const paperDimensions = getPaperDimensions(settings.paperSize)

  return {
    copies: settings.copies,
    paperSize: paperDimensions,
    orientation: settings.orientation,
    margins: { ...settings.margins }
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
    return {
      width: customWidth.value,
      height: customHeight.value
    }
  }

  return dimensions[paperSize] || dimensions.a4
}

// 组件挂载时加载打印机列表
onMounted(() => {
  loadPrinters()
})

// 暴露方法给父组件
defineExpose({
  settings,
  getPrintConfig,
  loadPrinters
})
</script>

<style scoped>
.print-settings {
  padding: 1rem;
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
