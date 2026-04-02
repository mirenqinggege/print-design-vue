<template>
  <div
    class="preview-element"
    :style="elementStyle"
  >
    <!-- 文本元素 -->
    <template v-if="element.type === 'text'">
      <div
        class="w-full h-full flex"
        :style="textStyle"
      >
        {{ resolvedContent }}
      </div>
    </template>

    <!-- 图片元素 -->
    <template v-else-if="element.type === 'image'">
      <img
        :src="element.src"
        :style="imageStyle"
        class="w-full h-full"
      />
    </template>

    <!-- 条形码元素 -->
    <template v-else-if="element.type === 'barcode'">
      <div
        class="w-full h-full flex items-center justify-center"
        :style="barcodeStyle"
      >
        <canvas
          ref="barcodeCanvas"
          :width="element.width * scale * 3.78"
          :height="element.height * scale * 3.78"
        ></canvas>
      </div>
    </template>

    <!-- 二维码元素 -->
    <template v-else-if="element.type === 'qrcode'">
      <div
        class="w-full h-full flex items-center justify-center"
        :style="qrcodeStyle"
      >
        <canvas
          ref="qrcodeCanvas"
          :width="element.width * scale * 3.78"
          :height="element.height * scale * 3.78"
        ></canvas>
      </div>
    </template>

    <!-- 形状元素 -->
    <template v-else-if="element.type === 'shape'">
      <div
        class="w-full h-full"
        :style="shapeStyle"
      ></div>
    </template>

    <!-- 线条元素 -->
    <template v-else-if="element.type === 'line'">
      <div
        class="w-full h-full"
        :style="lineStyle"
      ></div>
    </template>

    <!-- 表格元素 -->
    <template v-else-if="element.type === 'table'">
      <div
        class="w-full h-full overflow-hidden"
        :style="tableStyle"
      >
        <table class="w-full h-full border-collapse">
          <thead v-if="element.style.showHeader">
            <tr :style="headerRowStyle">
              <th
                v-for="(_col, index) in element.columns"
                :key="index"
                :style="headerCellStyle"
                class="border"
              >
                {{ getHeaderCellContent(index) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, rowIndex) in tableData"
              :key="rowIndex"
              :style="dataRowStyle"
            >
              <td
                v-for="(col, colIndex) in element.columns"
                :key="colIndex"
                :style="dataCellStyle"
                class="border"
              >
                {{ row[col.key] || '' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, watch } from 'vue'
import type { Element } from '@/types'
import type { CSSProperties } from 'vue'

const props = defineProps<{
  element: Element
  data: Record<string, any>
  scale: number
}>()

// Canvas 引用
const barcodeCanvas = ref<HTMLCanvasElement>()
const qrcodeCanvas = ref<HTMLCanvasElement>()

// 基础样式
const elementStyle = computed<CSSProperties>(() => {
  const e = props.element
  const pxPerMm = 3.78 * props.scale

  return {
    position: 'absolute',
    left: `${e.x * pxPerMm}px`,
    top: `${e.y * pxPerMm}px`,
    width: `${e.width * pxPerMm}px`,
    height: `${e.height * pxPerMm}px`,
    transform: `rotate(${e.rotation}deg)`,
    transformOrigin: 'center center',
    zIndex: e.zIndex,
    display: e.visible ? 'block' : 'none'
  }
})

// 解析数据绑定
const resolvedContent = computed(() => {
  const e = props.element as any
  if (!e.dataBinding) {
    return e.content || e.value || ''
  }

  switch (e.dataBinding.type) {
    case 'field':
      return String(getValueByPath(props.data, e.dataBinding.value) || e.content || '')
    case 'expression':
      return evaluateExpression(e.dataBinding.value, props.data)
    default:
      return e.content || ''
  }
})

// 文本样式
const textStyle = computed<CSSProperties>(() => {
  const e = props.element as any
  const style = e.style || {}

  return {
    fontFamily: style.fontFamily || 'Arial',
    fontSize: `${(style.fontSize || 12) * props.scale}pt`,
    fontWeight: style.fontWeight || 'normal',
    fontStyle: style.fontStyle || 'normal',
    color: style.color || '#000000',
    textAlign: style.textAlign || 'left',
    alignItems: style.verticalAlign === 'top' ? 'flex-start' : style.verticalAlign === 'bottom' ? 'flex-end' : 'center',
    justifyContent: style.textAlign === 'left' ? 'flex-start' : style.textAlign === 'right' ? 'flex-end' : 'center',
    textDecoration: style.textDecoration || 'none',
    lineHeight: style.lineHeight || 1.5,
    backgroundColor: style.backgroundColor || 'transparent',
    overflow: 'hidden',
    wordWrap: 'break-word' as const
  }
})

// 图片样式
const imageStyle = computed(() => {
  const e = props.element as any
  return {
    objectFit: e.fit || 'fill',
    opacity: (e.opacity ?? 100) / 100
  }
})

// 条形码样式
const barcodeStyle = computed(() => {
  const e = props.element as any
  const style = e.style || {}
  return {
    backgroundColor: style.background || '#ffffff'
  }
})

// 二维码样式
const qrcodeStyle = computed(() => {
  const e = props.element as any
  const style = e.style || {}
  return {
    backgroundColor: style.colorLight || '#ffffff'
  }
})

// 形状样式
const shapeStyle = computed(() => {
  const e = props.element as any
  const style = e.style || {}
  const shapeType = e.shapeType || 'rect'

  const baseStyle: Record<string, string> = {
    backgroundColor: style.fill || 'transparent',
    border: `${(style.strokeWidth || 1) * props.scale}px solid ${style.stroke || '#000000'}`
  }

  if (shapeType === 'circle' || shapeType === 'ellipse') {
    baseStyle.borderRadius = '50%'
  } else if (shapeType === 'rect' && style.radius) {
    baseStyle.borderRadius = `${style.radius * props.scale}px`
  }

  return baseStyle
})

// 线条样式
const lineStyle = computed(() => {
  const e = props.element as any
  const style = e.style || {}
  const strokeStyle = style.strokeStyle || 'solid'

  return {
    borderTop: `${(style.strokeWidth || 1) * props.scale}px ${strokeStyle} ${style.stroke || '#000000'}`,
    height: '0'
  }
})

// 表格样式
const tableStyle = computed(() => {
  return {
    fontSize: `${9 * props.scale}pt`
  }
})

const headerRowStyle = computed(() => {
  const e = props.element as any
  const style = e.style?.headerStyle || {}
  return {
    backgroundColor: style.backgroundColor || '#f0f0f0',
    fontWeight: 'bold'
  }
})

const headerCellStyle = computed<CSSProperties>(() => {
  const e = props.element as any
  const style = e.style || {}
  return {
    border: `${(style.borderWidth || 1) * props.scale}px solid ${style.borderColor || '#000000'}`,
    padding: `${4 * props.scale}px`,
    textAlign: 'center' as const
  }
})

const dataRowStyle = computed(() => {
  return {}
})

const dataCellStyle = computed(() => {
  const e = props.element as any
  const style = e.style || {}
  return {
    border: `${(style.borderWidth || 1) * props.scale}px solid ${style.borderColor || '#000000'}`,
    padding: `${4 * props.scale}px`
  }
})

// 表格数据
const tableData = computed(() => {
  const e = props.element as any
  if (!e.tableDataBinding) return []

  const arrayData = getValueByPath(props.data, e.tableDataBinding.fieldPath)
  if (!Array.isArray(arrayData)) return []

  return arrayData.slice(0, e.tableDataBinding.maxRows || arrayData.length)
})

/**
 * 获取表头单元格内容
 */
function getHeaderCellContent(index: number): string {
  const e = props.element as any
  if (e.headerRow && e.headerRow.cells[index]) {
    return e.headerRow.cells[index].content
  }
  return e.columns[index]?.title || ''
}

/**
 * 根据路径获取对象值
 */
function getValueByPath(obj: any, path: string): any {
  return path.split('.').reduce((acc, part) => acc?.[part], obj)
}

/**
 * 计算表达式
 */
function evaluateExpression(expression: string, data: Record<string, any>): string {
  return expression.replace(/\{(\w+)\}/g, (match, key) => {
    return String(data[key] || match)
  })
}

/**
 * 渲染条形码
 */
function renderBarcode() {
  const canvas = barcodeCanvas.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const e = props.element as any
  const value = resolvedContent.value || e.value || ''

  // 清空画布
  ctx.fillStyle = e.style?.background || '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // 简化的条形码渲染（实际应使用 JsBarcode 等库）
  ctx.fillStyle = e.style?.lineColor || '#000000'
  ctx.font = `${10 * props.scale}px monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  // 绘制模拟条形码
  const barWidth = (e.style?.barWidth || 2) * props.scale
  const height = canvas.height * 0.7
  const startX = 20 * props.scale
  let x = startX

  for (let i = 0; i < value.length; i++) {
    const charCode = value.charCodeAt(i)
    for (let j = 0; j < 8; j++) {
      if ((charCode >> j) & 1) {
        ctx.fillRect(x, 10 * props.scale, barWidth, height)
      }
      x += barWidth * 2
    }
  }

  // 显示值
  if (e.style?.displayValue !== false) {
    ctx.fillText(value, canvas.width / 2, canvas.height - 10 * props.scale)
  }
}

/**
 * 渲染二维码
 */
function renderQRCode() {
  const canvas = qrcodeCanvas.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const e = props.element as any
  const value = resolvedContent.value || e.value || ''

  // 清空画布
  ctx.fillStyle = e.style?.colorLight || '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // 简化的二维码渲染（实际应使用 qrcode 库）
  ctx.fillStyle = e.style?.colorDark || '#000000'

  const moduleSize = canvas.width / 25
  const margin = e.style?.margin || 4

  // 绘制模拟 QR 码图案
  for (let row = 0; row < 25; row++) {
    for (let col = 0; col < 25; col++) {
      // 定位图案
      const isFinder =
        (row < 7 && col < 7) ||
        (row < 7 && col >= 18) ||
        (row >= 18 && col < 7)

      if (isFinder) {
        const inBorder =
          row === 0 || row === 6 || col === 0 || col === 6 ||
          row === 18 || row === 24 || col === 18 || col === 24 ||
          (row >= 2 && row <= 4 && col >= 2 && col <= 4) ||
          (row >= 2 && row <= 4 && col >= 20 && col <= 22) ||
          (row >= 20 && row <= 22 && col >= 2 && col <= 4)

        if (inBorder) {
          ctx.fillRect(
            (margin + col) * moduleSize,
            (margin + row) * moduleSize,
            moduleSize,
            moduleSize
          )
        }
      } else {
        // 数据区域（随机填充以模拟）
        const hash = (row * 31 + col * 17 + value.length * 7) % 2
        if (hash === 1) {
          ctx.fillRect(
            (margin + col) * moduleSize,
            (margin + row) * moduleSize,
            moduleSize,
            moduleSize
          )
        }
      }
    }
  }
}

// 监听值变化，重新渲染
watch(resolvedContent, () => {
  if (props.element.type === 'barcode') {
    renderBarcode()
  } else if (props.element.type === 'qrcode') {
    renderQRCode()
  }
})

// 挂载时渲染
onMounted(() => {
  if (props.element.type === 'barcode') {
    renderBarcode()
  } else if (props.element.type === 'qrcode') {
    renderQRCode()
  }
})
</script>

<style scoped>
.preview-element {
  pointer-events: none;
}

.border {
  border: 1px solid #000;
}
</style>
