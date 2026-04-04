/**
 * 表达式引擎
 * 支持简单模板表达式解析和求值
 * 支持条件表达式和脚本计算
 */

import { evaluate as mathEvaluate } from 'mathjs'

/**
 * 格式化函数类型
 */
type FormatFunction = (value: any, ...args: string[]) => string

/**
 * 内置格式化函数
 */
const formatFunctions: Record<string, FormatFunction> = {
  // 数字格式化
  number: (value: any) => {
    const num = Number(value)
    return isNaN(num) ? '' : num.toLocaleString()
  },

  // 货币格式化
  currency: (value: any, symbol = '¥') => {
    const num = Number(value)
    return isNaN(num) ? '' : `${symbol}${num.toFixed(2)}`
  },

  // 百分比格式化
  percent: (value: any) => {
    const num = Number(value)
    return isNaN(num) ? '' : `${(num * 100).toFixed(2)}%`
  },

  // 日期格式化
  date: (value: any, format = 'YYYY-MM-DD') => {
    if (!value) return ''
    try {
      const date = new Date(value)
      if (isNaN(date.getTime())) return String(value)

      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')

      return format
        .replace('YYYY', String(year))
        .replace('MM', month)
        .replace('DD', day)
        .replace('HH', hours)
        .replace('mm', minutes)
        .replace('ss', seconds)
    } catch {
      return String(value)
    }
  },

  // 大写字母
  upper: (value: any) => String(value ?? '').toUpperCase(),

  // 小写字母
  lower: (value: any) => String(value ?? '').toLowerCase(),

  // 四舍五入
  round: (value: any, precision = '0') => {
    const num = Number(value)
    const p = Number(precision)
    return isNaN(num) ? '' : String(num.toFixed(p))
  },

  // 截断
  truncate: (value: any, length = '50') => {
    const str = String(value ?? '')
    const len = Number(length)
    return str.length > len ? str.slice(0, len) + '...' : str
  },

  // 默认值
  default: (value: any, defaultValue = '') => {
    return value === null || value === undefined || value === '' ? defaultValue : String(value)
  },
}

/**
 * 安全获取嵌套属性值
 */
function getNestedValue(obj: Record<string, any>, path: string): any {
  const keys = path.split('.')
  let value: any = obj

  for (const key of keys) {
    if (value === null || value === undefined) {
      return undefined
    }
    value = value[key]
  }

  return value
}

/**
 * 解析表达式
 * 格式: {{field}} 或 {{field | format}} 或 {{field | format:arg1:arg2}}
 */
function parseExpression(expression: string): {
  fieldPath: string
  formatFn?: string
  formatArgs: string[]
} {
  const trimmed = expression.trim()

  // 检查是否有格式化函数
  const pipeIndex = trimmed.indexOf('|')

  if (pipeIndex === -1) {
    return {
      fieldPath: trimmed,
      formatArgs: [],
    }
  }

  const fieldPath = trimmed.slice(0, pipeIndex).trim()
  const formatPart = trimmed.slice(pipeIndex + 1).trim()

  // 解析格式化函数和参数
  const colonIndex = formatPart.indexOf(':')

  if (colonIndex === -1) {
    return {
      fieldPath,
      formatFn: formatPart,
      formatArgs: [],
    }
  }

  const formatFn = formatPart.slice(0, colonIndex).trim()
  const argsStr = formatPart.slice(colonIndex + 1)
  const formatArgs = argsStr.split(':').map((arg) => arg.trim())

  return {
    fieldPath,
    formatFn,
    formatArgs,
  }
}

/**
 * 求值单个表达式
 */
function evaluateExpression(
  expression: string,
  data: Record<string, any>
): string {
  const { fieldPath, formatFn, formatArgs } = parseExpression(expression)

  // 获取字段值
  let value = getNestedValue(data, fieldPath)

  // 如果没有格式化函数，直接返回值
  if (!formatFn) {
    return value === null || value === undefined ? '' : String(value)
  }

  // 应用格式化函数
  const formatter = formatFunctions[formatFn]
  if (formatter) {
    return formatter(value, ...formatArgs)
  }

  // 未知格式化函数，返回原值
  return value === null || value === undefined ? '' : String(value)
}

