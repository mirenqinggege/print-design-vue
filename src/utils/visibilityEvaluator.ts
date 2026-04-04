/**
 * 条件显示求值器
 * 根据显示规则判断元素是否可见
 */

import type { VisibilityRule } from '@/types'
import { evaluateCondition } from './expressionEngine'

/**
 * 求值显示规则
 * @param rule 显示条件规则
 * @param data 数据对象
 * @returns 是否可见（true = 显示，false = 隐藏）
 */
export function evaluateVisibilityRule(
  rule: VisibilityRule | undefined,
  data: Record<string, any> = {}
): boolean {
  // 如果没有规则或规则未启用，默认显示
  if (!rule || !rule.enabled) return true

  // 如果表达式为空，默认显示
  if (!rule.expression || !rule.expression.trim()) return true

  // 求值条件表达式
  return evaluateCondition(rule.expression, data)
}

/**
 * 创建显示规则
 * @param enabled 是否启用
 * @param expression 条件表达式
 * @returns 显示规则
 */
export function createVisibilityRule(
  enabled: boolean = false,
  expression: string = ''
): VisibilityRule {
  return {
    enabled,
    expression,
  }
}

/**
 * 常用条件模板
 */
export const visibilityTemplates = [
  { label: '金额大于0时显示', expression: 'amount > 0' },
  { label: '已付款时显示', expression: "status === 'paid'" },
  { label: '数量大于等于10时显示', expression: 'quantity >= 10' },
  { label: '价格为正数时显示', expression: 'price > 0' },
  { label: '有折扣时显示', expression: 'discount > 0' },
  { label: '非空时显示', expression: "value !== '' && value !== null" },
]

/**
 * 验证条件表达式语法
 * @param expression 条件表达式
 * @returns 验证结果 { valid: boolean, error?: string }
 */
export function validateVisibilityExpression(expression: string): {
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
