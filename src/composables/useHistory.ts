/**
 * 历史记录操作 Hook
 * 封装历史记录 Store 的操作，提供便捷的撤销/重做接口
 */

import { computed } from 'vue'
import { useHistoryStore } from '@/stores/history'
import { useTemplateStore } from '@/stores/template'
import { useElementStore } from '@/stores/element'

export function useHistory() {
  const historyStore = useHistoryStore()
  const templateStore = useTemplateStore()
  const elementStore = useElementStore()

  // 计算属性
  const canUndo = computed(() => historyStore.canUndo)
  const canRedo = computed(() => historyStore.canRedo)
  const undoStackSize = computed(() => historyStore.undoStackSize)
  const redoStackSize = computed(() => historyStore.redoStackSize)

  /**
   * 保存当前状态快照
   * 在执行修改操作前调用
   */
  function pushState(): void {
    if (!templateStore.hasTemplate) return
    historyStore.pushState()
  }

  /**
   * 执行撤销操作
   */
  function undo(): void {
    const state = historyStore.undo()
    if (state) {
      // 保存当前选中状态
      const selectedIds = [...elementStore.selectedIds]

      // 应用历史状态
      historyStore.applyState(state)

      // 尝试恢复选中状态（如果元素仍存在）
      const existingIds = new Set(state.elements.map(el => el.id))
      selectedIds.forEach(id => {
        if (!existingIds.has(id)) {
          elementStore.selectedElementIds.delete(id)
        }
      })
    }
  }

  /**
   * 执行重做操作
   */
  function redo(): void {
    const state = historyStore.redo()
    if (state) {
      // 保存当前选中状态
      const selectedIds = [...elementStore.selectedIds]

      // 应用历史状态
      historyStore.applyState(state)

      // 尝试恢复选中状态（如果元素仍存在）
      const existingIds = new Set(state.elements.map(el => el.id))
      selectedIds.forEach(id => {
        if (!existingIds.has(id)) {
          elementStore.selectedElementIds.delete(id)
        }
      })
    }
  }

  /**
   * 清空历史记录
   */
  function clearHistory(): void {
    historyStore.clearHistory()
  }

  /**
   * 包装一个操作函数，自动处理历史记录
   * @param fn 要执行的操作函数
   */
  function withHistory<T extends (...args: any[]) => any>(fn: T): T {
    return ((...args: Parameters<T>) => {
      pushState()
      return fn(...args)
    }) as T
  }

  return {
    // 计算属性
    canUndo,
    canRedo,
    undoStackSize,
    redoStackSize,

    // 方法
    pushState,
    undo,
    redo,
    clearHistory,
    withHistory,
  }
}

/**
 * 键盘快捷键 Hook
 * 用于处理撤销/重做快捷键
 */
export function useHistoryShortcuts() {
  const { canUndo, canRedo, undo, redo } = useHistory()

  function handleKeydown(e: KeyboardEvent) {
    // Ctrl+Z / Cmd+Z 撤销
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
      e.preventDefault()
      if (canUndo.value) {
        undo()
      }
    }

    // Ctrl+Shift+Z / Cmd+Shift+Z 或 Ctrl+Y 重做
    if ((e.ctrlKey || e.metaKey) && ((e.key === 'z' && e.shiftKey) || e.key === 'y')) {
      e.preventDefault()
      if (canRedo.value) {
        redo()
      }
    }
  }

  return {
    handleKeydown,
  }
}
