/**
 * 快捷键系统
 * 提供常用的编辑快捷键支持
 */

import { onMounted, onUnmounted } from 'vue'
import { useElementStore } from '@/stores/element'
import { useHistoryStore } from '@/stores/history'
import { useTemplateStore } from '@/stores/template'

export function useShortcuts() {
  const elementStore = useElementStore()
  const historyStore = useHistoryStore()
  const templateStore = useTemplateStore()

  // 快捷键映射表
  const shortcuts: Record<string, (e: KeyboardEvent) => void> = {
    // 复制 Ctrl+C
    'ctrl+c': () => {
      elementStore.copySelected()
    },
    // 粘贴 Ctrl+V
    'ctrl+v': () => {
      elementStore.paste()
    },
    // 剪切 Ctrl+X
    'ctrl+x': () => {
      historyStore.pushState()
      elementStore.cutSelected()
    },
    // 删除 Delete
    delete: () => {
      historyStore.pushState()
      elementStore.deleteSelectedElements()
    },
    // 复制元素 Ctrl+D
    'ctrl+d': () => {
      historyStore.pushState()
      elementStore.duplicateSelected()
    },
    // 全选 Ctrl+A
    'ctrl+a': () => {
      elementStore.selectAll()
    },
    // 撤销 Ctrl+Z
    'ctrl+z': () => {
      const state = historyStore.undo()
      if (state) {
        historyStore.applyState(state)
      }
    },
    // 重做 Ctrl+Shift+Z
    'ctrl+shift+z': () => {
      const state = historyStore.redo()
      if (state) {
        historyStore.applyState(state)
      }
    },
    // 重做 Ctrl+Y
    'ctrl+y': () => {
      const state = historyStore.redo()
      if (state) {
        historyStore.applyState(state)
      }
    },
    // 左移 1mm
    arrowleft: () => {
      historyStore.pushState()
      elementStore.moveSelected(-1, 0)
    },
    // 右移 1mm
    arrowright: () => {
      historyStore.pushState()
      elementStore.moveSelected(1, 0)
    },
    // 上移 1mm
    arrowup: () => {
      historyStore.pushState()
      elementStore.moveSelected(0, -1)
    },
    // 下移 1mm
    arrowdown: () => {
      historyStore.pushState()
      elementStore.moveSelected(0, 1)
    },
    // 微调左移 0.1mm
    'ctrl+arrowleft': () => {
      historyStore.pushState()
      elementStore.moveSelected(-0.1, 0)
    },
    // 微调右移 0.1mm
    'ctrl+arrowright': () => {
      historyStore.pushState()
      elementStore.moveSelected(0.1, 0)
    },
    // 微调上移 0.1mm
    'ctrl+arrowup': () => {
      historyStore.pushState()
      elementStore.moveSelected(0, -0.1)
    },
    // 微调下移 0.1mm
    'ctrl+arrowdown': () => {
      historyStore.pushState()
      elementStore.moveSelected(0, 0.1)
    },
    // 保存 Ctrl+S
    'ctrl+s': () => {
      templateStore.saveTemplate()
    },
  }

  // 键盘事件处理
  function handleKeyDown(e: KeyboardEvent) {
    // 检查是否在输入框中
    const target = e.target as HTMLElement
    const isInput =
      target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable

    // 构建快捷键字符串
    const key = [
      e.ctrlKey && 'ctrl',
      e.shiftKey && 'shift',
      e.altKey && 'alt',
      e.key.toLowerCase(),
    ]
      .filter(Boolean)
      .join('+')

    const handler = shortcuts[key]

    if (handler) {
      // 对于某些快捷键，在输入框中不响应
      if (isInput) {
        // Ctrl+A 在输入框中应该选中文字
        // Ctrl+C/V/X 在输入框中应该正常工作
        // 其他编辑操作在输入框中不响应
        const allowedInInput = ['ctrl+c', 'ctrl+v', 'ctrl+x', 'ctrl+s']
        if (!allowedInInput.includes(key)) {
          return
        }
      }

      e.preventDefault()
      handler(e)
    }
  }

  // 启用快捷键
  function enable() {
    window.addEventListener('keydown', handleKeyDown)
  }

  // 禁用快捷键
  function disable() {
    window.removeEventListener('keydown', handleKeyDown)
  }

  onMounted(enable)
  onUnmounted(disable)

  return { enable, disable }
}
