/**
 * 打印服务
 * 封装打印逻辑，支持单条数据打印和批量打印
 */

import type { Template, PrintConfig } from '@/types'

// 重新定义 Electron 打印相关类型（避免直接导入 Electron 模块）
export interface PrintOptions {
  deviceName?: string
  silent?: boolean
  copies?: number
  pageSize?: 'A4' | 'A5' | 'Letter' | 'A3' | 'A6' | 'Legal' | 'Tabloid' | { width: number; height: number }
  landscape?: boolean
  margins?: {
    marginType?: 'default' | 'none' | 'printableArea' | 'custom'
    top?: number
    right?: number
    bottom?: number
    left?: number
  }
  printBackground?: boolean
  color?: boolean
  duplexMode?: 'simplex' | 'shortEdge' | 'longEdge'
}

export interface PrintToPDFOptions {
  margins?: {
    top?: number
    right?: number
    bottom?: number
    left?: number
  }
  pageSize?: 'A4' | 'A5' | 'Letter' | 'A3' | 'A6' | 'Legal' | 'Tabloid' | 'Ledger' | { width: number; height: number }
  landscape?: boolean
  printBackground?: boolean
  scaleFactor?: number
}

export interface PrinterInfo {
  name: string
  description: string
  status: number
  isDefault: boolean
}

export interface PrintResult {
  success: boolean
  error?: string
}

export interface PDFResult {
  success: boolean
  data?: Uint8Array
  error?: string
}

/**
 * 打印任务
 */
export interface PrintTask {
  id: string
  template: Template
  data: Record<string, any>
  config: PrintConfig
}

/**
 * 批量打印进度
 */
export interface BatchPrintProgress {
  current: number
  total: number
  status: 'pending' | 'printing' | 'completed' | 'failed' | 'cancelled'
  currentTask?: PrintTask
  error?: string
}

/**
 * 批量打印选项
 */
export interface BatchPrintOptions {
  tasks: PrintTask[]
  onProgress?: (progress: BatchPrintProgress) => void
  onComplete?: (results: PrintResult[]) => void
  onError?: (error: Error) => void
}

/**
 * 打印服务类
 */
class PrintService {
  private isPrinting = false
  private shouldCancel = false
  private currentProgress: BatchPrintProgress | null = null

  /**
   * 获取系统打印机列表
   * @returns 打印机列表
   */
  async getPrinters(): Promise<PrinterInfo[]> {
    if (!window.electronPrint) {
      throw new Error('打印 API 不可用')
    }
    return window.electronPrint.getPrinters()
  }

  /**
   * 单条数据打印
   * @param task 打印任务
   * @param printerName 打印机名称
   * @param silent 是否静默打印
   * @returns 打印结果
   */
  async print(
    task: PrintTask,
    printerName: string = '',
    silent: boolean = false
  ): Promise<PrintResult> {
    if (!window.electronPrint) {
      return { success: false, error: '打印 API 不可用' }
    }

    // 准备打印内容
    const printWindow = await this.createPrintWindow(task)

    try {
      const options: PrintOptions = {
        deviceName: printerName,
        silent,
        copies: task.config.copies,
        pageSize: this.getPageSize(task.template),
        landscape: task.config.orientation === 'landscape',
        printBackground: true,
        margins: {
          marginType: 'custom',
          top: task.config.margins.top,
          right: task.config.margins.right,
          bottom: task.config.margins.bottom,
          left: task.config.margins.left
        }
      }

      const result = await window.electronPrint.print(options)
      return result
    } finally {
      printWindow.close()
    }
  }

  /**
   * 打印为 PDF
   * @param task 打印任务
   * @returns PDF 数据
   */
  async printToPDF(task: PrintTask): Promise<PDFResult> {
    if (!window.electronPrint) {
      return { success: false, error: '打印 API 不可用' }
    }

    const printWindow = await this.createPrintWindow(task)

    try {
      const result = await window.electronPrint.printToPDF({
        pageSize: this.getPageSize(task.template),
        landscape: task.config.orientation === 'landscape',
        printBackground: true,
        margins: {
          top: task.config.margins.top,
          right: task.config.margins.right,
          bottom: task.config.margins.bottom,
          left: task.config.margins.left
        }
      })
      return result
    } finally {
      printWindow.close()
    }
  }