/**
 * 表达式匹配正则
 * 匹配 {{...}} 格式的表达式
 */
const EXPRESSION_REGEX = /\{\{([^}]+)\}\}/g

/**
 * 求值模板
 * @param template 模板字符串，包含 {{field}} 表达式
 * @param data 数据对象
 * @returns 渲染后的字符串
 */
export function evaluate(template: string, data: Record<string, any> = {}): string {
  if (!template) return ''

  return template.replace(EXPRESSION_REGEX, (match, expression) => {
    try {
      return evaluateExpression(expression, data)
    } catch {
      // 表达式求值失败，保留原表达式
      return match
    }
  })
}

/**
 * 检查模板中是否包含表达式
 */
export function hasExpression(template: string): boolean {
  return EXPRESSION_REGEX.test(template)
}

/**
 * 提取模板中的所有字段路径
 */
export function extractFieldPaths(template: string): string[] {
  const paths: string[] = []
  const regex = new RegExp(EXPRESSION_REGEX.source, 'g')
  let match

  while ((match = regex.exec(template)) !== null) {
    const expression = match[1]
    const { fieldPath } = parseExpression(expression)
    if (fieldPath && !paths.includes(fieldPath)) {
      paths.push(fieldPath)
    }
  }

  return paths
}

/**
 * 添加自定义格式化函数
 */
export function registerFormatFunction(name: string, fn: FormatFunction): void {
  formatFunctions[name] = fn
}

/**
 * 获取所有可用的格式化函数名称
 */
export function getAvailableFormatFunctions(): string[] {
  return Object.keys(formatFunctions)
}

/**
 * 批量求值
 * 对数据数组中的每条数据求值模板
 */
export function evaluateBatch(
  template: string,
  dataArray: Record<string, any>[]
): string[] {
  return dataArray.map((data) => evaluate(template, data))
}

// ==================== 条件表达式与脚本计算 ====================

/**
 * 条件表达式求值
 * 支持比较运算符: >, <, >=, <=, ===, !==, ==, !=
 * 支持逻辑运算符: &&, ||, !
 * @param expression 条件表达式，如 "amount > 100" 或 "status === 'paid'"
 * @param data 数据对象
 * @returns 布尔值
 */
export function evaluateCondition(
  expression: string,
  data: Record<string, any> = {}
): boolean {
  if (!expression || !expression.trim()) return true

  try {
    // 使用 mathjs 求值
    const result = mathEvaluate(expression, data)
    return Boolean(result)
  } catch {
    // 求值失败，返回 false
    console.warn(`条件表达式求值失败: ${expression}`)
    return false
  }
}

/**
 * 脚本表达式求值
 * 支持数学运算: +, -, *, /, %, ^
 * 支持数学函数: sin, cos, tan, sqrt, abs, round, ceil, floor, log, exp 等
 * @param expression 计算表达式，如 "price * quantity" 或 "amount * 0.1"
 * @param data 数据对象
 * @returns 计算结果
 */
export function evaluateScript(
  expression: string,
  data: Record<string, any> = {}
): any {
  if (!expression || !expression.trim()) return null

  try {
    // 使用 mathjs 求值
    const result = mathEvaluate(expression, data)
    return result
  } catch {
    // 求值失败，返回 null
    console.warn(`脚本表达式求值失败: ${expression}`)
    return null
  }
}

/**
 * 获取字段值
 * 支持嵌套路径，如 "order.item.price"
 * @param fieldPath 字段路径
 * @param data 数据对象
 * @returns 字段值
 */
export function evaluateField(
  fieldPath: string,
  data: Record<string, any> = {}
): any {
  if (!fieldPath || !fieldPath.trim()) return undefined

  return getNestedValue(data, fieldPath)
}
