/**
 * PDF 导出功能
 * 使用 html2canvas + jsPDF 实现
 */

import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import type { Template } from '@/types'
import {
  renderTemplate,
  createRenderContainer,
  removeRenderContainer,
  getTemplateSize,
} from '@/services/canvasRenderer'

/**
 * PDF 导出选项
 */
export interface PDFExportOptions {
  /** 文件名 */
  filename?: string
  /** 缩放比例 */
  scale?: number
  /** DPI */
  dpi?: number
  /** 是否多页（每条数据一页） */
  multiPage?: boolean
  /** 页面方向 */
  orientation?: 'portrait' | 'landscape'
  /** 页边距（mm） */
  margin?: { top: number; right: number; bottom: number; left: number }
  /** 图片质量 0-1 */
  imageQuality?: number
}

/**
 * 默认 PDF 导出选项
 */
const DEFAULT_OPTIONS: Required<PDFExportOptions> = {
  filename: 'print-template.pdf',
  scale: 2,
  dpi: 96,
  multiPage: true,
  orientation: 'portrait',
  margin: { top: 0, right: 0, bottom: 0, left: 0 },
  imageQuality: 1,
}

/**
 * px 转 mm 的系数
 */
const PX_TO_MM = 0.2645833333

/**
 * 导出单页 PDF
 */
export async function exportToPDF(
  template: Template,
  data: Record<string, any> = {},
  options: PDFExportOptions = {}
): Promise<void> {
  const opts = { ...DEFAULT_OPTIONS, ...options }

  // 渲染模板为 HTML
  const container = createRenderContainer()
  const html = await renderTemplate(template, data, { scale: opts.scale, dpi: opts.dpi })
  container.innerHTML = html

  try {
    // 使用 html2canvas 转换为图片
    const canvas = await html2canvas(container.firstElementChild as HTMLElement, {
      scale: 1,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
    })

    // 计算 PDF 尺寸
    const imgWidth = canvas.width * PX_TO_MM
    const imgHeight = canvas.height * PX_TO_MM

    // 创建 PDF
    const pdf = new jsPDF({
      orientation: imgWidth > imgHeight ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [imgWidth + opts.margin.left + opts.margin.right, imgHeight + opts.margin.top + opts.margin.bottom],
    })

    // 添加图片到 PDF
    const imgData = canvas.toDataURL('image/png', opts.imageQuality)
    pdf.addImage(imgData, 'PNG', opts.margin.left, opts.margin.top, imgWidth, imgHeight)

    // 保存 PDF
    pdf.save(opts.filename)
  } finally {
    removeRenderContainer(container)
  }
}

/**
 * 导出多页 PDF（每条数据一页）
 */
export async function exportToPDFBatch(
  template: Template,
  dataArray: Record<string, any>[],
  options: PDFExportOptions = {}
): Promise<void> {
  if (dataArray.length === 0) {
    throw new Error('没有数据可导出')
  }

  const opts = { ...DEFAULT_OPTIONS, ...options }

  // 获取模板尺寸
  const { width: templateWidth, height: templateHeight } = getTemplateSize(template, opts.scale)
  const imgWidth = templateWidth * PX_TO_MM
  const imgHeight = templateHeight * PX_TO_MM

  // 创建 PDF
  const pdf = new jsPDF({
    orientation: opts.orientation,
    unit: 'mm',
    format: [imgWidth + opts.margin.left + opts.margin.right, imgHeight + opts.margin.top + opts.margin.bottom],
  })

  // 创建渲染容器
  const container = createRenderContainer()

  try {
    // 逐页渲染
    for (let i = 0; i < dataArray.length; i++) {
      const data = dataArray[i]

      // 渲染模板
      const html = await renderTemplate(template, data, { scale: opts.scale, dpi: opts.dpi })
      container.innerHTML = html

      // 转换为 canvas
      const canvas = await html2canvas(container.firstElementChild as HTMLElement, {
        scale: 1,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
      })

      // 添加新页面（除了第一页）
      if (i > 0) {
        pdf.addPage([imgWidth + opts.margin.left + opts.margin.right, imgHeight + opts.margin.top + opts.margin.bottom])
      }

      // 添加图片
      const imgData = canvas.toDataURL('image/png', opts.imageQuality)
      pdf.addImage(imgData, 'PNG', opts.margin.left, opts.margin.top, imgWidth, imgHeight)
    }

    // 保存 PDF
    pdf.save(opts.filename)
  } finally {
    removeRenderContainer(container)
  }
}

/**
 * 导出 PDF Blob（用于预览或其他用途）
 */
export async function exportToPDFBlob(
  template: Template,
  dataArray: Record<string, any>[],
  options: PDFExportOptions = {}
): Promise<Blob> {
  if (dataArray.length === 0) {
    throw new Error('没有数据可导出')
  }

  const opts = { ...DEFAULT_OPTIONS, ...options }

  // 获取模板尺寸
  const { width: templateWidth, height: templateHeight } = getTemplateSize(template, opts.scale)
  const imgWidth = templateWidth * PX_TO_MM
  const imgHeight = templateHeight * PX_TO_MM

  // 创建 PDF
  const pdf = new jsPDF({
    orientation: opts.orientation,
    unit: 'mm',
    format: [imgWidth + opts.margin.left + opts.margin.right, imgHeight + opts.margin.top + opts.margin.bottom],
  })

  // 创建渲染容器
  const container = createRenderContainer()

  try {
    // 逐页渲染
    for (let i = 0; i < dataArray.length; i++) {
      const data = dataArray[i]

      // 渲染模板
      const html = await renderTemplate(template, data, { scale: opts.scale, dpi: opts.dpi })
      container.innerHTML = html

      // 转换为 canvas
      const canvas = await html2canvas(container.firstElementChild as HTMLElement, {
        scale: 1,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
      })

      // 添加新页面（除了第一页）
      if (i > 0) {
        pdf.addPage([imgWidth + opts.margin.left + opts.margin.right, imgHeight + opts.margin.top + opts.margin.bottom])
      }

      // 添加图片
      const imgData = canvas.toDataURL('image/png', opts.imageQuality)
      pdf.addImage(imgData, 'PNG', opts.margin.left, opts.margin.top, imgWidth, imgHeight)
    }

    // 返回 Blob
    return pdf.output('blob')
  } finally {
    removeRenderContainer(container)
  }
}

/**
 * 获取 PDF 数据 URL（用于预览）
 */
export async function exportToPDFDataURL(
  template: Template,
  dataArray: Record<string, any>[],
  options: PDFExportOptions = {}
): Promise<string> {
  const blob = await exportToPDFBlob(template, dataArray, options)
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}
