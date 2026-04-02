/**
 * IndexedDB 数据库封装
 * 用于存储打印模板和数据源
 */

import type { Template, DataSource } from '@/types'

const DB_NAME = 'PrintTemplateDB'
const DB_VERSION = 1

const STORES = {
  templates: 'templates',
  dataSources: 'dataSources',
  settings: 'settings',
} as const

/**
 * 模板数据库封装类
 */
class TemplateDB {
  private db: IDBDatabase | null = null

  /**
   * 初始化数据库
   */
  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION)

      request.onerror = () => {
        reject(new Error(`数据库打开失败: ${request.error?.message}`))
      }

      request.onsuccess = () => {
        this.db = request.result
        resolve()
      }

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result

        // 创建 templates store
        if (!db.objectStoreNames.contains(STORES.templates)) {
          const templateStore = db.createObjectStore(STORES.templates, { keyPath: 'id' })
          templateStore.createIndex('name', 'name', { unique: false })
          templateStore.createIndex('createdAt', 'createdAt', { unique: false })
          templateStore.createIndex('updatedAt', 'updatedAt', { unique: false })
        }

        // 创建 dataSources store
        if (!db.objectStoreNames.contains(STORES.dataSources)) {
          const dataSourceStore = db.createObjectStore(STORES.dataSources, { keyPath: 'id' })
          dataSourceStore.createIndex('name', 'name', { unique: false })
          dataSourceStore.createIndex('type', 'type', { unique: false })
        }

        // 创建 settings store
        if (!db.objectStoreNames.contains(STORES.settings)) {
          db.createObjectStore(STORES.settings, { keyPath: 'key' })
        }
      }
    })
  }

  /**
   * 异步确保数据库已初始化
   */
  private async ensureDbAsync(): Promise<IDBDatabase> {
    if (!this.db) {
      // 尝试初始化
      await this.init()
    }
    if (!this.db) {
      throw new Error('数据库初始化失败')
    }
    return this.db
  }

  // ==================== 模板操作 ====================

  /**
   * 保存模板（新增或更新）
   */
  async saveTemplate(template: Template): Promise<void> {
    const db = await this.ensureDbAsync()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.templates, 'readwrite')
      const store = transaction.objectStore(STORES.templates)
      const request = store.put(template)

      request.onerror = () => {
        reject(new Error(`保存模板失败: ${request.error?.message}`))
      }

      transaction.oncomplete = () => {
        resolve()
      }
    })
  }

  /**
   * 获取单个模板
   */
  async getTemplate(id: string): Promise<Template | null> {
    const db = await this.ensureDbAsync()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.templates, 'readonly')
      const store = transaction.objectStore(STORES.templates)
      const request = store.get(id)

      request.onerror = () => {
        reject(new Error(`获取模板失败: ${request.error?.message}`))
      }

      request.onsuccess = () => {
        resolve(request.result || null)
      }
    })
  }

  /**
   * 获取所有模板列表
   */
  async listTemplates(): Promise<Template[]> {
    const db = await this.ensureDbAsync()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.templates, 'readonly')
      const store = transaction.objectStore(STORES.templates)
      const request = store.getAll()

      request.onerror = () => {
        reject(new Error(`获取模板列表失败: ${request.error?.message}`))
      }

      request.onsuccess = () => {
        resolve(request.result || [])
      }
    })
  }

  /**
   * 删除模板
   */
  async deleteTemplate(id: string): Promise<void> {
    const db = await this.ensureDbAsync()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.templates, 'readwrite')
      const store = transaction.objectStore(STORES.templates)
      const request = store.delete(id)

      request.onerror = () => {
        reject(new Error(`删除模板失败: ${request.error?.message}`))
      }

      transaction.oncomplete = () => {
        resolve()
      }
    })
  }

  // ==================== 数据源操作 ====================

  /**
   * 保存数据源
   */
  async saveDataSource(dataSource: DataSource): Promise<void> {
    const db = await this.ensureDbAsync()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.dataSources, 'readwrite')
      const store = transaction.objectStore(STORES.dataSources)
      const request = store.put(dataSource)

      request.onerror = () => {
        reject(new Error(`保存数据源失败: ${request.error?.message}`))
      }

      transaction.oncomplete = () => {
        resolve()
      }
    })
  }

  /**
   * 获取单个数据源
   */
  async getDataSource(id: string): Promise<DataSource | null> {
    const db = await this.ensureDbAsync()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.dataSources, 'readonly')
      const store = transaction.objectStore(STORES.dataSources)
      const request = store.get(id)

      request.onerror = () => {
        reject(new Error(`获取数据源失败: ${request.error?.message}`))
      }

      request.onsuccess = () => {
        resolve(request.result || null)
      }
    })
  }

  /**
   * 获取所有数据源列表
   */
  async listDataSources(): Promise<DataSource[]> {
    const db = await this.ensureDbAsync()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.dataSources, 'readonly')
      const store = transaction.objectStore(STORES.dataSources)
      const request = store.getAll()

      request.onerror = () => {
        reject(new Error(`获取数据源列表失败: ${request.error?.message}`))
      }

      request.onsuccess = () => {
        resolve(request.result || [])
      }
    })
  }

  /**
   * 删除数据源
   */
  async deleteDataSource(id: string): Promise<void> {
    const db = await this.ensureDbAsync()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.dataSources, 'readwrite')
      const store = transaction.objectStore(STORES.dataSources)
      const request = store.delete(id)

      request.onerror = () => {
        reject(new Error(`删除数据源失败: ${request.error?.message}`))
      }

      transaction.oncomplete = () => {
        resolve()
      }
    })
  }

  // ==================== 设置操作 ====================

  /**
   * 保存设置
   */
  async saveSetting<T>(key: string, value: T): Promise<void> {
    const db = await this.ensureDbAsync()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.settings, 'readwrite')
      const store = transaction.objectStore(STORES.settings)
      const request = store.put({ key, value })

      request.onerror = () => {
        reject(new Error(`保存设置失败: ${request.error?.message}`))
      }

      transaction.oncomplete = () => {
        resolve()
      }
    })
  }

  /**
   * 获取设置
   */
  async getSetting<T>(key: string): Promise<T | null> {
    const db = await this.ensureDbAsync()
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORES.settings, 'readonly')
      const store = transaction.objectStore(STORES.settings)
      const request = store.get(key)

      request.onerror = () => {
        reject(new Error(`获取设置失败: ${request.error?.message}`))
      }

      request.onsuccess = () => {
        resolve(request.result?.value ?? null)
      }
    })
  }
}

// 导出单例实例
export const db = new TemplateDB()
export type { TemplateDB }
