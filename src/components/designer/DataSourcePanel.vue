<script setup lang="ts">
/**
 * 数据源面板 - 左侧面板
 * 支持导入 JSON/Excel 文件，显示数据源列表和字段
 */
import { ref, onMounted, computed } from 'vue'
import { useDataSourceStore } from '@/stores/dataSource'
import { parseJsonFile } from '@/utils/parsers/jsonParser'
import { parseExcelFile, parseExcelSheet, type ExcelSheetInfo } from '@/utils/parsers/excelParser'

const dataSourceStore = useDataSourceStore()

// ==================== 状态 ====================

/** 当前标签页 */
const activeTab = ref<'elements' | 'datasources'>('elements')

/** 导入文件输入框引用 */
const fileInputRef = ref<HTMLInputElement | null>(null)

/** 导入类型选择 */
const importType = ref<'json' | 'excel'>('json')

/** 导入中的数据源名称 */
const importName = ref('')

/** 是否显示导入弹窗 */
const showImportModal = ref(false)

/** 是否正在导入 */
const isImporting = ref(false)

/** 导入错误信息 */
const importError = ref('')

/** Excel Sheet 选择 */
const excelSheets = ref<ExcelSheetInfo[]>([])
const selectedSheetIndex = ref(0)
const excelWorkbook = ref<any>(null)

/** 选中的文件 */
const selectedFile = ref<File | null>(null)

/** 展开的数据源 ID */
const expandedDataSourceIds = ref<Set<string>>(new Set())

// ==================== 计算属性 ====================

const dataSources = computed(() => dataSourceStore.dataSources)
const selectedDataSourceId = computed(() => dataSourceStore.selectedDataSourceId)

// ==================== 方法 ====================

onMounted(() => {
  dataSourceStore.loadDataSources()
})

// 切换标签页
function switchTab(tab: 'elements' | 'datasources') {
  activeTab.value = tab
}

// 打开导入弹窗
function openImportModal(type: 'json' | 'excel') {
  importType.value = type
  importName.value = ''
  importError.value = ''
  selectedFile.value = null
  excelSheets.value = []
  excelWorkbook.value = null
  showImportModal.value = true
}

// 触发文件选择
function triggerFileSelect() {
  fileInputRef.value?.click()
}

// 处理文件选择
async function handleFileSelect(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  selectedFile.value = file
  importError.value = ''

  // 自动填充名称（使用文件名）
  if (!importName.value) {
    importName.value = file.name.replace(/\.(json|xlsx?|xls)$/i, '')
  }

  // 如果是 Excel，预览 Sheet 列表
  if (importType.value === 'excel') {
    const result = await parseExcelFile(file)
    if (result.error) {
      importError.value = result.error
      return
    }
    excelSheets.value = result.sheets
    excelWorkbook.value = result.workbook
    selectedSheetIndex.value = 0
  }

  // 清空 input 以便重复选择同一文件
  input.value = ''
}

// 确认导入
async function confirmImport() {
  if (!selectedFile.value) {
    importError.value = '请选择文件'
    return
  }

  if (!importName.value.trim()) {
    importError.value = '请输入数据源名称'
    return
  }

  isImporting.value = true
  importError.value = ''

  try {
    let fields: any[] = []
    let data: Record<string, any>[] = []

    if (importType.value === 'json') {
      const result = await parseJsonFile(selectedFile.value)
      if (result.error) {
        importError.value = result.error
        return
      }
      fields = result.fields
      data = result.data
    } else {
      if (!excelWorkbook.value || excelSheets.value.length === 0) {
        importError.value = 'Excel 文件解析失败'
        return
      }

      const sheetName = excelSheets.value[selectedSheetIndex.value].name
      const result = parseExcelSheet(excelWorkbook.value, sheetName)
      if (result.error) {
        importError.value = result.error
        return
      }
      fields = result.fields
      data = result.data
    }

    // 添加数据源
    await dataSourceStore.addDataSource({
      name: importName.value.trim(),
      type: importType.value,
      fields,
      data,
    })

    showImportModal.value = false
  } finally {
    isImporting.value = false
  }
}

// 取消导入
function cancelImport() {
  showImportModal.value = false
  selectedFile.value = null
  excelSheets.value = []
  excelWorkbook.value = null
}

// 删除数据源
async function deleteDataSource(id: string, event: Event) {
  event.stopPropagation()
  if (confirm('确定要删除此数据源吗？')) {
    await dataSourceStore.deleteDataSource(id)
  }
}

// 选择数据源
function selectDataSource(id: string) {
  dataSourceStore.selectDataSource(id)
}

// 切换展开状态
function toggleExpand(id: string, event: Event) {
  event.stopPropagation()
  if (expandedDataSourceIds.value.has(id)) {
    expandedDataSourceIds.value.delete(id)
  } else {
    expandedDataSourceIds.value.add(id)
  }
}

// 判断是否展开
function isExpanded(id: string): boolean {
  return expandedDataSourceIds.value.has(id)
}

// 获取字段类型图标
function getFieldTypeIcon(type: string): string {
  switch (type) {
    case 'string':
      return 'T'
    case 'number':
      return '#'
    case 'boolean':
      return '?'
    case 'date':
      return '📅'
    default:
      return '•'
  }
}
</script>

