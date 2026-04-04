/**
 * 主进程打印模块
 * 提供打印机列表获取、静默打印、打印到 PDF、打印预览等功能
 */

import { ipcMain, BrowserWindow, PrintToPDFOptions } from 'electron'

// ==================== 类型定义 ====================

export interface PrinterInfo {
  name: string
  description: string
  status: number
  isDefault: boolean
}

export interface PrintOptions {
  deviceName?: string
  silent?: boolean
  copies?: number
  pageSize?: string | { width: number; height: number }
  landscape?: boolean
  printBackground?: boolean
  margins?: {
    marginType?: 'default' | 'none' | 'printableArea' | 'custom'
    top?: number
    right?: number
    bottom?: number
    left?: number
  }
}

export interface PrintSettings {
  defaultPrinter?: string
  pageSize?: string
  orientation?: 'portrait' | 'landscape'
  copies?: number
}

interface PrintQueueItem {
  id: string
  status: 'pending' | 'printing' | 'completed' | 'failed'
  options: PrintOptions
  error?: string
}

// ==================== 模块状态 ====================

let printQueue: PrintQueueItem[] = []
let currentPrintWindow: BrowserWindow | null = null
let printSettings: PrintSettings = {}

// ==================== IPC 处理函数 ====================

/**
 * 获取打印机列表
 */
async function handleGetPrinters(event: Electron.IpcMainInvokeEvent): Promise<PrinterInfo[]> {
  const webContents = event.sender
  try {
    const printers = await webContents.getPrintersAsync()
    return printers.map((p) => ({
      name: p.name,
      description: p.description || '',
      status: p.status,
      isDefault: p.isDefault,
    }))
  } catch {
    return []
  }
}

/**
 * 执行打印
 */
async function handlePrint(
  event: Electron.IpcMainInvokeEvent,
  options: PrintOptions
): Promise<{ success: boolean; error?: string }> {
  const webContents = event.sender
  try {
    await webContents.print({
      deviceName: options.deviceName,
      silent: options.silent ?? false,
      copies: options.copies,
      pageSize: options.pageSize,
      landscape: options.landscape,
      printBackground: options.printBackground,
      margins: options.margins,
    })
    return { success: true }
  } catch (error) {
    return { success: false, error: String(error) }
  }
}

/**
 * 打印到 PDF
 */
async function handlePrintToPDF(
  event: Electron.IpcMainInvokeEvent,
  options: PrintToPDFOptions
): Promise<{ success: boolean; data?: Buffer; error?: string }> {
  const webContents = event.sender
  try {
    const data = await webContents.printToPDF(options)
    return { success: true, data }
  } catch (error) {
    return { success: false, error: String(error) }
  }
}

/**
 * 打印预览
 */
async function handlePreview(
  event: Electron.IpcMainInvokeEvent,
  _options: PrintOptions
): Promise<{ success: boolean; error?: string }> {
  const webContents = event.sender
  try {
    // 创建预览窗口
    const previewWindow = new BrowserWindow({
      width: 800,
      height: 600,
      title: '打印预览',
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
      },
    })

    // 复制当前页面内容到预览窗口
    const html = await webContents.executeJavaScript('document.documentElement.outerHTML')
    previewWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)

    currentPrintWindow = previewWindow

    return { success: true }
  } catch (error) {
    return { success: false, error: String(error) }
  }
}

/**
 * 获取打印设置
 */
function handleGetSettings(): PrintSettings {
  return printSettings
}

/**
 * 保存打印设置
 */
function handleSetSettings(
  _event: Electron.IpcMainInvokeEvent,
  settings: Partial<PrintSettings>
): { success: boolean } {
  printSettings = { ...printSettings, ...settings }
  return { success: true }
}

/**
 * 获取打印队列
 */
function handleGetQueue(): PrintQueueItem[] {
  return printQueue
}

/**
 * 清空打印队列
 */
function handleClearQueue(): { success: boolean } {
  printQueue = []
  return { success: true }
}

// ==================== 导出函数 ====================

/**
 * 设置打印 IPC 处理程序
 */
export function setupPrintIPC(): void {
  ipcMain.handle('print:get-printers', handleGetPrinters)
  ipcMain.handle('print:print', handlePrint)
  ipcMain.handle('print:print-to-pdf', handlePrintToPDF)
  ipcMain.handle('print:preview', handlePreview)
  ipcMain.handle('print:get-settings', handleGetSettings)
  ipcMain.handle('print:set-settings', handleSetSettings)
  ipcMain.handle('print:get-queue', handleGetQueue)
  ipcMain.handle('print:clear-queue', handleClearQueue)
}

/**
 * 清理打印 IPC 资源
 */
export function cleanupPrintIPC(): void {
  if (currentPrintWindow) {
    currentPrintWindow.close()
    currentPrintWindow = null
  }
  printQueue = []
}
