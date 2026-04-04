<script setup lang="ts">
/**
 * 属性面板 - 右侧属性编辑区
 * 用于编辑选中元素的属性
 */
import { computed, ref, watch } from 'vue'
import { useElementStore } from '@/stores/element'
import { useTemplateStore } from '@/stores/template'
import { useDataSourceStore } from '@/stores/dataSource'
import { useHistory } from '@/composables/useHistory'
import type {
  TextStyle,
  ShapeStyle,
  LineStyle,
  BarcodeStyle,
  QRCodeStyle,
  ShapeElement,
  LineElement,
  BarcodeElement,
  QRCodeElement,
  DataBinding,
  DataBindingType,
  VisibilityRule,
} from '@/types'
import { visibilityTemplates } from '@/utils/visibilityEvaluator'

const elementStore = useElementStore()
const templateStore = useTemplateStore()
const dataSourceStore = useDataSourceStore()
const { pushState } = useHistory()

const selectedElement = computed(() => elementStore.singleSelectedElement)
const hasSelection = computed(() => elementStore.hasSelection)

// ==================== 元素基础属性更新 ====================

// 更新元素位置
function updatePosition(field: 'x' | 'y', value: number) {
  if (!selectedElement.value) return
  pushState()
  elementStore.updateElement(selectedElement.value.id, { [field]: value })
}

// 更新元素尺寸
function updateSize(field: 'width' | 'height', value: number) {
  if (!selectedElement.value) return
  pushState()
  elementStore.updateElement(selectedElement.value.id, { [field]: value })
}

// 更新旋转角度
function updateRotation(value: number) {
  if (!selectedElement.value) return
  pushState()
  elementStore.updateElement(selectedElement.value.id, { rotation: value })
}

// ==================== 文本元素 ====================

// 更新文本内容
function updateTextContent(value: string) {
  if (!selectedElement.value || selectedElement.value.type !== 'text') return
  elementStore.updateElement(selectedElement.value.id, { content: value })
}

// 更新文本样式（带历史记录）
function updateTextStyle(updates: Partial<TextStyle>) {
  if (!selectedElement.value || selectedElement.value.type !== 'text') return
  pushState()
  elementStore.updateElement(selectedElement.value.id, {
    style: { ...selectedElement.value.style, ...updates },
  })
}

// ==================== 形状元素 ====================

function updateShapeStyle(updates: Partial<ShapeStyle>) {
  if (!selectedElement.value || selectedElement.value.type !== 'shape') return
  pushState()
  elementStore.updateElement(selectedElement.value.id, {
    style: { ...(selectedElement.value as ShapeElement).style, ...updates },
  })
}

function updateShapeType(shapeType: ShapeElement['shapeType']) {
  if (!selectedElement.value || selectedElement.value.type !== 'shape') return
  pushState()
  elementStore.updateElement(selectedElement.value.id, { shapeType })
}

// ==================== 线条元素 ====================

function updateLineStyle(updates: Partial<LineStyle>) {
  if (!selectedElement.value || selectedElement.value.type !== 'line') return
  pushState()
  elementStore.updateElement(selectedElement.value.id, {
    style: { ...(selectedElement.value as LineElement).style, ...updates },
  })
}

// ==================== 条形码元素 ====================

function updateBarcodeValue(value: string) {
  if (!selectedElement.value || selectedElement.value.type !== 'barcode') return
  pushState()
  elementStore.updateElement(selectedElement.value.id, { value })
}

function updateBarcodeFormat(format: BarcodeElement['format']) {
  if (!selectedElement.value || selectedElement.value.type !== 'barcode') return
  pushState()
  elementStore.updateElement(selectedElement.value.id, { format })
}

function updateBarcodeStyle(updates: Partial<BarcodeStyle>) {
  if (!selectedElement.value || selectedElement.value.type !== 'barcode') return
  pushState()
  elementStore.updateElement(selectedElement.value.id, {
    style: { ...(selectedElement.value as BarcodeElement).style, ...updates },
  })
}

// ==================== 二维码元素 ====================

