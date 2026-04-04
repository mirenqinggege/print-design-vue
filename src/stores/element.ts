/**
 * 元素状态管理
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  Element,
  ElementType,
  TextElement,
  ImageElement,
  BarcodeElement,
  QRCodeElement,
  ShapeElement,
  LineElement,
  TableElement,
  TextStyle,
  ShapeStyle,
  LineStyle,
  BarcodeStyle,
  QRCodeStyle,
  TableStyle,
} from '@/types'
import { useTemplateStore } from './template'
import { generateId } from '@/utils/id'

/**
 * 默认文本样式
 */
const DEFAULT_TEXT_STYLE: TextStyle = {
  fontFamily: 'Microsoft YaHei',
  fontSize: 12,
  fontWeight: 'normal',
  fontStyle: 'normal',
  textAlign: 'left',
  verticalAlign: 'top',
  color: '#000000',
  lineHeight: 1.2,
  textDecoration: 'none',
}

/**
 * 默认形状样式
 */
const DEFAULT_SHAPE_STYLE: ShapeStyle = {
  fill: '#ffffff',
  stroke: '#000000',
  strokeWidth: 1,
  radius: 0,
}

/**
 * 默认线条样式
 */
const DEFAULT_LINE_STYLE: LineStyle = {
  stroke: '#000000',
  strokeWidth: 1,
  strokeStyle: 'solid',
}

/**
 * 默认条形码样式
 */
const DEFAULT_BARCODE_STYLE: BarcodeStyle = {
  lineColor: '#000000',
  background: '#ffffff',
  barWidth: 2,
  height: 50,
  displayValue: true,
  fontSize: 12,
  textAlign: 'center',
  margin: 10,
}

/**
 * 默认二维码样式
 */
const DEFAULT_QRCODE_STYLE: QRCodeStyle = {
  colorDark: '#000000',
  colorLight: '#ffffff',
  errorCorrectionLevel: 'M',
  margin: 4,
}

/**
 * 默认表格样式
 */
const DEFAULT_TABLE_STYLE: TableStyle = {
  headerStyle: {
    backgroundColor: '#f0f0f0',
    fontWeight: 'bold',
  },
  cellStyle: {},
  borderWidth: 1,
  borderColor: '#000000',
  showHeader: true,
}

/**
 * 创建元素工厂函数
 */
export function createElement(type: ElementType, options: Partial<Element> = {}): Element {
  const base = {
    id: generateId(),
    x: 10,
    y: 10,
    width: 50,
    height: 20,
    rotation: 0,
    locked: false,
    visible: true,
    zIndex: 0,
    ...options,
  }

  switch (type) {
    case 'text':
      return {
        ...base,
        type: 'text',
        content: '文本',
        style: { ...DEFAULT_TEXT_STYLE },
      } as TextElement

    case 'image':
      return {
        ...base,
        type: 'image',
        src: '',
        fit: 'contain',
        opacity: 1,
      } as ImageElement

    case 'barcode':
      return {
        ...base,
        type: 'barcode',
        value: '12345678',
        format: 'CODE128',
        style: { ...DEFAULT_BARCODE_STYLE },
      } as BarcodeElement

    case 'qrcode':
      return {
        ...base,
        type: 'qrcode',
        value: 'https://example.com',
        style: { ...DEFAULT_QRCODE_STYLE },
      } as QRCodeElement

    case 'shape':
      return {
        ...base,
        type: 'shape',
        shapeType: 'rect',
        style: { ...DEFAULT_SHAPE_STYLE },
      } as ShapeElement

    case 'line':
      return {
        ...base,
        type: 'line',
        style: { ...DEFAULT_LINE_STYLE },
      } as LineElement

    case 'table':
      return {
        ...base,
        type: 'table',
        columns: [
          { key: 'col1', title: '列1', width: 33.3 },
          { key: 'col2', title: '列2', width: 33.3 },
          { key: 'col3', title: '列3', width: 33.4 },
        ],
        style: { ...DEFAULT_TABLE_STYLE },
      } as TableElement

    default:
      throw new Error(`未知的元素类型: ${type}`)
  }
}

