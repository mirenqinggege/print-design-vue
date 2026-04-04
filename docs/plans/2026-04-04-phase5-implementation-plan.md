# 阶段五实施计划：并行开发

基于设计文档：`docs/superpowers/specs/2026-04-04-phase5-parallel-development-design.md`

---

## 开发策略

使用两个 Agent 并行开发：
- **Agent A**：负责轨道 A（表达式引擎与条件系统）
- **Agent B**：负责轨道 B（打印 IPC 与编辑器增强）

两条轨道完全独立，无共享文件，可安全并行。

---

## 轨道 A：表达式引擎与条件系统

### 任务列表

#### A1. 安装 mathjs 依赖

**文件**: `package.json`

**操作**:
```bash
pnpm add mathjs
```

**验证**: `pnpm list mathjs` 显示版本号

---

#### A2. 增强表达式引擎

**文件**: `src/utils/expressionEngine.ts`

**操作**:
1. 导入 mathjs 的 evaluate 函数
2. 新增 `evaluateCondition(expression, data)` 函数
   - 支持: `>`, `<`, `>=`, `<=`, `===`, `!==`, `&&`, `||`
   - 返回 boolean
3. 新增 `evaluateScript(expression, data)` 函数
   - 支持: `+`, `-`, `*`, `/`, `%`, `^`
   - 返回计算结果
4. 新增 `evaluateField(expression, data)` 函数
   - 获取字段值，支持嵌套路径 `order.item.price`

**代码示例**:
```typescript
import { evaluate as mathEvaluate } from 'mathjs'

export function evaluateCondition(expression: string, data: Record<string, any>): boolean {
  try {
    const result = mathEvaluate(expression, data)
    return Boolean(result)
  } catch {
    return false
  }
}

export function evaluateScript(expression: string, data: Record<string, any>): any {
  try {
    return mathEvaluate(expression, data)
  } catch {
    return null
  }
}
```

**验证**: 单元测试通过

---

#### A3. 实现条件显示求值器

**文件**: `src/utils/visibilityEvaluator.ts`（新建）

**操作**:
1. 创建 `evaluateVisibilityRule(rule, data)` 函数
2. 如果 `rule.enabled === false`，返回 `true`
3. 否则调用 `evaluateCondition(rule.expression, data)`

**代码**:
```typescript
import type { VisibilityRule } from '@/types'
import { evaluateCondition } from './expressionEngine'

export function evaluateVisibilityRule(
  rule: VisibilityRule | undefined,
  data: Record<string, any>
): boolean {
  if (!rule || !rule.enabled) return true
  return evaluateCondition(rule.expression, data)
}
```

**验证**: 
- `evaluateVisibilityRule(undefined, {})` 返回 `true`
- `evaluateVisibilityRule({ enabled: false, expression: '' }, {})` 返回 `true`
- `evaluateVisibilityRule({ enabled: true, expression: 'amount > 100' }, { amount: 200 })` 返回 `true`

---

#### A4. 实现脚本计算求值器

**文件**: `src/utils/scriptEvaluator.ts`（新建）

**操作**:
1. 创建 `evaluateScriptExpression(expression, data)` 函数
2. 支持数学运算和字段引用
3. 添加错误处理

**代码**:
```typescript
import { evaluateScript } from './expressionEngine'

export function evaluateScriptExpression(
  expression: string,
  data: Record<string, any>
): any {
  return evaluateScript(expression, data)
}
```

**验证**:
- `evaluateScriptExpression('price * quantity', { price: 10, quantity: 5 })` 返回 `50`
- `evaluateScriptExpression('amount * 0.1', { amount: 100 })` 返回 `10`

---

#### A5. 集成到渲染流程

**文件**: `src/services/canvasRenderer.ts`

**操作**:
1. 导入 `evaluateVisibilityRule`
2. 在 `renderElement` 函数开头添加条件显示判断
3. 如果元素有 `visibilityRule`，调用求值器决定是否渲染

**代码修改**:
```typescript
import { evaluateVisibilityRule } from '@/utils/visibilityEvaluator'

async function renderElement(element: Element, data: Record<string, any>, scale: number): Promise<string> {
  // 条件显示判断
  if (!evaluateVisibilityRule(element.visibilityRule, data)) {
    return ''
  }
  
  // 原有逻辑...
}
```

