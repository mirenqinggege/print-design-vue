/**
 * 数据源状态管理
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { DataSource, DataSourceField } from '@/types'
import { db } from '@/utils/db'
import { generateId } from '@/utils/id'

export const useDataSourceStore = defineStore('dataSource', () => {
  // ==================== 状态 ====================

  /** 数据源列表 */
  const dataSources = ref<DataSource[]>([])

  /** 当前选中的数据源 ID */
  const selectedDataSourceId = ref<string | null>(null)

  /** 是否正在加载 */
  const isLoading = ref(false)

  /** 数据预览（当前选中数据源的前 N 条数据） */
  const previewData = ref<Record<string, any>[]>([])

  /** 预览数据条数限制 */
  const PREVIEW_LIMIT = 10

  // ==================== 计算属性 ====================

  /** 是否有数据源 */
  const hasDataSources = computed(() => dataSources.value.length > 0)

  /** 当前选中的数据源 */
  const selectedDataSource = computed(() => {
    if (!selectedDataSourceId.value) return null
    return dataSources.value.find((ds) => ds.id === selectedDataSourceId.value) ?? null
  })

  /** 当前选中数据源的字段列表 */
  const selectedFields = computed(() => {
    return selectedDataSource.value?.fields ?? []
  })

  // ==================== 方法 ====================

  /**
   * 加载数据源列表
   */
  async function loadDataSources(): Promise<void> {
    isLoading.value = true
    try {
      dataSources.value = await db.listDataSources()
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 添加数据源
   */
  async function addDataSource(dataSource: Omit<DataSource, 'id' | 'createdAt'>): Promise<DataSource> {
    const newDataSource: DataSource = {
      ...dataSource,
      id: generateId(),
      createdAt: Date.now(),
    }

    isLoading.value = true
    try {
      // 转换为普通对象，避免 Vue 响应式 Proxy 无法被 IndexedDB 序列化
      const plainDataSource = JSON.parse(JSON.stringify(newDataSource))
      await db.saveDataSource(plainDataSource)
      dataSources.value.push(newDataSource)
      return newDataSource
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 更新数据源
   */
  async function updateDataSource(id: string, updates: Partial<DataSource>): Promise<void> {
    const index = dataSources.value.findIndex((ds) => ds.id === id)
    if (index === -1) return

    const updatedDataSource = {
      ...dataSources.value[index],
      ...updates,
    }

    isLoading.value = true
    try {
      const plainDataSource = JSON.parse(JSON.stringify(updatedDataSource))
      await db.saveDataSource(plainDataSource)
      dataSources.value[index] = updatedDataSource
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 删除数据源
   */
  async function deleteDataSource(id: string): Promise<void> {
    isLoading.value = true
    try {
      await db.deleteDataSource(id)
      dataSources.value = dataSources.value.filter((ds) => ds.id !== id)
      if (selectedDataSourceId.value === id) {
        selectedDataSourceId.value = null
        previewData.value = []
      }
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 选择数据源
   */
  function selectDataSource(id: string | null): void {
    selectedDataSourceId.value = id
    if (id) {
      const dataSource = dataSources.value.find((ds) => ds.id === id)
      if (dataSource) {
        previewData.value = dataSource.data.slice(0, PREVIEW_LIMIT)
      }
    } else {
      previewData.value = []
    }
  }

  /**
   * 获取数据源
   */
  function getDataSource(id: string): DataSource | undefined {
    return dataSources.value.find((ds) => ds.id === id)
  }

  /**
   * 获取数据源字段路径列表（用于绑定选择器）
   * 支持嵌套字段，如 "user.name"
   */
  function getFieldPaths(dataSourceId: string, prefix = ''): string[] {
    const dataSource = getDataSource(dataSourceId)
    if (!dataSource) return []

    const paths: string[] = []
    for (const field of dataSource.fields) {
      const path = prefix ? `${prefix}.${field.key}` : field.key
      paths.push(path)
    }
    return paths
  }

  /**
   * 根据字段路径获取字段信息
   */
  function getFieldByPath(dataSourceId: string, fieldPath: string): DataSourceField | null {
    const dataSource = getDataSource(dataSourceId)
    if (!dataSource) return null

    // 简单字段直接查找
    if (!fieldPath.includes('.')) {
      return dataSource.fields.find((f) => f.key === fieldPath) ?? null
    }

    // 嵌套字段暂不支持，返回 null
    // TODO: 支持嵌套对象字段
    return null
  }

  return {
    // 状态
    dataSources,
    selectedDataSourceId,
    isLoading,
    previewData,

    // 计算属性
    hasDataSources,
    selectedDataSource,
    selectedFields,

    // 方法
    loadDataSources,
    addDataSource,
    updateDataSource,
    deleteDataSource,
    selectDataSource,
    getDataSource,
    getFieldPaths,
    getFieldByPath,
  }
})