export const useElementStore = defineStore('element', () => {
  // ==================== 状态 ====================

  /** 选中的元素 ID 列表 */
  const selectedElementIds = ref<Set<string>>(new Set())

  /** 悬停的元素 ID */
  const hoveredElementId = ref<string | null>(null)

  // ==================== 计算属性 ====================

  /** 获取当前模板元素列表 */
  const elements = computed(() => {
    const templateStore = useTemplateStore()
    return templateStore.currentTemplate?.elements ?? []
  })

  /** 选中的元素 ID 数组 */
  const selectedIds = computed(() => Array.from(selectedElementIds.value))

  /** 是否有选中元素 */
  const hasSelection = computed(() => selectedElementIds.value.size > 0)

  /** 选中的元素列表 */
  const selectedElements = computed(() => {
    return elements.value.filter((el) => selectedElementIds.value.has(el.id))
  })

  /** 单个选中元素（仅当选中一个时） */
  const singleSelectedElement = computed(() => {
    if (selectedElementIds.value.size !== 1) return null
    const id = selectedIds.value[0]
    return elements.value.find((el) => el.id === id) ?? null
  })

  // ==================== 方法 ====================

  /**
   * 添加元素
   */
  function addElement(type: ElementType, options: Partial<Element> = {}): Element {
    const templateStore = useTemplateStore()
    if (!templateStore.currentTemplate) {
      throw new Error('请先创建或打开模板')
    }

    const element = createElement(type, options)
    // 设置 zIndex 为当前最大值 + 1
    element.zIndex = Math.max(0, ...elements.value.map((el) => el.zIndex)) + 1

    templateStore.setElements([...elements.value, element])
    return element
  }

  /**
   * 更新元素
   */
  function updateElement(id: string, updates: Partial<Element>): void {
    const templateStore = useTemplateStore()
    if (!templateStore.currentTemplate) return

    const newElements = elements.value.map((el) => {
      if (el.id === id) {
        return { ...el, ...updates } as Element
      }
      return el
    })

    templateStore.setElements(newElements)
  }

  /**
   * 批量更新元素
   */
  function updateElements(updates: Array<{ id: string; changes: Partial<Element> }>): void {
    const templateStore = useTemplateStore()
    if (!templateStore.currentTemplate) return

    const updatesMap = new Map(updates.map((u) => [u.id, u.changes]))
    const newElements = elements.value.map((el) => {
      const changes = updatesMap.get(el.id)
      return changes ? ({ ...el, ...changes } as Element) : el
    })

    templateStore.setElements(newElements)
  }

  /**
   * 删除元素
   */
  function deleteElement(id: string): void {
    const templateStore = useTemplateStore()
    if (!templateStore.currentTemplate) return

    const newElements = elements.value.filter((el) => el.id !== id)
    templateStore.setElements(newElements)
    selectedElementIds.value.delete(id)
  }

  /**
   * 删除选中的元素
   */
  function deleteSelectedElements(): void {
    const templateStore = useTemplateStore()
    if (!templateStore.currentTemplate || !hasSelection.value) return

    const idsToDelete = new Set(selectedElementIds.value)
    const newElements = elements.value.filter((el) => !idsToDelete.has(el.id))
    templateStore.setElements(newElements)
    clearSelection()
  }

  /**
   * 复制元素
   */
  function duplicateElement(id: string): Element | null {
    const element = elements.value.find((el) => el.id === id)
    if (!element) return null

    const newElement = {
      ...element,
      id: generateId(),
      x: element.x + 5,
      y: element.y + 5,
    } as Element

    const templateStore = useTemplateStore()
    templateStore.setElements([...elements.value, newElement])

    return newElement
  }

  /**
   * 选中元素
   */
  function selectElement(id: string, addToSelection = false): void {
    if (addToSelection) {
      selectedElementIds.value.add(id)
    } else {
      selectedElementIds.value = new Set([id])
    }
  }

  /**
   * 添加到选中
   */
  function addToSelection(id: string): void {
    selectedElementIds.value.add(id)
  }

  /**
   * 从选中移除
   */
  function removeFromSelection(id: string): void {
    selectedElementIds.value.delete(id)
  }

  /**
   * 切换选中状态
   */
  function toggleSelection(id: string): void {
    if (selectedElementIds.value.has(id)) {
      selectedElementIds.value.delete(id)
    } else {
      selectedElementIds.value.add(id)
    }
  }

  /**
   * 全选
   */
  function selectAll(): void {
    selectedElementIds.value = new Set(elements.value.map((el) => el.id))
  }

  /**
   * 清除选中
   */
  function clearSelection(): void {
    selectedElementIds.value = new Set()
  }

  /**
   * 设置悬停元素
   */
  function setHoveredElement(id: string | null): void {
    hoveredElementId.value = id
  }

  /**
   * 移动元素层级
   */
  function bringToFront(id: string): void {
    const templateStore = useTemplateStore()
    if (!templateStore.currentTemplate) return

    const maxZIndex = Math.max(...elements.value.map((el) => el.zIndex))
    updateElement(id, { zIndex: maxZIndex + 1 })
  }

  /**
   * 移动到底层
   */
  function sendToBack(id: string): void {
    const minZIndex = Math.min(...elements.value.map((el) => el.zIndex))
    updateElement(id, { zIndex: minZIndex - 1 })
  }

  /**
   * 上移一层
   */
  function bringForward(id: string): void {
    const element = elements.value.find((el) => el.id === id)
    if (!element) return

    const sortedByZIndex = [...elements.value].sort((a, b) => a.zIndex - b.zIndex)
    const currentIndex = sortedByZIndex.findIndex((el) => el.id === id)

    if (currentIndex < sortedByZIndex.length - 1) {
      const nextElement = sortedByZIndex[currentIndex + 1]
      updateElements([
        { id, changes: { zIndex: nextElement.zIndex } },
        { id: nextElement.id, changes: { zIndex: element.zIndex } },
      ])
    }
  }

  /**
   * 下移一层
   */
  function sendBackward(id: string): void {
    const element = elements.value.find((el) => el.id === id)
    if (!element) return

    const sortedByZIndex = [...elements.value].sort((a, b) => a.zIndex - b.zIndex)
    const currentIndex = sortedByZIndex.findIndex((el) => el.id === id)

    if (currentIndex > 0) {
      const prevElement = sortedByZIndex[currentIndex - 1]
      updateElements([
        { id, changes: { zIndex: prevElement.zIndex } },
        { id: prevElement.id, changes: { zIndex: element.zIndex } },
      ])
    }
  }

  /**
   * 获取元素
   */
  function getElement(id: string): Element | undefined {
    return elements.value.find((el) => el.id === id)
  }

  // ==================== 剪贴板操作 ====================

  /** 剪贴板内容 */
  let clipboard: Element[] = []

  /**
   * 复制选中元素到剪贴板
   */
  function copySelected(): void {
    if (!hasSelection.value) return
    clipboard = selectedElements.value.map((el) => JSON.parse(JSON.stringify(el)))
  }

  /**
   * 粘贴剪贴板内容
   */
  function paste(): void {
    if (clipboard.length === 0) return
    const templateStore = useTemplateStore()
    if (!templateStore.currentTemplate) return

    const newElements: Element[] = []
    const newIds: string[] = []

    clipboard.forEach((el) => {
      const newElement = {
        ...JSON.parse(JSON.stringify(el)),
        id: generateId(),
        x: el.x + 5,
        y: el.y + 5,
        zIndex: Math.max(0, ...elements.value.map((e) => e.zIndex)) + 1,
      } as Element
      newElements.push(newElement)
      newIds.push(newElement.id)
    })

    templateStore.setElements([...elements.value, ...newElements])

    // 选中新粘贴的元素
    clearSelection()
    newIds.forEach((id) => selectedElementIds.value.add(id))
  }

  /**
   * 剪切选中元素
   */
  function cutSelected(): void {
    if (!hasSelection.value) return
    copySelected()
    deleteSelectedElements()
  }

  /**
   * 复制选中元素（原地复制并选中）
   */
  function duplicateSelected(): void {
    if (!hasSelection.value) return
    const templateStore = useTemplateStore()
    if (!templateStore.currentTemplate) return

    const newElements: Element[] = []
    const newIds: string[] = []

    selectedElements.value.forEach((el) => {
      const newElement = {
        ...JSON.parse(JSON.stringify(el)),
        id: generateId(),
        x: el.x + 5,
        y: el.y + 5,
        zIndex: Math.max(0, ...elements.value.map((e) => e.zIndex)) + 1,
      } as Element
      newElements.push(newElement)
      newIds.push(newElement.id)
    })

    templateStore.setElements([...elements.value, ...newElements])

    // 选中新复制的元素
    clearSelection()
    newIds.forEach((id) => selectedElementIds.value.add(id))
  }

  /**
   * 移动选中元素
   * @param dx X 方向偏移量 (mm)
   * @param dy Y 方向偏移量 (mm)
   */
  function moveSelected(dx: number, dy: number): void {
    if (!hasSelection.value) return
    const updates = selectedElements.value.map((el) => ({
      id: el.id,
      changes: {
        x: el.x + dx,
        y: el.y + dy,
      },
    }))
    updateElements(updates)
  }

  return {
    // 状态
    selectedElementIds,
    hoveredElementId,

    // 计算属性
    elements,
    selectedIds,
    hasSelection,
    selectedElements,
    singleSelectedElement,

    // 方法
    addElement,
    updateElement,
    updateElements,
    deleteElement,
    deleteSelectedElements,
    duplicateElement,
    selectElement,
    addToSelection,
    removeFromSelection,
    toggleSelection,
    selectAll,
    clearSelection,
    setHoveredElement,
    bringToFront,
    sendToBack,
    bringForward,
    sendBackward,
    getElement,
    // 剪贴板操作
    copySelected,
    paste,
    cutSelected,
    duplicateSelected,
    moveSelected,
  }
})
