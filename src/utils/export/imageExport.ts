/**
 * 图片导出功能
 * 使用 html2canvas 导出为 PNG/JPEG
 */

import html2canvas from 'html2canvas'
import type { Template } from '@/types'
import { renderTemplate, createRenderContainer, removeRenderContainer } from '@/services/canvasRenderer'

/**
 * 图片导出格式
 */
export type ImageFormat = 'png' | 'jpeg' | 'jpg' | 'webp'

/**
 * 图片导出选项
 */
export interface ImageExportOptions {
  /** 文件名（不含扩展名） */
  filename?: string
  /** 图片格式 */
  format?: ImageFormat
  /** 缩放比例 */
  scale?: number
  /** DPI */
  dpi?: number
  /** 图片质量 0-1（仅 JPEG/WebP） */
  quality?: number
  /** 背景颜色 */
  backgroundColor?: string
  /** 是否导出所有数据（生成多张图片） */
  batch?: boolean
}

/**
 * 默认图片导出选项
 */
const DEFAULT_OPTIONS: Required<ImageExportOptions> = {
  filename: 'print-template',
  format: 'png',
  scale: 2,
  dpi: 96,
  quality: 0.95,
  backgroundColor: '#ffffff',
  batch: false,
}

/**
 * 导出为图片 Blob
 */
export async function exportToImageBlob(
  template: Template,
  data: Record<string, any> = {},
  options: ImageExportOptions = {}
): Promise<Blob> {
  const opts = { ...DEFAULT_OPTIONS, ...options }

  // 渲染模板为 HTML
  const container = createRenderContainer()
  const html = await renderTemplate(template, data, { scale: opts.scale, dpi: opts.dpi })
  container.innerHTML = html

  try {
    // 使用 html2canvas 转换为 canvas
    const canvas = await html2canvas(container.firstElementChild as HTMLElement, {
      scale: 1,
      useCORS: true,
      allowTaint: true,
      backgroundColor: opts.backgroundColor,
      logging: false,
    })

    // 转换为 Blob
    return new Promise((resolve, reject) => {
      const mimeType = `image/${opts.format === 'jpg' ? 'jpeg' : opts.format}`
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob)
          } else {
            reject(new Error('图片导出失败'))
          }
        },
        mimeType,
        opts.quality
      )
    })
  } finally {
    removeRenderContainer(container)
  }
}

/**
 * 导出为 Data URL
 */
export async function exportToImageDataURL(
  template: Template,
  data: Record<string, any> = {},
  options: ImageExportOptions = {}
): Promise<string> {
  const opts = { ...DEFAULT_OPTIONS, ...options }

  // 渲染模板为 HTML
  const container = createRenderContainer()
  const html = await renderTemplate(template, data, { scale: opts.scale, dpi: opts.dpi })
  container.innerHTML = html

  try {
    // 使用 html2canvas 转换为 canvas
    const canvas = await html2canvas(container.firstElementChild as HTMLElement, {
      scale: 1,
      useCORS: true,
      allowTaint: true,
      backgroundColor: opts.backgroundColor,
      logging: false,
    })

    // 转换为 Data URL
    const mimeType = `image/${opts.format === 'jpg' ? 'jpeg' : opts.format}`
    return canvas.toDataURL(mimeType, opts.quality)
  } finally {
    removeRenderContainer(container)
  }
}

/**
 * 导出并下载图片
 */
export async function exportToImage(
  template: Template,
  data: Record<string, any> = {},
  options: ImageExportOptions = {}
): Promise<void> {
  const opts = { ...DEFAULT_OPTIONS, ...options }

  const blob = await exportToImageBlob(template, data, opts)
  const url = URL.createObjectURL(blob)

  // 创建下载链接
  const link = document.createElement('a')
  link.href = url
  link.download = `${opts.filename}.${opts.format === 'jpg' ? 'jpg' : opts.format}`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  // 释放 URL 对象
  URL.revokeObjectURL(url)
}

/**
 * 批量导出多张图片
 */
export async function exportToImageBatch(
  template: Template,
  dataArray: Record<string, any>[],
  options: ImageExportOptions = {}
): Promise<void> {
  if (dataArray.length === 0) {
    throw new Error('没有数据可导出')
  }

  const opts = { ...DEFAULT_OPTIONS, ...options }

  // 逐条导出
  for (let i = 0; i < dataArray.length; i++) {
    const data = dataArray[i]
    const filename = `${opts.filename}-${i + 1}`
    await exportToImage(template, data, { ...opts, filename })
  }
}

/**
 * 导出为图片 Blob 数组（用于批量处理）
 */
export async function exportToImageBlobs(
  template: Template,
  dataArray: Record<string, any>[],
  options: ImageExportOptions = {}
): Promise<Blob[]> {
  if (dataArray.length === 0) {
    return []
  }

  const opts = { ...DEFAULT_OPTIONS, ...options }
  const blobs: Blob[] = []

  // 逐条导出
  for (const data of dataArray) {
    const blob = await exportToImageBlob(template, data, opts)
    blobs.push(blob)
  }

  return blobs
}

/**
 * 导出为 Data URL 数组
 */
export async function exportToImageDataURLs(
  template: Template,
  dataArray: Record<string, any>[],
  options: ImageExportOptions = {}
): Promise<string[]> {
  if (dataArray.length === 0) {
    return []
  }

  const opts = { ...DEFAULT_OPTIONS, ...options }
  const dataUrls: string[] = []

  // 逐条导出
  for (const data of dataArray) {
    const dataUrl = await exportToImageDataURL(template, data, opts)
    dataUrls.push(dataUrl)
  }

  return dataUrls
}

/**
 * 获取图片尺寸信息
 */
export async function getImageDimensions(
  template: Template,
  options: Pick<ImageExportOptions, 'scale' | 'dpi'> = {}
): Promise<{ width: number; height: number }> {
  const opts = { scale: 2, dpi: 96, ...options }

  // 渲染模板为 HTML
  const container = createRenderContainer()
  const html = await renderTemplate(template, {}, { scale: opts.scale, dpi: opts.dpi })
  container.innerHTML = html

  try {
    // 使用 html2canvas 转换为 canvas
    const canvas = await html2canvas(container.firstElementChild as HTMLElement, {
      scale: 1,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
    })

    return {
      width: canvas.width,
      height: canvas.height,
    }
  } finally {
    removeRenderContainer(container)
  }
}
