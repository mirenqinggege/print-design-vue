<script setup lang="ts">
/**
 * 表格元素组件
 * 支持多列表格、表头样式设置、边框样式、显示/隐藏表头
 */
import { computed } from 'vue'
import type { TableElement, TableColumn, TableRow } from '@/types'

const props = defineProps<{
  element: TableElement
  scale: number
}>()

// 表格样式
const tableStyle = computed(() => {
  const { style } = props.element
  return {
    borderCollapse: 'collapse' as const,
    width: '100%',
    height: '100%',
    borderWidth: `${style.borderWidth}px`,
    borderStyle: 'solid',
    borderColor: style.borderColor,
  }
})

// 单元格样式
const getCellStyle = (isHeader: boolean) => {
  const { style } = props.element
  const baseStyle = isHeader ? style.headerStyle : style.cellStyle

  return {
    borderWidth: `${style.borderWidth}px`,
    borderStyle: 'solid',
    borderColor: style.borderColor,
    padding: '4px 8px',
    fontFamily: baseStyle?.fontFamily || 'inherit',
    fontSize: baseStyle?.fontSize ? `${baseStyle.fontSize}px` : 'inherit',
    fontWeight: baseStyle?.fontWeight || 'normal',
    fontStyle: baseStyle?.fontStyle || 'normal',
    color: baseStyle?.color || 'inherit',
    textAlign: baseStyle?.textAlign || 'left',
    backgroundColor: isHeader ? (style.headerStyle?.backgroundColor || '#f3f4f6') : 'transparent',
  }
}

// 列宽样式
const getColumnStyle = (column: TableColumn) => ({
  width: `${column.width}%`,
})

// 生成表头行
const headerCells = computed(() => {
  const { columns, headerRow } = props.element
  if (headerRow) {
    return headerRow.cells
  }
  // 默认使用列标题作为表头
  return columns.map((col) => ({ content: col.title }))
})

// 表格数据行（示例数据，实际使用时从 dataBinding 获取）
const dataRows = computed((): TableRow[] => {
  // 目前返回空数组，实际数据绑定在 B 轨道实现
  return []
})
</script>

<template>
  <table :style="tableStyle">
    <!-- 表头 -->
    <thead v-if="element.style.showHeader">
      <tr>
        <th
          v-for="(cell, index) in headerCells"
          :key="index"
          :style="{ ...getCellStyle(true), ...getColumnStyle(element.columns[index]) }"
        >
          {{ cell.content }}
        </th>
      </tr>
    </thead>
    <!-- 数据行 -->
    <tbody>
      <tr v-for="(row, rowIndex) in dataRows" :key="rowIndex">
        <td
          v-for="(cell, cellIndex) in row.cells"
          :key="cellIndex"
          :style="{ ...getCellStyle(false), ...getColumnStyle(element.columns[cellIndex]) }"
        >
          {{ cell.content }}
        </td>
      </tr>
      <!-- 无数据时显示占位行 -->
      <tr v-if="dataRows.length === 0">
        <td
          v-for="(col, index) in element.columns"
          :key="index"
          :style="{ ...getCellStyle(false), ...getColumnStyle(col) }"
          class="text-gray-400"
        >
          {{ col.title }}
        </td>
      </tr>
    </tbody>
  </table>
</template>
