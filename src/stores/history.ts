/**
 * 历史记录状态管理
 * 实现撤销/重做功能
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Element, HistoryState } from '@/types'
import { useTemplateStore } from './template'

/** 最大历史记录数 */
const MAX_HISTORY_SIZE = 50

export const useHistoryStore = defineStore('history', () => {
  // ==================== 状态 ====================

  /** 撤销栈 */
  const undoStack = ref<HistoryState[]>([])

  /** 重做栈 */
  const redoStack = ref<HistoryState[]>([])

  /** 是否正在执行撤销/重做操作（防止循环触发） */
  const isPerformingAction = ref(false)

  // ==================== 计算属性 ====================

  /** 是否可以撤销 */
  const canUndo = computed(() => undoStack.value.length > 0)

  /** 是否可以重做 */
  const canRedo = computed(() => redoStack.value.length > 0)

  /** 撤销栈大小 */
  const undoStackSize = computed(() => undoStack.value.length)

  /** 重做栈大小 */
  const redoStackSize = computed(() => redoStack.value.length)

  // ==================== 方法 ====================

  /**
   * 获取当前元素的深拷贝
   */
  function getCurrentElements(): Element[] {
    const templateStore = useTemplateStore()
    if (!templateStore.currentTemplate) return []
    // 深拷贝避免引用问题
    return JSON.parse(JSON.stringify(templateStore.currentTemplate.elements))
  }

  /**
   * 保存当前状态快照
   * 在执行操作前调用，保存操作前的状态
   */
  function pushState(): void {
    if (isPerformingAction.value) return

    const elements = getCurrentElements()
    if (elements.length === 0 && undoStack.value.length === 0) return

    const state: HistoryState = {
      elements,
      timestamp: Date.now(),
    }

    // 添加到撤销栈
    undoStack.value.push(state)

    // 限制栈大小
    if (undoStack.value.length > MAX_HISTORY_SIZE) {
      undoStack.value.shift()
    }

    // 清空重做栈（新操作使重做栈失效）
    redoStack.value = []
  }

  /**
   * 撤销操作
   * @returns 撤销后的状态，如果没有可撤销的则返回 null
   */
  function undo(): HistoryState | null {
    if (!canUndo.value) return null

    isPerformingAction.value = true

    try {
      // 保存当前状态到重做栈
      const currentState: HistoryState = {
        elements: getCurrentElements(),
        timestamp: Date.now(),
      }
      redoStack.value.push(currentState)

      // 从撤销栈取出上一个状态
      const previousState = undoStack.value.pop()!

      return previousState
    } finally {
      isPerformingAction.value = false
    }
  }

  /**
   * 重做操作
   * @returns 重做后的状态，如果没有可重做的则返回 null
   */
  function redo(): HistoryState | null {
    if (!canRedo.value) return null

    isPerformingAction.value = true

    try {
      // 保存当前状态到撤销栈
      const currentState: HistoryState = {
        elements: getCurrentElements(),
        timestamp: Date.now(),
      }
      undoStack.value.push(currentState)

      // 从重做栈取出状态
      const nextState = redoStack.value.pop()!

      return nextState
    } finally {
      isPerformingAction.value = false
    }
  }

  /**
   * 清空所有历史记录
   */
  function clearHistory(): void {
    undoStack.value = []
    redoStack.value = []
  }

  /**
   * 应用历史状态到当前模板
   */
  function applyState(state: HistoryState): void {
    const templateStore = useTemplateStore()
    if (!templateStore.currentTemplate) return

    templateStore.setElements(state.elements)
  }

  return {
    // 状态
    undoStack,
    redoStack,
    isPerformingAction,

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
    applyState,
  }
})
