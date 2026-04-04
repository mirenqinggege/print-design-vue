/**
 * CanvasRenderer 服务
 * 将模板元素渲染为纯 HTML/CSS（脱离 Vue 组件）
 * 用于打印和导出功能
 */

import type {
  Element,
  TextElement,
  ImageElement,
  BarcodeElement,
  QRCodeElement,
  ShapeElement,
  LineElement,
  TableElement,
  Template,
} from '@/types'
import { evaluate } from '@/utils/expressionEngine'
import { evaluateVisibilityRule } from '@/utils/visibilityEvaluator'

/**
 * 纸张预设配置（mm 转 px 的 DPI 系数）
 */
const MM_TO_PX = 3.7795275591 // 1mm ≈ 3.78px at 96 DPI

/**
 * 渲染选项
 */
export interface RenderOptions {
  scale?: number
  dpi?: number
  showDataBinding?: boolean
}

/**
 * 渲染单个元素为 HTML 字符串
 */
async function renderElement(element: Element, data: Record<string, any>, scale: number): Promise<string> {
  const { x, y, width, height, rotation, visible, zIndex } = element

  // 如果元素不可见，返回空字符串
  if (!visible) return ''

  // 条件显示判断
  if (!evaluateVisibilityRule(element.visibilityRule, data)) {
    return ''
  }

  // 计算变换样式
  const transform = rotation !== 0 ? `transform: rotate(${rotation}deg); transform-origin: center center;` : ''

  // 基础容器样式
  const containerStyle = `
    position: absolute;
    left: ${x * MM_TO_PX * scale}px;
    top: ${y * MM_TO_PX * scale}px;
    width: ${width * MM_TO_PX * scale}px;
    height: ${height * MM_TO_PX * scale}px;
    z-index: ${zIndex};
    ${transform}
    overflow: hidden;
    box-sizing: border-box;
  `

  // 根据元素类型渲染内容
  let content = ''
  switch (element.type) {
    case 'text':
      content = renderTextElement(element as TextElement, data, scale)
      break
    case 'image':
      content = renderImageElement(element as ImageElement, scale)
      break
    case 'barcode':
      content = await renderBarcodeElement(element as BarcodeElement, data, scale)
      break
    case 'qrcode':
      content = await renderQRCodeElement(element as QRCodeElement, data, scale)
      break
    case 'shape':
      content = renderShapeElement(element as ShapeElement, scale)
      break
    case 'line':
      content = renderLineElement(element as LineElement, scale)
      break
    case 'table':
      content = renderTableElement(element as TableElement, data, scale)
      break
  }

  return `<div style="${containerStyle}">${content}</div>`
}

/**
 * 渲染文本元素
 */
function renderTextElement(element: TextElement, data: Record<string, any>, scale: number): string {
  const { content, style, dataBinding } = element

  // 处理数据绑定
  let displayContent = content
  if (dataBinding) {
    if (dataBinding.type === 'field') {
      displayContent = data[dataBinding.value] ?? content
    } else if (dataBinding.type === 'expression') {
      displayContent = evaluate(dataBinding.value, data)
    }
  }

  const fontSize = style.fontSize * scale
  const lineHeight = style.lineHeight

  const textStyle = `
    width: 100%;
    height: 100%;
    font-family: ${style.fontFamily};
    font-size: ${fontSize}px;
    font-weight: ${style.fontWeight};
    font-style: ${style.fontStyle};
    color: ${style.color};
    text-align: ${style.textAlign};
    text-decoration: ${style.textDecoration};
    background-color: ${style.backgroundColor || 'transparent'};
    line-height: ${lineHeight};
    display: flex;
    align-items: ${
      style.verticalAlign === 'top' ? 'flex-start' :
      style.verticalAlign === 'bottom' ? 'flex-end' : 'center'
    };
    justify-content: ${
      style.textAlign === 'left' ? 'flex-start' :
      style.textAlign === 'right' ? 'flex-end' : 'center'
    };
    word-break: break-word;
    white-space: pre-wrap;
    overflow: hidden;
  `

  return `<div style="${textStyle}">${escapeHtml(displayContent)}</div>`
}

/**
 * 渲染图片元素
 */
function renderImageElement(element: ImageElement, scale: number): string {
  const { src, fit, opacity } = element

  if (!src) {
    return renderImagePlaceholder(scale)
  }

  const imgStyle = `
    width: 100%;
    height: 100%;
    object-fit: ${fit};
    opacity: ${opacity};
    display: block;
  `

  return `<img src="${escapeHtml(src)}" style="${imgStyle}" alt="" />`
}

/**
 * 渲染图片占位符
 */
function renderImagePlaceholder(scale: number): string {
  const placeholderStyle = `
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #f3f4f6;
    color: #9ca3af;
  `

  return `<div style="${placeholderStyle}">
    <svg width="${32 * scale}" height="${32 * scale}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  </div>`
}

/**
 * 渲染条形码元素
 */
