/**
 * Electron API 类型声明
 */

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

export interface PrintResult {
  success: boolean
  error?: string
}

export interface PrintToPDFResult {
  success: boolean
  data?: Buffer
  error?: string
}

export interface ElectronPrintAPI {
  getPrinters: () => Promise<PrinterInfo[]>
  print: (options: PrintOptions) => Promise<PrintResult>
  printToPDF: (options: unknown) => Promise<PrintToPDFResult>
  preview: (options: PrintOptions) => Promise<PrintResult>
  getSettings: () => Promise<PrintSettings>
  setSettings: (settings: Partial<PrintSettings>) => Promise<{ success: boolean }>
  getQueue: () => Promise<unknown[]>
  clearQueue: () => Promise<{ success: boolean }>
}

declare global {
  interface Window {
    electronPrint: ElectronPrintAPI
  }
}

export {}
