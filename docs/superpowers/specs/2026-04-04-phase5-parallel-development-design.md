# 阶段五并行开发设计

## 概述

将阶段五未完成任务拆分为两条独立轨道，使用两个 Agent 并行开发。

---

## 轨道 A：表达式引擎与条件系统

### 目标

实现条件显示功能和脚本计算，使用 `mathjs` 库提供安全的表达式求值。

### 任务清单

| 任务 | 文件 | 说明 |
|------|------|------|
| A1. 安装依赖 | `package.json` | 添加 `mathjs` |
| A2. 表达式引擎增强 | `src/utils/expressionEngine.ts` | 扩展现有引擎，支持条件表达式、算术运算 |
| A3. 条件显示实现 | `src/utils/visibilityEvaluator.ts` | VisibilityRule 求值逻辑 |
| A4. 脚本计算实现 | `src/utils/scriptEvaluator.ts` | 安全脚本执行环境 |
| A5. 条件显示 UI | `src/components/designer/PropertyPanel.vue` | 条件规则编辑界面 |

### 技术方案

#### A2. 表达式引擎增强

扩展现有 `expressionEngine.ts`，使用 mathjs 实现：

```typescript
import { evaluate as mathEvaluate } from 'mathjs'

// 支持的条件运算符: >, <, >=, <=, ===, !==, &&, ||
// 支持的算术运算: +, -, *, /, %, ^

export function evaluateCondition(expression: string, data: Record<string, any>): boolean
export function evaluateScript(expression: string, data: Record<string, any>): any
```

#### A3. 条件显示实现

```typescript
// src/utils/visibilityEvaluator.ts
export function evaluateVisibilityRule(
  rule: VisibilityRule,
  data: Record<string, any>
): boolean {
  if (!rule.enabled) return true
  return evaluateCondition(rule.expression, data)
}
```

#### A4. 脚本计算实现

```typescript
// src/utils/scriptEvaluator.ts
export function evaluateScript(
  expression: string,
  data: Record<string, any>
): any {
  // 使用 mathjs 创建受限作用域
  return mathEvaluate(expression, { ...data })
}
```

#### A5. 条件显示 UI

在 PropertyPanel 中添加 VisibilityRule 编辑：
- 启用开关
- 表达式输入框
- 常用条件模板（下拉选择）

### 集成点

- `canvasRenderer.ts`: 渲染时调用 `evaluateVisibilityRule` 判断元素是否显示
- `PreviewModal.vue`: 预览时应用条件显示
- `printService.ts`: 打印时应用条件显示

---

## 轨道 B：打印 IPC 与编辑器增强

### 目标

实现完整的 Electron 打印 IPC 通信，以及标尺和快捷键功能。

### 任务清单

| 任务 | 文件 | 说明 |
|------|------|------|
| B1. 主进程打印模块 | `electron/print.ts` | 打印 IPC 处理，支持预览、队列管理 |
| B2. 更新预加载脚本 | `electron/preload.ts` | 暴露打印 API 到渲染进程 |
| B3. 更新主进程 | `electron/main.ts` | 注册打印 IPC 处理器 |
| B4. 标尺组件 | `src/components/common/Ruler.vue` | 左侧/顶部标尺 |
| B5. 快捷键系统 | `src/composables/useShortcuts.ts` | 复制/粘贴/删除/对齐 |

### 技术方案

#### B1. 主进程打印模块

```typescript
// electron/print.ts
import { ipcMain, BrowserWindow, PrintToPDFOptions } from 'electron'

export interface PrinterInfo {
  name: string
  description: string
  status: number
  isDefault: boolean
}

export function setupPrintIPC() {
  // 获取打印机列表
  ipcMain.handle('print:get-printers', () => {...})

  // 静默打印
  ipcMain.handle('print:print', (event, options) => {...})

  // 打印到 PDF
  ipcMain.handle('print:print-to-pdf', (event, options) => {...})

  // 打印预览
  ipcMain.handle('print:preview', (event, options) => {...})

  // 打印机设置
  ipcMain.handle('print:get-settings', () => {...})
  ipcMain.handle('print:set-settings', (event, settings) => {...})
}
```