**验证**: 有条件显示规则的元素在条件不满足时不渲染

---

#### A6. 条件显示 UI

**文件**: `src/components/designer/PropertyPanel.vue`

**操作**:
1. 在属性面板中添加"条件显示"折叠区域
2. 添加启用开关
3. 添加表达式输入框
4. 添加常用条件模板下拉选择（可选）

**UI 结构**:
```
┌─ 条件显示 ─────────────────────┐
│ [x] 启用条件显示               │
│ 表达式: [________________]     │
│ 提示: 如 amount > 100          │
│ 常用: [▼ 选择模板...]          │
└────────────────────────────────┘
```

**模板选项**:
- `amount > 0` - 金额大于0时显示
- `status === 'paid'` - 已付款时显示
- `quantity >= 10` - 数量大于等于10时显示

**验证**: 可在属性面板中编辑条件显示规则

---

## 轨道 B：打印 IPC 与编辑器增强

### 任务列表

#### B1. 创建主进程打印模块

**文件**: `electron/print.ts`（新建）

**操作**:
1. 导入 Electron API
2. 实现打印机列表获取
3. 实现静默打印
4. 实现打印到 PDF
5. 实现打印预览
6. 实现打印队列管理
7. 导出 `setupPrintIPC` 函数

**代码**:
```typescript
import { ipcMain, BrowserWindow, PrintToPDFOptions } from 'electron'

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

// 打印队列
interface PrintQueueItem {
  id: string
  status: 'pending' | 'printing' | 'completed' | 'failed'
  options: PrintOptions
  error?: string
}

let printQueue: PrintQueueItem[] = []
let currentPrintWindow: BrowserWindow | null = null
let printSettings: PrintSettings = {}

export function setupPrintIPC() {
  // 获取打印机列表
  ipcMain.handle('print:get-printers', async (event) => {
    const webContents = event.sender
    const printers = webContents.getPrintersAsync 
      ? await webContents.getPrintersAsync()
      : []
    return printers.map(p => ({
      name: p.name,
      description: p.description || '',
      status: p.status,
      isDefault: p.isDefault
    }))
  })

  // 静默打印
  ipcMain.handle('print:print', async (event, options: PrintOptions) => {
    const webContents = event.sender
    try {
      await webContents.print({
        ...options,
        silent: options.silent ?? false,
      })
      return { success: true }
    } catch (error) {
      return { success: false, error: String(error) }
    }
  })

  // 打印到 PDF
  ipcMain.handle('print:print-to-pdf', async (event, options: PrintToPDFOptions) => {
    const webContents = event.sender
    try {
      const data = await webContents.printToPDF(options)
      return { success: true, data }
    } catch (error) {
      return { success: false, error: String(error) }
    }
  })

  // 打印预览
  ipcMain.handle('print:preview', async (event, options: PrintOptions) => {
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
      
      return { success: true }
    } catch (error) {
      return { success: false, error: String(error) }
    }
  })

  // 获取打印设置
  ipcMain.handle('print:get-settings', () => {
    return printSettings
  })

  // 保存打印设置
  ipcMain.handle('print:set-settings', (event, settings: Partial<PrintSettings>) => {
    printSettings = { ...printSettings, ...settings }
    return { success: true }
  })

  // 获取打印队列
  ipcMain.handle('print:get-queue', () => {
    return printQueue
  })

  // 清空打印队列
  ipcMain.handle('print:clear-queue', () => {
    printQueue = []
    return { success: true }
  })
}

export function cleanupPrintIPC() {
  if (currentPrintWindow) {
    currentPrintWindow.close()
    currentPrintWindow = null
  }
}
```

**验证**: TypeScript 编译通过

---

#### B2. 更新预加载脚本

**文件**: `electron/preload.ts`

**操作**:
1. 添加打印 API 暴露

**代码修改**:
```typescript
import { ipcRenderer, contextBridge } from 'electron'

// 现有代码...

// 添加打印 API
contextBridge.exposeInMainWorld('electronPrint', {
  getPrinters: () => ipcRenderer.invoke('print:get-printers'),
  print: (options: any) => ipcRenderer.invoke('print:print', options),
  printToPDF: (options: any) => ipcRenderer.invoke('print:print-to-pdf', options),
  preview: (options: any) => ipcRenderer.invoke('print:preview', options),
  getSettings: () => ipcRenderer.invoke('print:get-settings'),
  setSettings: (settings: any) => ipcRenderer.invoke('print:set-settings', settings),
  getQueue: () => ipcRenderer.invoke('print:get-queue'),
  clearQueue: () => ipcRenderer.invoke('print:clear-queue'),
})
```