  /**
   * 批量打印
   * @param options 批量打印选项
   * @returns 打印结果列表
   */
  async batchPrint(options: BatchPrintOptions): Promise<PrintResult[]> {
    if (this.isPrinting) {
      throw new Error('已有打印任务正在进行中')
    }

    this.isPrinting = true
    this.shouldCancel = false
    const results: PrintResult[] = []
    const { tasks, onProgress } = options

    try {
      for (let i = 0; i < tasks.length; i++) {
        // 检查是否取消
        if (this.shouldCancel) {
          this.currentProgress = {
            current: i,
            total: tasks.length,
            status: 'cancelled'
          }
          onProgress?.(this.currentProgress)
          break
        }

        const task = tasks[i]

        // 更新进度
        this.currentProgress = {
          current: i + 1,
          total: tasks.length,
          status: 'printing',
          currentTask: task
        }
        onProgress?.(this.currentProgress)

        // 执行打印
        const result = await this.print(task)
        results.push(result)

        // 更新进度状态
        if (!result.success) {
          this.currentProgress = {
            ...this.currentProgress,
            status: 'failed',
            error: result.error
          }
          onProgress?.(this.currentProgress)
        }
      }

      // 完成
      if (!this.shouldCancel) {
        this.currentProgress = {
          current: tasks.length,
          total: tasks.length,
          status: 'completed'
        }
        onProgress?.(this.currentProgress)
      }

      options.onComplete?.(results)
      return results
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error))
      options.onError?.(err)
      throw err
    } finally {
      this.isPrinting = false
      this.shouldCancel = false
    }
  }

  /**
   * 取消当前打印任务
   */
  cancelPrint(): void {
    if (this.isPrinting) {
      this.shouldCancel = true
    }
  }

  /**
   * 检查是否正在打印
   */
  getIsPrinting(): boolean {
    return this.isPrinting
  }

  /**
   * 获取当前打印进度
   */
  getCurrentProgress(): BatchPrintProgress | null {
    return this.currentProgress
  }

  /**
   * 创建打印窗口
   * @param task 打印任务
   * @returns 打印窗口
   */
  private createPrintWindow(task: PrintTask): Window {
    const printWindow = window.open('', '_blank', 'width=800,height=600')
    if (!printWindow) {
      throw new Error('无法创建打印窗口')
    }

    // 生成打印内容
    const printContent = this.generatePrintContent(task)
    printWindow.document.write(printContent)
    printWindow.document.close()

    return printWindow
  }

  /**
   * 生成打印内容
   * @param task 打印任务
   * @returns HTML 内容
   */
  private generatePrintContent(task: PrintTask): string {
    const { template, data } = task
    const { width, height } = template

    // 构建元素 HTML
    const elementsHtml = template.elements
      .map(element => this.renderElement(element, data))
      .join('')

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>打印 - ${template.name}</title>
          <style>
            @page {
              size: ${width}mm ${height}mm;
              margin: 0;
            }
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              width: ${width}mm;
              height: ${height}mm;
              position: relative;
              overflow: hidden;
              background: white;
            }
            .print-element {
              position: absolute;
            }
          </style>
        </head>
        <body>
          ${elementsHtml}
        </body>
      </html>
    `
  }

  /**
   * 渲染单个元素
   * @param element 元素
   * @param data 数据
   * @returns HTML 字符串
   */
  private renderElement(element: any, data: Record<string, any>): string {
    const { x, y, width, height, rotation, visible, dataBinding } = element

    // 检查显示条件
    if (!visible) return ''

    // 获取元素内容（考虑数据绑定）
    let content = ''
    if (dataBinding) {
      content = this.resolveDataBinding(dataBinding, data)
    }

    const style = `
      left: ${x}mm;
      top: ${y}mm;
      width: ${width}mm;
      height: ${height}mm;
      transform: rotate(${rotation}deg);
    `

    switch (element.type) {
      case 'text':
        return this.renderTextElement(element, content, style)
      case 'image':
        return this.renderImageElement(element, style)
      case 'barcode':
        return this.renderBarcodeElement(element, content, style)
      case 'qrcode':
        return this.renderQRCodeElement(element, content, style)
      case 'shape':
        return this.renderShapeElement(element, style)
      case 'line':
        return this.renderLineElement(element, style)
      case 'table':
        return this.renderTableElement(element, data, style)
      default:
        return ''
    }
  }

  /**
   * 渲染文本元素
   */
  private renderTextElement(element: any, content: string, style: string): string {
    const text = content || element.content || ''
    const { fontFamily, fontSize, fontWeight, fontStyle, textAlign, color } = element.style

    const textStyle = `
      font-family: ${fontFamily};
      font-size: ${fontSize}pt;
      font-weight: ${fontWeight};
      font-style: ${fontStyle};
      text-align: ${textAlign};
      color: ${color};
      display: flex;
      align-items: center;
      justify-content: ${textAlign === 'left' ? 'flex-start' : textAlign === 'right' ? 'flex-end' : 'center'};
    `

    return `<div class="print-element" style="${style} ${textStyle}">${text}</div>`
  }

  /**
   * 渲染图片元素
   */
  private renderImageElement(element: any, style: string): string {
    const { src, fit } = element
    const objectFit = fit === 'fill' ? 'fill' : fit === 'contain' ? 'contain' : fit === 'cover' ? 'cover' : 'none'

    return `<div class="print-element" style="${style}">
      <img src="${src}" style="width: 100%; height: 100%; object-fit: ${objectFit};" />
    </div>`
  }

  /**
   * 渲染条形码元素
   */
  private renderBarcodeElement(element: any, content: string, style: string): string {
    // 条形码需要使用 canvas 渲染，这里简化处理
    const value = content || element.value || ''
    return `<div class="print-element" style="${style} display: flex; align-items: center; justify-content: center;">
      <span style="font-family: monospace; font-size: 12pt;">[条码: ${value}]</span>
    </div>`
  }

  /**
   * 渲染二维码元素
   */
  private renderQRCodeElement(element: any, content: string, style: string): string {
    // 二维码需要使用 canvas 渲染，这里简化处理
    const value = content || element.value || ''
    return `<div class="print-element" style="${style} display: flex; align-items: center; justify-content: center;">
      <span style="font-family: monospace; font-size: 10pt;">[QR: ${value}]</span>
    </div>`
  }

  /**
   * 渲染形状元素
   */
  private renderShapeElement(element: any, style: string): string {
    const { shapeType, style: shapeStyle } = element
    const { fill, stroke, strokeWidth, radius } = shapeStyle

    let shapeCss = ''
    if (shapeType === 'rect') {
      shapeCss = `background: ${fill}; border: ${strokeWidth}px solid ${stroke}; border-radius: ${radius}px;`
    } else if (shapeType === 'circle') {
      shapeCss = `background: ${fill}; border: ${strokeWidth}px solid ${stroke}; border-radius: 50%;`
    } else if (shapeType === 'ellipse') {
      shapeCss = `background: ${fill}; border: ${strokeWidth}px solid ${stroke}; border-radius: 50%;`
    }

    return `<div class="print-element" style="${style} ${shapeCss}"></div>`
  }

  /**
   * 渲染线条元素
   */
  private renderLineElement(element: any, style: string): string {
    const { style: lineStyle } = element
    const { stroke, strokeWidth, strokeStyle } = lineStyle

    const borderStyle = strokeStyle === 'dashed' ? 'dashed' : strokeStyle === 'dotted' ? 'dotted' : 'solid'

    return `<div class="print-element" style="${style} border-top: ${strokeWidth}px ${borderStyle} ${stroke};"></div>`
  }

  /**
   * 渲染表格元素
   */
  private renderTableElement(element: any, data: Record<string, any>, style: string): string {
    const { columns, headerRow, tableDataBinding, style: tableStyle } = element

    // 获取表格数据
    let tableData: any[] = []
    if (tableDataBinding) {
      const arrayData = this.getValueByPath(data, tableDataBinding.fieldPath)
      if (Array.isArray(arrayData)) {
        tableData = arrayData.slice(0, tableDataBinding.maxRows || arrayData.length)
      }
    }

    // 构建表头
    const headerCells = headerRow
      ? headerRow.cells.map((cell: any) => cell.content).join('</th><th>')
      : columns.map((col: any) => col.title).join('</th><th>')

    const headerHtml = tableStyle.showHeader
      ? `<thead style="background: ${tableStyle.headerStyle.backgroundColor || '#f0f0f0'};">
          <tr><th>${headerCells}</th></tr>
        </thead>`
      : ''

    // 构建数据行
    const rowsHtml = tableData
      .map((row: any) => {
        const cells = columns
          .map((col: any) => {
            const cellValue = row[col.key] || ''
            return `<td style="padding: 4px; border: ${tableStyle.borderWidth}px solid ${tableStyle.borderColor};">${cellValue}</td>`
          })
          .join('')
        return `<tr>${cells}</tr>`
      })
      .join('')

    return `<div class="print-element" style="${style}">
      <table style="width: 100%; border-collapse: collapse; font-size: 9pt;">
        ${headerHtml}
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>`
  }

  /**
   * 解析数据绑定
   * @param dataBinding 数据绑定
   * @param data 数据
   * @returns 解析后的值
   */
  private resolveDataBinding(dataBinding: any, data: Record<string, any>): string {
    switch (dataBinding.type) {
      case 'field':
        return String(this.getValueByPath(data, dataBinding.value) || '')
      case 'expression':
        return this.evaluateExpression(dataBinding.value, data)
      case 'script':
        // 脚本计算需要更复杂的处理，这里简化
        return '[Script]'
      default:
        return ''
    }
  }

  /**
   * 根据路径获取对象值
   * @param obj 对象
   * @param path 路径
   * @returns 值
   */
  private getValueByPath(obj: any, path: string): any {
    return path.split('.').reduce((acc, part) => acc?.[part], obj)
  }

  /**
   * 计算表达式
   * @param expression 表达式
   * @param data 数据
   * @returns 计算结果
   */
  private evaluateExpression(expression: string, data: Record<string, any>): string {
    // 简单的表达式替换，如 "{firstName} {lastName}"
    return expression.replace(/\{(\w+)\}/g, (match, key) => {
      return String(data[key] || match)
    })
  }

  /**
   * 获取页面尺寸
   * @param template 模板
   * @returns 页面尺寸
   */
  private getPageSize(template: Template): { width: number; height: number } {
    return {
      width: template.width,
      height: template.height
    }
  }
}

// 导出单例
export const printService = new PrintService()

// 导出类型
type ElectronPrintAPI = {
  getPrinters(): Promise<PrinterInfo[]>
  print(options: PrintOptions): Promise<PrintResult>
  printToPDF(options: PrintToPDFOptions): Promise<PDFResult>
}

declare global {
  interface Window {
    electronPrint?: ElectronPrintAPI
  }
}
