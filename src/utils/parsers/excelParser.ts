/**
 * Excel 文件解析工具
 * 使用 xlsx 库解析 Excel，支持多 Sheet 选择，首行作为表头
 */

import * as XLSX from 'xlsx'
import type { DataSourceField } from '@/types'

export interface ExcelSheetInfo {
  name: string
  rowCount: number
  colCount: number
}

export interface ExcelParseResult {
  sheets: ExcelSheetInfo[]
  fields: DataSourceField[]
  data: Record<string, any>[]
  error?: string
}

/**
 * 推断字段类型
 */
function inferFieldType(value: unknown): DataSourceField['type'] {
  if (value === null || value === undefined || value === '') {
    return 'string'
  }

  if (typeof value === 'boolean') {
    return 'boolean'
  }

  if (typeof value === 'number') {
    return 'number'
  }

  if (typeof value === 'string') {
    // 检查是否为日期格式
    const datePattern = /^\d{4}-\d{2}-\d{2}/
    if (datePattern.test(value)) {
      return 'date'
    }
    // 检查是否为数字字符串
    if (!isNaN(Number(value)) && value.trim() !== '') {
      return 'number'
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
 * 将 Sheet 数据转换为对象数组
 * 首行作为表头
 */
function sheetToRecords(sheet: XLSX.WorkSheet): Record<string, any>[] {
  const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1')

  // 获取表头（第一行）
  const headers: string[] = []
  for (let col = range.s.c; col <= range.e.c; col++) {
    const cell = sheet[XLSX.utils.encode_cell({ r: 0, c: col })]
    headers.push(cell?.v?.toString() || `列${col + 1}`)
  }

  // 转换数据行
  const records: Record<string, any>[] = []
  for (let row = 1; row <= range.e.r; row++) {
    const record: Record<string, any> = {}
    let hasData = false

    for (let col = 0; col < headers.length; col++) {
      const cell = sheet[XLSX.utils.encode_cell({ r: row, c: col })]
      const value = cell?.v

      if (value !== undefined && value !== null && value !== '') {
        hasData = true
      }

      record[headers[col]] = value ?? ''
    }

    // 只添加有数据的行
    if (hasData) {
      records.push(record)
    }
  }

  return records
}

/**
 * 获取 Excel 文件的 Sheet 信息
 */
export function getSheetInfo(workbook: XLSX.WorkBook): ExcelSheetInfo[] {
  return workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name]
    const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1')
    return {
      name,
      rowCount: range.e.r + 1,
      colCount: range.e.c + 1,
    }
  })
}

/**
 * 解析 Excel 文件，返回所有 Sheet 信息
 */
export async function parseExcelFile(file: File): Promise<{
  sheets: ExcelSheetInfo[]
  workbook: XLSX.WorkBook
  error?: string
}> {
  return new Promise((resolve) => {
    const reader = new FileReader()

    reader.onload = () => {
      try {
        const data = reader.result
        const workbook = XLSX.read(data, { type: 'array' })
        const sheets = getSheetInfo(workbook)

        resolve({ sheets, workbook })
      } catch (e) {
        resolve({
          sheets: [],
          workbook: {} as XLSX.WorkBook,
          error: `Excel 解析失败: ${e instanceof Error ? e.message : '未知错误'}`,
        })
      }
    }

    reader.onerror = () => {
      resolve({
        sheets: [],
        workbook: {} as XLSX.WorkBook,
        error: '文件读取失败',
      })
    }

    reader.readAsArrayBuffer(file)
  })
}

/**
 * 解析指定的 Sheet
 */
export function parseExcelSheet(
  workbook: XLSX.WorkBook,
  sheetName: string
): ExcelParseResult {
  try {
    const sheet = workbook.Sheets[sheetName]
    if (!sheet) {
      return {
        sheets: [],
        fields: [],
        data: [],
        error: `Sheet "${sheetName}" 不存在`,
      }
    }

    const data = sheetToRecords(sheet)
    const fields = extractFields(data)

    return {
      sheets: getSheetInfo(workbook),
      fields,
      data,
    }
  } catch (e) {
    return {
      sheets: [],
      fields: [],
      data: [],
      error: `Sheet 解析失败: ${e instanceof Error ? e.message : '未知错误'}`,
    }
  }
}

/**
 * 解析 Excel 文件并返回第一个 Sheet 的数据
 */
export async function parseExcelFileFirstSheet(file: File): Promise<ExcelParseResult> {
  const result = await parseExcelFile(file)

  if (result.error || result.sheets.length === 0) {
    return {
      sheets: result.sheets,
      fields: [],
      data: [],
      error: result.error || 'Excel 文件没有 Sheet',
    }
  }

  return parseExcelSheet(result.workbook, result.sheets[0].name)
}