**验证**: 渲染进程可访问 `window.electronPrint`

---

#### B3. 更新主进程入口

**文件**: `electron/main.ts`

**操作**:
1. 导入 `setupPrintIPC` 和 `cleanupPrintIPC`
2. 在 `app.whenReady()` 中调用 `setupPrintIPC()`
3. 在 `app.on('window-all-closed')` 中调用 `cleanupPrintIPC()`

**代码修改**:
```typescript
import { setupPrintIPC, cleanupPrintIPC } from './print'

// 现有代码...

app.on('window-all-closed', () => {
  cleanupPrintIPC()  // 添加这行
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.whenReady().then(() => {
  setupPrintIPC()  // 添加这行
  createWindow()
})
```

**验证**: 应用启动后打印 IPC 可用

---

#### B4. 创建标尺组件

**文件**: `src/components/common/Ruler.vue`（新建）

**操作**:
1. 创建水平标尺（顶部）
2. 创建垂直标尺（左侧）
3. 显示 mm 刻度
4. 支持缩放同步
5. 显示鼠标位置指示线

**Props**:
```typescript
interface Props {
  orientation: 'horizontal' | 'vertical'
  length: number       // 标尺长度 (px)
  startOffset: number  // 起始偏移 (px)
  scale: number        // 缩放比例
  unit: number         // 单位换算 (mm to px)
}
```

**代码结构**:
```vue
<template>
  <div class="ruler" :class="orientation">
    <canvas ref="canvasRef" :width="canvasWidth" :height="canvasHeight" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'

const props = defineProps<{
  orientation: 'horizontal' | 'vertical'
  length: number
  startOffset: number
  scale: number
  unit: number
}>()

// 绘制刻度逻辑
function drawRuler() {
  const canvas = canvasRef.value
  if (!canvas) return
  
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  
  // 清空画布
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  
  // 绘制刻度...
}
</script>
```

**验证**: 标尺显示正确的 mm 刻度，跟随缩放同步

---

#### B5. 创建快捷键系统

**文件**: `src/composables/useShortcuts.ts`（新建）

**操作**:
1. 定义快捷键映射
2. 使用 `@vueuse/core` 的 `onKeyStroke` 或原生事件
3. 调用 element store 的操作方法

**代码**:
```typescript
import { onMounted, onUnmounted } from 'vue'
import { useElementStore } from '@/stores/element'
import { useHistoryStore } from '@/stores/history'

export function useShortcuts() {
  const elementStore = useElementStore()
  const historyStore = useHistoryStore()

  const shortcuts: Record<string, () => void> = {
    // 复制 Ctrl+C
    'ctrl+c': () => elementStore.copySelected(),
    // 粘贴 Ctrl+V
    'ctrl+v': () => elementStore.paste(),
    // 剪切 Ctrl+X
    'ctrl+x': () => elementStore.cutSelected(),
    // 删除 Delete
    'delete': () => elementStore.deleteSelected(),
    // 复制元素 Ctrl+D
    'ctrl+d': () => elementStore.duplicateSelected(),
    // 全选 Ctrl+A
    'ctrl+a': () => elementStore.selectAll(),
    // 撤销 Ctrl+Z
    'ctrl+z': () => historyStore.undo(),
    // 重做 Ctrl+Shift+Z
    'ctrl+shift+z': () => historyStore.redo(),
    // 左移
    'arrowleft': () => elementStore.moveSelected(-1, 0),
    // 右移
    'arrowright': () => elementStore.moveSelected(1, 0),
    // 上移
    'arrowup': () => elementStore.moveSelected(0, -1),
    // 下移
    'arrowdown': () => elementStore.moveSelected(0, 1),
    // 微调左移 Ctrl+ArrowLeft
    'ctrl+arrowleft': () => elementStore.moveSelected(-0.1, 0),
    // 微调右移 Ctrl+ArrowRight
    'ctrl+arrowright': () => elementStore.moveSelected(0.1, 0),
    // 微调上移 Ctrl+ArrowUp
    'ctrl+arrowup': () => elementStore.moveSelected(0, -0.1),
    // 微调下移 Ctrl+ArrowDown
    'ctrl+arrowdown': () => elementStore.moveSelected(0, 0.1),
  }

  function handleKeyDown(e: KeyboardEvent) {
    const key = [
      e.ctrlKey && 'ctrl',
      e.shiftKey && 'shift',
      e.altKey && 'alt',
      e.key.toLowerCase(),
    ].filter(Boolean).join('+')

    const handler = shortcuts[key]
    if (handler) {
      e.preventDefault()
      handler()
    }
  }

  function enable() {
    window.addEventListener('keydown', handleKeyDown)
  }

  function disable() {
    window.removeEventListener('keydown', handleKeyDown)
  }

  onMounted(enable)
  onUnmounted(disable)

  return { enable, disable }
}
```

