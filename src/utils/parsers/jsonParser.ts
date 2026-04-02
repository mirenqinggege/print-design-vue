/**
 * JSON 文件解析工具
 * 解析 JSON 文件，支持对象数组格式，提取字段名和类型
 */

import type { DataSourceField } from '@/types'

export interface JsonParseResult {
  fields: DataSourceField[]
  data: Record<string, any>[]
  error?: string
}

/**
 * 推断字段类型
 */
function inferFieldType(value: unknown): DataSourceField['type'] {
  if (value === null || value === undefined) {
    return 'string'
  }

  if (typeof value === 'boolean') {
    return 'boolean'
  }

  if (typeof value === 'number') {
    // 检查是否为整数
    return Number.isInteger(value) ? 'number' : 'number'
  }

  if (typeof value === 'string') {
    // 检查是否为日期格式
    const datePattern = /^\d{4}-\d{2}-\d{2}/
    if (datePattern.test(value)) {
      return 'date'
    }
    return 'string'
  }

  return 'string'
}

/**
 * 从数据中提取字段信息
 */
function extractFields(data: Record<string, any>[]): DataSourceField[] {
  if (data.length === 0) {
    return []
  }

  const fieldMap = new Map<string, DataSourceField>()

  // 遍历所有记录，收集字段信息
  for (const record of data) {
    for (const [key, value] of Object.entries(record)) {
      if (!fieldMap.has(key)) {
        fieldMap.set(key, {
          key,
          name: key,
          type: inferFieldType(value),
        })
      }
    }
  }

  return Array.from(fieldMap.values())
}

/**
 * 解析 JSON 字符串
 */
export function parseJsonString(jsonString: string): JsonParseResult {
  try {
    const parsed = JSON.parse(jsonString)

    // 支持对象数组格式
    if (Array.isArray(parsed)) {
      // 确保每个元素都是对象
      if (parsed.length > 0 && typeof parsed[0] !== 'object') {
        return {
          fields: [],
          data: [],
          error: 'JSON 数组元素必须是对象',
        }
      }

      const data = parsed as Record<string, any>[]
      const fields = extractFields(data)

      return {
        fields,
        data,
      }
    }

    // 支持单个对象格式，转换为数组
    if (typeof parsed === 'object' && parsed !== null) {
      // 检查是否有 data 或 items 字段包含数组
      if (Array.isArray(parsed.data)) {
        const data = parsed.data as Record<string, any>[]
        const fields = extractFields(data)
        return { fields, data }
      }

      if (Array.isArray(parsed.items)) {
        const data = parsed.items as Record<string, any>[]
        const fields = extractFields(data)
        return { fields, data }
      }

      // 单个对象包装为数组
      const data = [parsed as Record<string, any>]
      const fields = extractFields(data)
      return { fields, data }
    }

    return {
      fields: [],
      data: [],
      error: '不支持的 JSON 格式，需要对象数组或单个对象',
    }
  } catch (e) {
    return {
      fields: [],
      data: [],
      error: `JSON 解析失败: ${e instanceof Error ? e.message : '未知错误'}`,
    }
  }
}

/**
 * 解析 JSON 文件
 */
export async function parseJsonFile(file: File): Promise<JsonParseResult> {
  return new Promise((resolve) => {
    const reader = new FileReader()

    reader.onload = () => {
      const content = reader.result as string
      resolve(parseJsonString(content))
    }

    reader.onerror = () => {
      resolve({
        fields: [],
        data: [],
        error: '文件读取失败',
      })
    }

    reader.readAsText(file, 'UTF-8')
  })
}