function updateQRCodeValue(value: string) {
  if (!selectedElement.value || selectedElement.value.type !== 'qrcode') return
  pushState()
  elementStore.updateElement(selectedElement.value.id, { value })
}

function updateQRCodeStyle(updates: Partial<QRCodeStyle>) {
  if (!selectedElement.value || selectedElement.value.type !== 'qrcode') return
  pushState()
  elementStore.updateElement(selectedElement.value.id, {
    style: { ...(selectedElement.value as QRCodeElement).style, ...updates },
  })
}

// ==================== 通用操作 ====================

// 删除选中元素
function deleteElement() {
  if (!selectedElement.value) return
  pushState()
  elementStore.deleteElement(selectedElement.value.id)
}

// 复制元素
function duplicateElement() {
  if (!selectedElement.value) return
  pushState()
  const newElement = elementStore.duplicateElement(selectedElement.value.id)
  if (newElement) {
    elementStore.selectElement(newElement.id)
  }
}

// 更新模板信息
function updateTemplateInfo(field: 'name' | 'width' | 'height', value: string | number) {
  templateStore.updateTemplateInfo({ [field]: value })
}

// ==================== 字体选项 ====================

const fontFamilyOptions = [
  { value: 'Microsoft YaHei', label: '微软雅黑' },
  { value: 'SimSun', label: '宋体' },
  { value: 'SimHei', label: '黑体' },
  { value: 'KaiTi', label: '楷体' },
  { value: 'FangSong', label: '仿宋' },
  { value: 'Arial', label: 'Arial' },
  { value: 'Times New Roman', label: 'Times New Roman' },
  { value: 'Courier New', label: 'Courier New' },
]

const textAlignOptions = [
  { value: 'left', label: '左对齐' },
  { value: 'center', label: '居中' },
  { value: 'right', label: '右对齐' },
]

const verticalAlignOptions = [
  { value: 'top', label: '顶部' },
  { value: 'middle', label: '居中' },
  { value: 'bottom', label: '底部' },
]

const barcodeFormatOptions = [
  { value: 'CODE128', label: 'CODE128' },
  { value: 'CODE39', label: 'CODE39' },
  { value: 'EAN13', label: 'EAN-13' },
  { value: 'EAN8', label: 'EAN-8' },
  { value: 'UPC', label: 'UPC' },
  { value: 'ITF14', label: 'ITF-14' },
]

const shapeTypeOptions = [
  { value: 'rect', label: '矩形' },
  { value: 'circle', label: '圆形' },
  { value: 'ellipse', label: '椭圆' },
  { value: 'triangle', label: '三角形' },
]

const strokeStyleOptions = [
  { value: 'solid', label: '实线' },
  { value: 'dashed', label: '虚线' },
  { value: 'dotted', label: '点线' },
]

// ==================== 数据绑定 ====================

/** 选中的数据源 ID（用于绑定选择） */
const bindingDataSourceId = ref<string>('')

/** 选中的字段路径 */
const bindingFieldPath = ref<string>('')

/** 绑定类型 */
const bindingType = ref<DataBindingType>('field')

/**
 * 获取元素的数据绑定（排除 TableElement，因为表格使用 tableDataBinding）
 */
function getElementDataBinding(el: typeof selectedElement.value): DataBinding | undefined {
  if (!el || el.type === 'table') return undefined
  return el.dataBinding
}

/** 监听选中元素变化，初始化绑定选择器状态 */
watch(selectedElement, (element) => {
  const binding = getElementDataBinding(element)
  if (binding) {
    bindingDataSourceId.value = ''
    bindingFieldPath.value = binding.value
    bindingType.value = binding.type
  } else {
    bindingDataSourceId.value = ''
    bindingFieldPath.value = ''
    bindingType.value = 'field'
  }
})

/** 可用的字段列表 */
const availableFields = computed(() => {
  if (!bindingDataSourceId.value) return []
  return dataSourceStore.getFieldPaths(bindingDataSourceId.value)
})

/** 数据源选项 */
const dataSourceOptions = computed(() => {
  return dataSourceStore.dataSources.map((ds) => ({
    value: ds.id,
    label: ds.name,
  }))
})