<template>
  <aside class="w-56 bg-white border-r border-gray-300 flex flex-col">
    <!-- 标签页切换 -->
    <div class="flex border-b border-gray-200">
      <button
        class="flex-1 px-3 py-2.5 text-sm font-medium transition-colors"
        :class="activeTab === 'elements' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-gray-800'"
        @click="switchTab('elements')"
      >
        元素
      </button>
      <button
        class="flex-1 px-3 py-2.5 text-sm font-medium transition-colors"
        :class="activeTab === 'datasources' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:text-gray-800'"
        @click="switchTab('datasources')"
      >
        数据源
      </button>
    </div>

    <!-- 元素列表 -->
    <div
      v-if="activeTab === 'elements'"
      class="flex-1 overflow-auto p-2"
    >
      <slot />
    </div>

    <!-- 数据源列表 -->
    <div
      v-else
      class="flex-1 overflow-auto"
    >
      <!-- 导入按钮 -->
      <div class="p-2 border-b border-gray-200 space-y-1">
        <button
          class="w-full px-3 py-2 text-sm text-left text-gray-700 hover:bg-gray-100 rounded border border-gray-300 flex items-center gap-2"
          @click="openImportModal('json')"
        >
          <span class="text-base">{ }</span>
          <span>导入 JSON</span>
        </button>
        <button
          class="w-full px-3 py-2 text-sm text-left text-gray-700 hover:bg-gray-100 rounded border border-gray-300 flex items-center gap-2"
          @click="openImportModal('excel')"
        >
          <span class="text-base">📊</span>
          <span>导入 Excel</span>
        </button>
      </div>

      <!-- 数据源列表 -->
      <div class="p-2">
        <div
          v-if="dataSources.length === 0"
          class="text-sm text-gray-400 text-center py-4"
        >
          暂无数据源
        </div>

        <div
          v-for="ds in dataSources"
          :key="ds.id"
          class="mb-1 rounded border transition-colors"
          :class="selectedDataSourceId === ds.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'"
        >
          <!-- 数据源标题 -->
          <div
            class="flex items-center gap-2 px-3 py-2 cursor-pointer"
            @click="selectDataSource(ds.id)"
          >
            <button
              class="text-gray-400 hover:text-gray-600 transition-transform"
              :class="isExpanded(ds.id) ? 'rotate-90' : ''"
              @click="toggleExpand(ds.id, $event)"
            >
              ▶
            </button>
            <span class="text-sm">{{ ds.name }}</span>
            <span class="text-xs text-gray-400 ml-auto">
              {{ ds.type === 'json' ? 'JSON' : 'Excel' }}
            </span>
            <button
              class="text-gray-400 hover:text-red-500 ml-1"
              title="删除"
              @click="deleteDataSource(ds.id, $event)"
            >
              ×
            </button>
          </div>

          <!-- 字段列表 -->
          <div
            v-if="isExpanded(ds.id)"
            class="px-3 pb-2 border-t border-gray-100"
          >
            <div
              v-for="field in ds.fields"
              :key="field.key"
              class="flex items-center gap-2 py-1 text-xs text-gray-600"
            >
              <span class="w-4 text-center text-gray-400">{{ getFieldTypeIcon(field.type) }}</span>
              <span>{{ field.name }}</span>
              <span class="text-gray-400 ml-auto">{{ field.type }}</span>
            </div>
            <div class="text-xs text-gray-400 mt-2 pt-1 border-t border-gray-100">
              共 {{ ds.data.length }} 条数据
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 导入弹窗 -->
    <div
      v-if="showImportModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click.self="cancelImport"
    >
      <div class="bg-white rounded-lg shadow-lg w-80 max-w-[90vw]">
        <div class="px-4 py-3 border-b border-gray-200">
          <h3 class="text-sm font-medium">
            导入 {{ importType === 'json' ? 'JSON' : 'Excel' }} 数据源
          </h3>
        </div>

        <div class="p-4 space-y-4">
          <!-- 数据源名称 -->
          <div>
            <label class="block text-xs text-gray-600 mb-1">数据源名称</label>
            <input
              v-model="importName"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="请输入名称"
            >
          </div>

          <!-- 文件选择 -->
          <div>
            <label class="block text-xs text-gray-600 mb-1">选择文件</label>
            <input
              ref="fileInputRef"
              type="file"
              class="hidden"
              :accept="importType === 'json' ? '.json' : '.xlsx,.xls'"
              @change="handleFileSelect"
            >
            <button
              class="w-full px-3 py-2 border border-gray-300 rounded text-sm hover:bg-gray-50 text-left"
              @click="triggerFileSelect"
            >
              {{ selectedFile ? selectedFile.name : '点击选择文件' }}
            </button>
          </div>

          <!-- Excel Sheet 选择 -->
          <div v-if="importType === 'excel' && excelSheets.length > 0">
            <label class="block text-xs text-gray-600 mb-1">选择工作表</label>
            <select
              v-model="selectedSheetIndex"
              class="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option
                v-for="(sheet, index) in excelSheets"
                :key="sheet.name"
                :value="index"
              >
                {{ sheet.name }} ({{ sheet.rowCount }} 行)
              </option>
            </select>
          </div>

          <!-- 错误信息 -->
          <div
            v-if="importError"
            class="text-sm text-red-500"
          >
            {{ importError }}
          </div>
        </div>

        <div class="px-4 py-3 border-t border-gray-200 flex justify-end gap-2">
          <button
            class="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded"
            :disabled="isImporting"
            @click="cancelImport"
          >
            取消
          </button>
          <button
            class="px-4 py-2 text-sm text-white bg-blue-500 hover:bg-blue-600 rounded disabled:opacity-50"
            :disabled="isImporting || !selectedFile"
            @click="confirmImport"
          >
            {{ isImporting ? '导入中...' : '确认导入' }}
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>
