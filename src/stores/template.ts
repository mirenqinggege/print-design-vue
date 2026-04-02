/**
 * 模板状态管理
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Template, PaperType, Element } from '@/types'
import { db } from '@/utils/db'
import { generateId } from '@/utils/id'

/**
 * 纸张预设配置
 */
export const PAPER_PRESETS: Record<PaperType, { name: string; width: number; height: number }> = {
  'a4': { name: 'A4', width: 210, height: 297 },
  'a5': { name: 'A5', width: 148, height: 210 },
  'letter': { name: 'Letter', width: 215.9, height: 279.4 },
  'thermal-80': { name: '热敏纸 80mm', width: 80, height: 50 },
  'thermal-58': { name: '热敏纸 58mm', width: 58, height: 40 },
  'label-40x30': { name: '标签 40x30mm', width: 40, height: 30 },
  'label-50x30': { name: '标签 50x30mm', width: 50, height: 30 },
  'label-100x70': { name: '标签 100x70mm', width: 100, height: 70 },
  'custom': { name: '自定义', width: 100, height: 100 },
}

/**
 * 创建空白模板
 */
export function createEmptyTemplate(name = '未命名模板'): Template {
  const now = Date.now()
  return {
    id: generateId(),
    name,
    width: 80,
    height: 50,
    paperType: 'thermal-80',
    elements: [],
    createdAt: now,
    updatedAt: now,
  }
}

export const useTemplateStore = defineStore('template', () => {
  // ==================== 状态 ====================

  /** 当前编辑的模板 */
  const currentTemplate = ref<Template | null>(null)

  /** 模板列表 */
  const templateList = ref<Template[]>([])

  /** 是否正在加载 */
  const isLoading = ref(false)

  /** 是否有未保存的更改 */
  const isDirty = ref(false)

  // ==================== 计算属性 ====================

  /** 是否有当前模板 */
  const hasTemplate = computed(() => currentTemplate.value !== null)

  /** 当前模板名称 */
  const templateName = computed(() => currentTemplate.value?.name ?? '')

  /** 当前模板尺寸 */
  const templateSize = computed(() => {
    if (!currentTemplate.value) return { width: 0, height: 0 }
    return {
      width: currentTemplate.value.width,
      height: currentTemplate.value.height,
    }
  })

  // ==================== 方法 ====================

  /**
   * 加载模板列表
   */
  async function loadTemplateList(): Promise<void> {
    isLoading.value = true
    try {
      templateList.value = await db.listTemplates()
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 新建模板
   */
  function newTemplate(name?: string): void {
    currentTemplate.value = createEmptyTemplate(name)
    isDirty.value = false
  }

  /**
   * 打开模板
   */
  async function openTemplate(id: string): Promise<void> {
    isLoading.value = true
    try {
      const template = await db.getTemplate(id)
      if (template) {
        currentTemplate.value = template
        isDirty.value = false
      } else {
        throw new Error('模板不存在')
      }
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 保存当前模板
   */
  async function saveTemplate(): Promise<void> {
    if (!currentTemplate.value) return

    isLoading.value = true
    try {
      currentTemplate.value.updatedAt = Date.now()
      // 转换为普通对象，避免 Vue 响应式 Proxy 无法被 IndexedDB 序列化
      const template = JSON.parse(JSON.stringify(currentTemplate.value))
      await db.saveTemplate(template)
      isDirty.value = false
      // 更新列表
      await loadTemplateList()
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 另存为新模板
   */
  async function saveAsTemplate(name: string): Promise<void> {
    if (!currentTemplate.value) return

    const newTemplate: Template = {
      ...JSON.parse(JSON.stringify(currentTemplate.value)),
      id: generateId(),
      name,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }

    isLoading.value = true
    try {
      await db.saveTemplate(newTemplate)
      currentTemplate.value = newTemplate
      isDirty.value = false
      await loadTemplateList()
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 删除模板
   */
  async function deleteTemplate(id: string): Promise<void> {
    isLoading.value = true
    try {
      await db.deleteTemplate(id)
      // 如果删除的是当前模板，清空当前模板
      if (currentTemplate.value?.id === id) {
        currentTemplate.value = null
      }
      await loadTemplateList()
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 更新模板基本信息（名称、尺寸等）
   */
  function updateTemplateInfo(updates: Partial<Pick<Template, 'name' | 'width' | 'height' | 'paperType'>>): void {
    if (!currentTemplate.value) return

    Object.assign(currentTemplate.value, updates)
    currentTemplate.value.updatedAt = Date.now()
    isDirty.value = true
  }

  /**
   * 设置模板元素
   */
  function setElements(elements: Element[]): void {
    if (!currentTemplate.value) return

    currentTemplate.value.elements = elements
    currentTemplate.value.updatedAt = Date.now()
    isDirty.value = true
  }

  /**
   * 关闭当前模板
   */
  function closeTemplate(): void {
    currentTemplate.value = null
    isDirty.value = false
  }

  return {
    // 状态
    currentTemplate,
    templateList,
    isLoading,
    isDirty,

    // 计算属性
    hasTemplate,
    templateName,
    templateSize,

    // 方法
    loadTemplateList,
    newTemplate,
    openTemplate,
    saveTemplate,
    saveAsTemplate,
    deleteTemplate,
    updateTemplateInfo,
    setElements,
    closeTemplate,
  }
})