/** 是否支持数据绑定（表格元素不支持普通数据绑定） */
const supportsDataBinding = computed(() => {
  return selectedElement.value && selectedElement.value.type !== 'table'
})

/** 更新数据源选择 */
function onDataSourceChange(dsId: string) {
  bindingDataSourceId.value = dsId
  bindingFieldPath.value = ''
}

/** 应用数据绑定 */
function applyDataBinding() {
  if (!selectedElement.value || !supportsDataBinding.value) return
  if (!bindingFieldPath.value.trim()) {
    clearDataBinding()
    return
  }

  pushState()
  const binding: DataBinding = {
    type: bindingType.value,
    value: bindingFieldPath.value.trim(),
  }
  elementStore.updateElement(selectedElement.value.id, { dataBinding: binding })
}

/** 清除数据绑定 */
function clearDataBinding() {
  if (!selectedElement.value || !supportsDataBinding.value) return
  pushState()
  elementStore.updateElement(selectedElement.value.id, { dataBinding: undefined })
  bindingDataSourceId.value = ''
  bindingFieldPath.value = ''
}

/** 获取当前绑定显示文本 */
function getBindingDisplayText(): string {
  const binding = getElementDataBinding(selectedElement.value)
  if (!binding) return '未绑定'
  if (binding.type === 'field') {
    return binding.value
  }
  return binding.value
}

// ==================== 条件显示 ====================

/** 条件显示启用状态 */
const visibilityEnabled = ref(false)

/** 条件表达式 */
const visibilityExpression = ref('')

/** 监听选中元素变化，初始化条件显示状态 */
watch(selectedElement, (element) => {
  if (element && element.visibilityRule) {
    visibilityEnabled.value = element.visibilityRule.enabled
    visibilityExpression.value = element.visibilityRule.expression
  } else {
    visibilityEnabled.value = false
    visibilityExpression.value = ''
  }
})

/** 更新条件显示启用状态 */
function updateVisibilityEnabled(enabled: boolean) {
  if (!selectedElement.value) return
  pushState()
  visibilityEnabled.value = enabled
  applyVisibilityRule()
}

/** 更新条件表达式 */
function updateVisibilityExpression(expression: string) {
  if (!selectedElement.value) return
  visibilityExpression.value = expression
}

/** 应用条件显示规则 */
function applyVisibilityRule() {
  if (!selectedElement.value) return
  pushState()
  const rule: VisibilityRule = {
    enabled: visibilityEnabled.value,
    expression: visibilityExpression.value,
  }
  elementStore.updateElement(selectedElement.value.id, { visibilityRule: rule })
}

/** 清除条件显示规则 */
function clearVisibilityRule() {
  if (!selectedElement.value) return
  pushState()
  visibilityEnabled.value = false
  visibilityExpression.value = ''
  elementStore.updateElement(selectedElement.value.id, { visibilityRule: undefined })
}