#### B2. 预加载脚本更新

```typescript
// electron/preload.ts
contextBridge.exposeInMainWorld('electronPrint', {
  getPrinters: () => ipcRenderer.invoke('print:get-printers'),
  print: (options) => ipcRenderer.invoke('print:print', options),
  printToPDF: (options) => ipcRenderer.invoke('print:print-to-pdf', options),
  preview: (options) => ipcRenderer.invoke('print:preview', options),
  getSettings: () => ipcRenderer.invoke('print:get-settings'),
  setSettings: (settings) => ipcRenderer.invoke('print:set-settings', settings),
})
```

#### B3. 主进程更新

```typescript
// electron/main.ts
import { setupPrintIPC } from './print'

app.whenReady().then(() => {
  setupPrintIPC()
  createWindow()
})
```

#### B4. 标尺组件

```typescript
// src/components/common/Ruler.vue
// - 水平标尺（顶部）
// - 垂直标尺（左侧）
// - 刻度单位：mm
// - 当前鼠标位置指示
// - 与 Canvas 缩放同步
```

功能：
- 显示 mm 刻度
- 跟随 Canvas 缩放
- 显示鼠标位置指示线
- 可切换显示/隐藏

#### B5. 快捷键系统

```typescript
// src/composables/useShortcuts.ts
export function useShortcuts() {
  // Ctrl+C: 复制元素
  // Ctrl+V: 粘贴元素
  // Ctrl+X: 剪切元素
  // Delete: 删除元素
  // Ctrl+D: 复制元素
  // Ctrl+A: 全选
  // Ctrl+Z: 撤销
  // Ctrl+Shift+Z: 重做
  // 方向键: 移动元素
  // Ctrl+方向键: 微调移动
}
```

### 集成点

- `Designer.vue`: 集成标尺组件和快捷键
- `printService.ts`: 调用 `window.electronPrint` API

---

## 依赖关系图

```
轨道 A                          轨道 B
   │                              │
   ├─ A1 安装 mathjs               ├─ B1 electron/print.ts
   │      │                        │      │
   │      ▼                        │      ▼
   ├─ A2 表达式引擎增强             ├─ B2 preload.ts 更新
   │      │                        │      │
   │      ▼                        │      ▼
   ├─ A3 条件显示实现               ├─ B3 main.ts 更新
   │      │                        │
   │      ▼                        ├─ B4 Ruler.vue
   ├─ A4 脚本计算实现               │      (独立)
   │      │                        │
   │      ▼                        ├─ B5 useShortcuts.ts
   └─ A5 PropertyPanel UI          │      (独立)
          │                        │
          ▼                        ▼
   集成到渲染流程              集成到 Designer.vue
```

---

## 文件归属汇总

### 轨道 A 文件

```
package.json (添加 mathjs 依赖)
src/utils/expressionEngine.ts (扩展)
src/utils/visibilityEvaluator.ts (新建)
src/utils/scriptEvaluator.ts (新建)
src/components/designer/PropertyPanel.vue (扩展 UI)
```

### 轨道 B 文件

```
electron/print.ts (新建)
electron/preload.ts (扩展)
electron/main.ts (扩展)
src/components/common/Ruler.vue (新建)
src/composables/useShortcuts.ts (新建)
```

---

## 验收标准

### 轨道 A

- [ ] 条件表达式 `amount > 100` 正确求值
- [ ] 算术表达式 `price * quantity` 正确计算
- [ ] 复杂条件 `status === 'paid' && amount > 1000` 正确求值
- [ ] PropertyPanel 中可编辑 VisibilityRule
- [ ] 预览和打印时条件显示生效

### 轨道 B

- [ ] 可获取系统打印机列表
- [ ] 静默打印正常工作
- [ ] 打印到 PDF 正常工作
- [ ] 打印预览功能可用
- [ ] 标尺正确显示 mm 刻度
- [ ] 标尺跟随缩放同步
- [ ] 快捷键复制/粘贴/删除正常工作
- [ ] 快捷键撤销/重做正常工作