**验证**: 
- Ctrl+C/V/X 正常工作
- Delete 删除选中元素
- Ctrl+Z/Y 撤销重做
- 方向键移动元素

---

#### B6. 集成标尺和快捷键到设计器

**文件**: `src/pages/designer.vue`

**操作**:
1. 导入 Ruler 组件和 useShortcuts
2. 添加标尺到布局
3. 在组件挂载时启用快捷键

**代码修改**:
```vue
<template>
  <div class="designer-layout">
    <!-- 顶部标尺 -->
    <Ruler 
      v-if="editorStore.rulerVisible"
      orientation="horizontal"
      :length="canvasWidth"
      :start-offset="scrollX"
      :scale="zoom"
      :unit="mmToPx"
    />
    
    <!-- 左侧标尺 -->
    <Ruler 
      v-if="editorStore.rulerVisible"
      orientation="vertical"
      :length="canvasHeight"
      :start-offset="scrollY"
      :scale="zoom"
      :unit="mmToPx"
    />
    
    <!-- 原有内容 -->
  </div>
</template>

<script setup lang="ts">
import Ruler from '@/components/common/Ruler.vue'
import { useShortcuts } from '@/composables/useShortcuts'
import { useEditorStore } from '@/stores/editor'

const editorStore = useEditorStore()
useShortcuts()
</script>
```

**验证**: 标尺正确显示，快捷键正常工作

---

## 文件变更汇总

### 轨道 A（5 个文件）

| 文件 | 操作 |
|------|------|
| `package.json` | 修改（添加 mathjs） |
| `src/utils/expressionEngine.ts` | 修改（增强） |
| `src/utils/visibilityEvaluator.ts` | 新建 |
| `src/utils/scriptEvaluator.ts` | 新建 |
| `src/components/designer/PropertyPanel.vue` | 修改（添加 UI） |
| `src/services/canvasRenderer.ts` | 修改（集成条件显示） |

### 轨道 B（5 个文件）

| 文件 | 操作 |
|------|------|
| `electron/print.ts` | 新建 |
| `electron/preload.ts` | 修改 |
| `electron/main.ts` | 修改 |
| `src/components/common/Ruler.vue` | 新建 |
| `src/composables/useShortcuts.ts` | 新建 |
| `src/pages/designer.vue` | 修改（集成标尺和快捷键） |

---

## 验收标准

### 轨道 A

- [ ] `pnpm build` 成功
- [ ] `evaluateCondition('amount > 100', { amount: 200 })` 返回 `true`
- [ ] `evaluateScript('price * quantity', { price: 10, quantity: 5 })` 返回 `50`
- [ ] 属性面板可编辑条件显示规则
- [ ] 预览时条件显示生效

### 轨道 B

- [ ] `pnpm build` 成功
- [ ] `window.electronPrint.getPrinters()` 返回打印机列表
- [ ] 静默打印正常工作
- [ ] 标尺正确显示 mm 刻度
- [ ] Ctrl+C/V/Delete 快捷键正常工作

---

## 执行命令

### 启动 Agent A

```bash
claude -p "执行轨道 A 实施计划，参考 docs/plans/2026-04-04-phase5-implementation-plan.md 中的轨道 A 任务 A1-A6"
```

### 启动 Agent B

```bash
claude -p "执行轨道 B 实施计划，参考 docs/plans/2026-04-04-phase5-implementation-plan.md 中的轨道 B 任务 B1-B6"
```