/** 选择条件模板 */
function selectVisibilityTemplate(template: typeof visibilityTemplates[0]) {
  visibilityExpression.value = template.expression
  if (!visibilityEnabled.value) {
    visibilityEnabled.value = true
  }
  applyVisibilityRule()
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
            @change="updateTemplateInfo('name', ($event.target as HTMLInputElement).value)"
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
              @change="updateTemplateInfo('width', Number(($event.target as HTMLInputElement).value))"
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
              @change="updateTemplateInfo('height', Number(($event.target as HTMLInputElement).value))"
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
              step="0.1"
              @change="updatePosition('x', Number(($event.target as HTMLInputElement).value))"
            >
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">Y (mm)</label>
            <input
              type="number"
              class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              :value="selectedElement.y"
              min="0"
              step="0.1"
              @change="updatePosition('y', Number(($event.target as HTMLInputElement).value))"
            >
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">宽度 (mm)</label>
            <input
              type="number"
              class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              :value="selectedElement.width"
              min="1"
              step="0.1"
              @change="updateSize('width', Number(($event.target as HTMLInputElement).value))"
            >
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">高度 (mm)</label>
            <input
              type="number"
              class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              :value="selectedElement.height"
              min="1"
              step="0.1"
              @change="updateSize('height', Number(($event.target as HTMLInputElement).value))"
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
          @change="updateRotation(Number(($event.target as HTMLInputElement).value))"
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
            @change="updateTextContent(($event.target as HTMLTextAreaElement).value)"
          />
        </div>

        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">字体</h3>
          <div class="space-y-3">
            <label class="block">
              <span class="text-xs text-gray-600">字体</span>
              <select
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.fontFamily"
                @change="updateTextStyle({ fontFamily: ($event.target as HTMLSelectElement).value })"
              >
                <option
                  v-for="opt in fontFamilyOptions"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </option>
              </select>
            </label>

            <div class="grid grid-cols-2 gap-3">
              <label class="block">
                <span class="text-xs text-gray-600">字号</span>
                <input
                  type="number"
                  class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  :value="selectedElement.style.fontSize"
                  min="6"
                  max="200"
                  @change="updateTextStyle({ fontSize: Number(($event.target as HTMLInputElement).value) })"
                >
              </label>
              <label class="block">
                <span class="text-xs text-gray-600">行高</span>
                <input
                  type="number"
                  class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  :value="selectedElement.style.lineHeight"
                  min="0.5"
                  max="5"
                  step="0.1"
                  @change="updateTextStyle({ lineHeight: Number(($event.target as HTMLInputElement).value) })"
                >
              </label>
            </div>
          </div>
        </div>

        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">样式</h3>
          <div class="flex gap-2 mb-3">
            <button
              class="flex-1 px-2 py-1.5 text-sm border rounded transition-colors"
              :class="selectedElement.style.fontWeight === 'bold' ? 'bg-blue-100 border-blue-500 text-blue-700' : 'border-gray-300 hover:bg-gray-50'"
              @click="updateTextStyle({ fontWeight: selectedElement.style.fontWeight === 'bold' ? 'normal' : 'bold' })"
            >
              <span class="font-bold">B</span>
            </button>
            <button
              class="flex-1 px-2 py-1.5 text-sm border rounded transition-colors"
              :class="selectedElement.style.fontStyle === 'italic' ? 'bg-blue-100 border-blue-500 text-blue-700' : 'border-gray-300 hover:bg-gray-50'"
              @click="updateTextStyle({ fontStyle: selectedElement.style.fontStyle === 'italic' ? 'normal' : 'italic' })"
            >
              <span class="italic">I</span>
            </button>
            <button
              class="flex-1 px-2 py-1.5 text-sm border rounded transition-colors"
              :class="selectedElement.style.textDecoration === 'underline' ? 'bg-blue-100 border-blue-500 text-blue-700' : 'border-gray-300 hover:bg-gray-50'"
              @click="updateTextStyle({ textDecoration: selectedElement.style.textDecoration === 'underline' ? 'none' : 'underline' })"
            >
              <span class="underline">U</span>
            </button>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <label class="block">
              <span class="text-xs text-gray-600">水平对齐</span>
              <select
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.textAlign"
                @change="updateTextStyle({ textAlign: ($event.target as HTMLSelectElement).value as TextStyle['textAlign'] })"
              >
                <option
                  v-for="opt in textAlignOptions"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </option>
              </select>
            </label>
            <label class="block">
              <span class="text-xs text-gray-600">垂直对齐</span>
              <select
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.verticalAlign"
                @change="updateTextStyle({ verticalAlign: ($event.target as HTMLSelectElement).value as TextStyle['verticalAlign'] })"
              >
                <option
                  v-for="opt in verticalAlignOptions"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </option>
              </select>
            </label>
          </div>
        </div>

        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">颜色</h3>
          <div class="space-y-3">
            <label class="flex items-center gap-2">
              <span class="text-xs text-gray-600 w-16">文字颜色</span>
              <input
                type="color"
                class="flex-1 h-8 border border-gray-300 rounded cursor-pointer"
                :value="selectedElement.style.color"
                @change="updateTextStyle({ color: ($event.target as HTMLInputElement).value })"
              >
            </label>
            <label class="flex items-center gap-2">
              <span class="text-xs text-gray-600 w-16">背景色</span>
              <input
                type="color"
                class="flex-1 h-8 border border-gray-300 rounded cursor-pointer"
                :value="selectedElement.style.backgroundColor || '#ffffff'"
                @change="updateTextStyle({ backgroundColor: ($event.target as HTMLInputElement).value })"
              >
            </label>
          </div>
        </div>
      </template>

      <!-- 形状元素专属属性 -->
      <template v-else-if="selectedElement.type === 'shape'">
        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">形状类型</h3>
          <select
            class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            :value="selectedElement.shapeType"
            @change="updateShapeType(($event.target as HTMLSelectElement).value as ShapeElement['shapeType'])"
          >
            <option
              v-for="opt in shapeTypeOptions"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">填充与边框</h3>
          <div class="space-y-3">
            <label class="flex items-center gap-2">
              <span class="text-xs text-gray-600 w-16">填充色</span>
              <input
                type="color"
                class="flex-1 h-8 border border-gray-300 rounded cursor-pointer"
                :value="selectedElement.style.fill"
                @change="updateShapeStyle({ fill: ($event.target as HTMLInputElement).value })"
              >
            </label>
            <label class="flex items-center gap-2">
              <span class="text-xs text-gray-600 w-16">边框色</span>
              <input
                type="color"
                class="flex-1 h-8 border border-gray-300 rounded cursor-pointer"
                :value="selectedElement.style.stroke"
                @change="updateShapeStyle({ stroke: ($event.target as HTMLInputElement).value })"
              >
            </label>
            <label class="block">
              <span class="text-xs text-gray-600">边框宽度</span>
              <input
                type="number"
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.strokeWidth"
                min="0"
                max="20"
                @change="updateShapeStyle({ strokeWidth: Number(($event.target as HTMLInputElement).value) })"
              >
            </label>
            <label class="block">
              <span class="text-xs text-gray-600">圆角</span>
              <input
                type="number"
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.radius"
                min="0"
                @change="updateShapeStyle({ radius: Number(($event.target as HTMLInputElement).value) })"
              >
            </label>
          </div>
        </div>
      </template>

      <!-- 线条元素专属属性 -->
      <template v-else-if="selectedElement.type === 'line'">
        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">线条样式</h3>
          <div class="space-y-3">
            <label class="flex items-center gap-2">
              <span class="text-xs text-gray-600 w-16">颜色</span>
              <input
                type="color"
                class="flex-1 h-8 border border-gray-300 rounded cursor-pointer"
                :value="selectedElement.style.stroke"
                @change="updateLineStyle({ stroke: ($event.target as HTMLInputElement).value })"
              >
            </label>
            <label class="block">
              <span class="text-xs text-gray-600">线宽</span>
              <input
                type="number"
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.strokeWidth"
                min="1"
                max="20"
                @change="updateLineStyle({ strokeWidth: Number(($event.target as HTMLInputElement).value) })"
              >
            </label>
            <label class="block">
              <span class="text-xs text-gray-600">线条类型</span>
              <select
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.strokeStyle"
                @change="updateLineStyle({ strokeStyle: ($event.target as HTMLSelectElement).value as LineStyle['strokeStyle'] })"
              >
                <option
                  v-for="opt in strokeStyleOptions"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </option>
              </select>
            </label>
          </div>
        </div>
      </template>

      <!-- 条形码元素专属属性 -->
      <template v-else-if="selectedElement.type === 'barcode'">
        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">条形码内容</h3>
          <label class="block">
            <span class="text-xs text-gray-600">编码值</span>
            <input
              type="text"
              class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              :value="selectedElement.value"
              @change="updateBarcodeValue(($event.target as HTMLInputElement).value)"
            >
          </label>
        </div>

        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">条形码格式</h3>
          <select
            class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            :value="selectedElement.format"
            @change="updateBarcodeFormat(($event.target as HTMLSelectElement).value as BarcodeElement['format'])"
          >
            <option
              v-for="opt in barcodeFormatOptions"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">条形码样式</h3>
          <div class="space-y-3">
            <label class="flex items-center gap-2">
              <span class="text-xs text-gray-600 w-16">条色</span>
              <input
                type="color"
                class="flex-1 h-8 border border-gray-300 rounded cursor-pointer"
                :value="selectedElement.style.lineColor"
                @change="updateBarcodeStyle({ lineColor: ($event.target as HTMLInputElement).value })"
              >
            </label>
            <label class="flex items-center gap-2">
              <span class="text-xs text-gray-600 w-16">背景</span>
              <input
                type="color"
                class="flex-1 h-8 border border-gray-300 rounded cursor-pointer"
                :value="selectedElement.style.background"
                @change="updateBarcodeStyle({ background: ($event.target as HTMLInputElement).value })"
              >
            </label>
            <label class="block">
              <span class="text-xs text-gray-600">条码高度</span>
              <input
                type="number"
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.height"
                min="10"
                max="200"
                @change="updateBarcodeStyle({ height: Number(($event.target as HTMLInputElement).value) })"
              >
            </label>
            <label class="block">
              <span class="text-xs text-gray-600">条宽</span>
              <input
                type="number"
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.barWidth"
                min="1"
                max="5"
                @change="updateBarcodeStyle({ barWidth: Number(($event.target as HTMLInputElement).value) })"
              >
            </label>
            <label class="flex items-center gap-2">
              <input
                type="checkbox"
                :checked="selectedElement.style.displayValue"
                @change="updateBarcodeStyle({ displayValue: ($event.target as HTMLInputElement).checked })"
              >
              <span class="text-xs text-gray-600">显示数值</span>
            </label>
          </div>
        </div>
      </template>

      <!-- 二维码元素专属属性 -->
      <template v-else-if="selectedElement.type === 'qrcode'">
        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">二维码内容</h3>
          <label class="block">
            <span class="text-xs text-gray-600">编码内容</span>
            <textarea
              class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
              rows="2"
              :value="selectedElement.value"
              @change="updateQRCodeValue(($event.target as HTMLTextAreaElement).value)"
            />
          </label>
        </div>

        <div class="mb-6">
          <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">二维码样式</h3>
          <div class="space-y-3">
            <label class="flex items-center gap-2">
              <span class="text-xs text-gray-600 w-16">前景色</span>
              <input
                type="color"
                class="flex-1 h-8 border border-gray-300 rounded cursor-pointer"
                :value="selectedElement.style.colorDark"
                @change="updateQRCodeStyle({ colorDark: ($event.target as HTMLInputElement).value })"
              >
            </label>
            <label class="flex items-center gap-2">
              <span class="text-xs text-gray-600 w-16">背景色</span>
              <input
                type="color"
                class="flex-1 h-8 border border-gray-300 rounded cursor-pointer"
                :value="selectedElement.style.colorLight"
                @change="updateQRCodeStyle({ colorLight: ($event.target as HTMLInputElement).value })"
              >
            </label>
            <label class="block">
              <span class="text-xs text-gray-600">容错级别</span>
              <select
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.errorCorrectionLevel"
                @change="updateQRCodeStyle({ errorCorrectionLevel: ($event.target as HTMLSelectElement).value as QRCodeStyle['errorCorrectionLevel'] })"
              >
                <option value="L">L - 低 (7%)</option>
                <option value="M">M - 中 (15%)</option>
                <option value="Q">Q - 较高 (25%)</option>
                <option value="H">H - 高 (30%)</option>
              </select>
            </label>
            <label class="block">
              <span class="text-xs text-gray-600">边距</span>
              <input
                type="number"
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                :value="selectedElement.style.margin"
                min="0"
                max="10"
                @change="updateQRCodeStyle({ margin: Number(($event.target as HTMLInputElement).value) })"
              >
            </label>
          </div>
        </div>
      </template>

      <!-- 数据绑定（表格元素使用 tableDataBinding，不支持普通数据绑定） -->
      <div
        v-if="supportsDataBinding"
        class="mb-6"
      >
        <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">数据绑定</h3>

        <!-- 当前绑定状态 -->
        <div
          v-if="getElementDataBinding(selectedElement)"
          class="mb-3 p-2 bg-blue-50 rounded border border-blue-200"
        >
          <div class="flex items-center justify-between">
            <span class="text-sm text-blue-700">{{ getBindingDisplayText() }}</span>
            <button
              class="text-xs text-red-500 hover:text-red-700"
              @click="clearDataBinding"
            >
              清除
            </button>
          </div>
        </div>

        <!-- 绑定类型选择 -->
        <div class="space-y-3">
          <label class="block">
            <span class="text-xs text-gray-600">绑定类型</span>
            <select
              v-model="bindingType"
              class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="field">字段绑定</option>
              <option value="expression">表达式</option>
            </select>
          </label>

          <!-- 字段绑定 -->
          <template v-if="bindingType === 'field'">
            <label class="block">
              <span class="text-xs text-gray-600">数据源</span>
              <select
                v-model="bindingDataSourceId"
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                @change="onDataSourceChange(bindingDataSourceId)"
              >
                <option value="">请选择数据源</option>
                <option
                  v-for="opt in dataSourceOptions"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </option>
              </select>
            </label>

            <label
              v-if="bindingDataSourceId"
              class="block"
            >
              <span class="text-xs text-gray-600">字段</span>
              <select
                v-model="bindingFieldPath"
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">请选择字段</option>
                <option
                  v-for="field in availableFields"
                  :key="field"
                  :value="field"
                >
                  {{ field }}
                </option>
              </select>
            </label>
          </template>

          <!-- 表达式绑定 -->
          <template v-else>
            <label class="block">
              <span class="text-xs text-gray-600">表达式</span>
              <input
                v-model="bindingFieldPath"
                type="text"
                class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="如: {{name}} 或 {{price | currency}}"
              >
            </label>
            <p class="text-xs text-gray-400">
              使用 &#123;&#123;字段名&#125;&#125; 插入字段，支持格式化函数
            </p>
          </template>

          <!-- 应用按钮 -->
          <button
            v-if="bindingFieldPath"
            class="w-full px-3 py-1.5 text-sm text-white bg-blue-500 hover:bg-blue-600 rounded"
            @click="applyDataBinding"
          >
            应用绑定
          </button>
        </div>
      </div>

      <!-- 显示条件 -->
      <div class="mb-6">
        <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">显示条件</h3>

        <!-- 启用开关 -->
        <label class="flex items-center gap-2 mb-3">
          <input
            type="checkbox"
            :checked="visibilityEnabled"
            @change="updateVisibilityEnabled(($event.target as HTMLInputElement).checked)"
          >
          <span class="text-xs text-gray-600">启用条件显示</span>
        </label>

        <!-- 表达式输入 -->
        <div v-if="visibilityEnabled" class="space-y-3">
          <label class="block">
            <span class="text-xs text-gray-600">条件表达式</span>
            <input
              type="text"
              class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              :value="visibilityExpression"
              placeholder="如: amount > 100"
              @change="updateVisibilityExpression(($event.target as HTMLInputElement).value)"
              @blur="applyVisibilityRule"
            >
          </label>
          <p class="text-xs text-gray-400">
            支持比较运算: &gt;, &lt;, &gt;=, &lt;=, ===, !== &nbsp;|&nbsp;
            逻辑运算: &amp;&amp;, ||, !
          </p>

          <!-- 常用模板 -->
          <label class="block">
            <span class="text-xs text-gray-600">常用模板</span>
            <select
              class="w-full mt-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              @change="($event.target as HTMLSelectElement).value && selectVisibilityTemplate(visibilityTemplates[Number(($event.target as HTMLSelectElement).value)])"
            >
              <option value="">选择模板...</option>
              <option
                v-for="(template, index) in visibilityTemplates"
                :key="index"
                :value="index"
              >
                {{ template.label }}
              </option>
            </select>
          </label>

          <!-- 清除按钮 -->
          <button
            class="w-full px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded border border-red-200"
            @click="clearVisibilityRule"
          >
            清除条件
          </button>
        </div>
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