async function renderBarcodeElement(element: BarcodeElement, data: Record<string, any>, scale: number): Promise<string> {
  const { value, format, style, dataBinding } = element

  // 处理数据绑定
  let displayValue = value
  if (dataBinding) {
    if (dataBinding.type === 'field') {
      displayValue = data[dataBinding.value] ?? value
    } else if (dataBinding.type === 'expression') {
      displayValue = evaluate(dataBinding.value, data)
    }
  }

  const width = element.width * MM_TO_PX * scale
  const height = element.height * MM_TO_PX * scale

  // 使用 JsBarcode 生成 SVG
  const svgString = await generateBarcodeSVG(displayValue, format, style, width, height)

  const containerStyle = `
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: ${style.background};
    overflow: hidden;
  `

  return `<div style="${containerStyle}">${svgString}</div>`
}

/**
 * 生成条形码 SVG
 */
async function generateBarcodeSVG(
  value: string,
  format: string,
  style: BarcodeElement['style'],
  width: number,
  height: number
): Promise<string> {
  try {
    // 动态导入 JsBarcode
    const JsBarcode = (await import('jsbarcode')).default

    // 创建临时 SVG 元素
    const tempDiv = document.createElement('div')
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', '100%')
    svg.setAttribute('height', '100%')
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
    tempDiv.appendChild(svg)

    // 使用 JsBarcode 生成
    JsBarcode(svg, value, {
      format: format as any,
      lineColor: style.lineColor,
      background: style.background,
      width: style.barWidth * 2,
      height: style.height,
      displayValue: style.displayValue,
      fontSize: style.fontSize,
      textAlign: style.textAlign,
      margin: style.margin,
    })

    return tempDiv.innerHTML
  } catch (error) {
    // 生成失败时返回错误占位
    return `<svg width="100%" height="100%" viewBox="0 0 ${width} ${height}">
      <text x="50%" y="50%" text-anchor="middle" fill="#999" font-size="${12}">无效条形码</text>
    </svg>`
  }
}

/**
 * 渲染二维码元素
 */
async function renderQRCodeElement(element: QRCodeElement, data: Record<string, any>, scale: number): Promise<string> {
  const { value, style, dataBinding } = element

  // 处理数据绑定
  let displayValue = value
  if (dataBinding) {
    if (dataBinding.type === 'field') {
      displayValue = data[dataBinding.value] ?? value
    } else if (dataBinding.type === 'expression') {
      displayValue = evaluate(dataBinding.value, data)
    }
  }

  const size = Math.min(element.width, element.height) * MM_TO_PX * scale

  // 生成二维码 Data URL
  const qrDataUrl = await generateQRCodeDataUrl(displayValue, style, size)

  const containerStyle = `
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: ${style.colorLight};
    overflow: hidden;
  `

  const imgStyle = `
    max-width: 100%;
    max-height: 100%;
    width: ${size}px;
    height: ${size}px;
  `

  return `<div style="${containerStyle}">
    <img src="${qrDataUrl}" style="${imgStyle}" alt="QR Code" />
  </div>`
}

/**
 * 生成二维码 Data URL
 */
