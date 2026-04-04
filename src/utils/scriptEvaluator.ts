/**
 * 脚本计算求值器
 * 用于计算动态值（如总价、折扣等）
 */

import { evaluateScript, evaluateField } from './expressionEngine'

/**
 * 求值脚本表达式
 * @param expression 脚本表达式
 * @param data 数据对象
 * @returns 计算结果
 */
export function evaluateScriptExpression(
  expression: string,
  data: Record<string, any> = {}
): any {
  if (!expression || !expression.trim()) return null

  return evaluateScript(expression, data)
}

/**
 * 求值带格式化的脚本表达式
 * @param expression 脚本表达式
 * @param data 数据对象
 * @param format 格式化类型
 * @returns 格式化后的字符串
 */
export function evaluateScriptWithFormat(
  expression: string,
  data: Record<string, any> = {},
  format?: 'number' | 'currency' | 'percent' | 'round'
): string {
  const result = evaluateScriptExpression(expression, data)

  if (result === null || result === undefined) return ''

  switch (format) {
    case 'number':
      return result.toLocaleString()
    case 'currency':
      return `¥${Number(result).toFixed(2)}`
    case 'percent':
      return `${(Number(result) * 100).toFixed(2)}%`
    case 'round':
      return String(Math.round(Number(result)))
    default:
      return String(result)
  }
}

/**
 * 常用计算模板
 */
export const scriptTemplates = [
  { label: '总价 (单价 * 数量)', expression: 'price * quantity' },
  { label: '折扣价 (原价 * 折扣)', expression: 'originalPrice * discount' },
  { label: '税额 (金额 * 税率)', expression: 'amount * taxRate' },
  { label: '合计 (金额 + 税额)', expression: 'amount + tax' },
  { label: '净价 (原价 - 折扣)', expression: 'price - discount' },
  { label: '平均值', expression: '(a + b + c) / 3' },
]

/**
 * 验证脚本表达式语法
 * @param expression 脚本表达式
 * @returns 验证结果 { valid: boolean, error?: string }
 */
export function validateScriptExpression(expression: string): {
  valid: boolean
  error?: string
} {
  if (!expression || !expression.trim()) {
    return { valid: true }
  }

  try {
    // 尝试使用空数据进行求值，仅检查语法
    const { evaluate: mathEvaluate } = require('mathjs')
    mathEvaluate(expression, {})
    return { valid: true }
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : '表达式语法错误',
    }
  }
}

/**
 * 获取表达式中引用的字段
 * @param expression 表达式
 * @returns 字段名数组
 */
export function extractExpressionFields(expression: string): string[] {
  if (!expression) return []

  // 使用正则匹配标识符（排除数字开头的）
  const identifierRegex = /\b([a-zA-Z_][a-zA-Z0-9_]*)\b/g
  const matches = expression.match(identifierRegex) || []

  // 排除 mathjs 内置函数和常量
  const mathBuiltins = new Set([
    'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
    'sinh', 'cosh', 'tanh',
    'sqrt', 'cbrt', 'abs', 'sign',
    'log', 'log10', 'log2', 'exp',
    'round', 'ceil', 'floor',
    'pow', 'mod',
    'pi', 'e', 'phi', 'tau',
    'true', 'false', 'null', 'undefined',
    'and', 'or', 'not', 'xor',
    'if', 'else',
  ])

  // 去重并排除内置
  return [...new Set(matches)].filter(name => !mathBuiltins.has(name.toLowerCase()))
}

// 导出 evaluateField 作为别名
export { evaluateField }