async function generateQRCodeDataUrl(value: string, style: QRCodeElement['style'], size: number): Promise<string> {
  try {
    // 动态导入 QRCode
    const QRCode = await import('qrcode')

    // 创建临时 canvas
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size

    // 使用 QRCode 库生成
    await QRCode.toCanvas(canvas, value, {
      color: {
        dark: style.colorDark,
        light: style.colorLight,
      },
      errorCorrectionLevel: style.errorCorrectionLevel,
      margin: style.margin,
      width: size,
    })

    return canvas.toDataURL('image/png')
  } catch (error) {
    // 生成失败时返回占位图
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = style.colorLight
      ctx.fillRect(0, 0, size, size)
      ctx.fillStyle = '#9ca3af'
      ctx.font = `${size / 8}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('无效二维码', size / 2, size / 2)
    }
    return canvas.toDataURL('image/png')
  }
}

/**
 * 渲染形状元素
 */
function renderShapeElement(element: ShapeElement, _scale: number): string {
  const { shapeType, style } = element

  let borderRadius = '0'
  switch (shapeType) {
    case 'circle':
    case 'ellipse':
      borderRadius = '50%'
      break
    case 'rect':
      borderRadius = `${style.radius}px`
      break
  }

  const shapeStyle = `
    width: 100%;
    height: 100%;
    background-color: ${style.fill};
    border: ${style.strokeWidth}px solid ${style.stroke};
    border-radius: ${borderRadius};
    box-sizing: border-box;
  `

  return `<div style="${shapeStyle}"></div>`
}

/**
 * 渲染线条元素
 */
function renderLineElement(element: LineElement, scale: number): string {
  const { style } = element

  const strokeWidth = style.strokeWidth * scale
  let backgroundImage = 'none'

  if (style.strokeStyle === 'dashed') {
    backgroundImage = `repeating-linear-gradient(90deg, ${style.stroke} 0, ${style.stroke} ${8 * scale}px, transparent ${8 * scale}px, transparent ${12 * scale}px)`
  } else if (style.strokeStyle === 'dotted') {
    backgroundImage = `repeating-linear-gradient(90deg, ${style.stroke} 0, ${style.stroke} ${3 * scale}px, transparent ${3 * scale}px, transparent ${6 * scale}px)`
  }

  const lineStyle = `
    width: 100%;
    height: ${strokeWidth}px;
    background-color: ${style.strokeStyle === 'solid' ? style.stroke : 'transparent'};
    background-image: ${backgroundImage};
    background-repeat: repeat-x;
  `

  return `<div style="${lineStyle}"></div>`
}

/**
 * 渲染表格元素
 */
function renderTableElement(element: TableElement, data: Record<string, any>, scale: number): string {
  const { columns, headerRow, tableDataBinding, style } = element

  // 获取表头单元格
  const headerCells = headerRow
    ? headerRow.cells.map(cell => cell.content)
    : columns.map(col => col.title)

  // 获取表格数据
  let tableData: Record<string, any>[] = []
  if (tableDataBinding) {
    const bindingData = data[tableDataBinding.fieldPath]
    if (Array.isArray(bindingData)) {
      tableData = tableDataBinding.maxRows
        ? bindingData.slice(0, tableDataBinding.maxRows)
        : bindingData
    }
  }

  const borderWidth = style.borderWidth * scale
  const fontSize = (style.cellStyle.fontSize || 12) * scale
  const headerFontSize = (style.headerStyle.fontSize || 12) * scale

  const tableStyle = `
    width: 100%;
    height: 100%;
    border-collapse: collapse;
    border: ${borderWidth}px solid ${style.borderColor};
    font-family: ${style.cellStyle.fontFamily || 'inherit'};
    font-size: ${fontSize}px;
  `

  const cellStyle = `
    border: ${borderWidth}px solid ${style.borderColor};
    padding: ${4 * scale}px ${8 * scale}px;
    text-align: ${style.cellStyle.textAlign || 'left'};
    color: ${style.cellStyle.color || 'inherit'};
  `

  const headerCellStyle = `
    border: ${borderWidth}px solid ${style.borderColor};
    padding: ${4 * scale}px ${8 * scale}px;
    text-align: ${style.headerStyle.textAlign || 'left'};
    font-weight: ${style.headerStyle.fontWeight || 'bold'};
    color: ${style.headerStyle.color || 'inherit'};
    background-color: ${style.headerStyle.backgroundColor || '#f3f4f6'};
    font-size: ${headerFontSize}px;
  `

  // 生成表头
  const headerHtml = style.showHeader
    ? `<thead><tr>${columns.map((col, i) =>
        `<th style="${headerCellStyle}; width: ${col.width}%">${escapeHtml(headerCells[i] || col.title)}</th>`
      ).join('')}</tr></thead>`
    : ''

  // 生成数据行
  const bodyHtml = tableData.length > 0
    ? `<tbody>${tableData.map(row =>
        `<tr>${columns.map(col =>
          `<td style="${cellStyle}">${escapeHtml(String(row[col.key] ?? ''))}</td>`
        ).join('')}</tr>`
      ).join('')}</tbody>`
    : ''

  return `<table style="${tableStyle}">${headerHtml}${bodyHtml}</table>`
}

/**
 * HTML 转义
 */
function escapeHtml(text: string): string {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

/**
 * 渲染模板为 HTML 字符串
 */
export async function renderTemplate(
  template: Template,
  data: Record<string, any> = {},
  options: RenderOptions = {}
): Promise<string> {
  const { scale = 1 } = options

  // 计算画布尺寸
  const width = template.width * MM_TO_PX * scale
  const height = template.height * MM_TO_PX * scale

  // 按 zIndex 排序元素
  const sortedElements = [...template.elements].sort((a, b) => a.zIndex - b.zIndex)

  // 渲染所有元素
  const elementsHtmlPromises = sortedElements.map(element => renderElement(element, data, scale))
  const elementsHtml = (await Promise.all(elementsHtmlPromises)).join('')

  // 组装完整 HTML
  const canvasStyle = `
    position: relative;
    width: ${width}px;
    height: ${height}px;
    background-color: white;
    box-sizing: border-box;
    overflow: hidden;
  `

  return `<div style="${canvasStyle}">${elementsHtml}</div>`
}

/**
 * 渲染多个数据记录的模板（用于批量打印/导出）
 */
export async function renderTemplateBatch(
  template: Template,
  dataArray: Record<string, any>[],
  options: RenderOptions = {}
): Promise<string[]> {
  const results: string[] = []
  for (const data of dataArray) {
    const html = await renderTemplate(template, data, options)
    results.push(html)
  }
  return results
}

/**
 * 获取模板尺寸（像素）
 */
export function getTemplateSize(template: Template, scale: number = 1): { width: number; height: number } {
  return {
    width: template.width * MM_TO_PX * scale,
    height: template.height * MM_TO_PX * scale,
  }
}

/**
 * 创建渲染容器
 */
export function createRenderContainer(): HTMLDivElement {
  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.left = '-9999px'
  container.style.top = '-9999px'
  container.style.zIndex = '-1'
  document.body.appendChild(container)
  return container
}

/**
 * 移除渲染容器
 */
export function removeRenderContainer(container: HTMLDivElement): void {
  if (container.parentNode) {
    container.parentNode.removeChild(container)
  }
}
