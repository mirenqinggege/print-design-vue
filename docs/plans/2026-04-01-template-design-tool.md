# 打印模板设计工具 - 设计文档

## 概述

基于 Vue 3 + Electron 的打印模板设计工具，支持标签、票据、证书等打印模板的可视化设计与批量打印。

## 需求总结

| 维度 | 选择 |
|------|------|
| 场景 | 打印模板设计（标签、票据、证书等） |
| 元素类型 | 完整功能（基础元素 + 变量绑定 + 表格 + 条件显示/脚本） |
| 交互方式 | 拖拽式设计器（左元素面板、中画布、右属性面板） |
| 打印输出 | 预览 + 直接打印 + PDF/图片导出 |
| 数据源 | JSON/Excel 文件导入 |
| 存储 | IndexedDB |
| 批量打印 | 必需 |
| 纸张设置 | 预设规格 + 自定义尺寸 |
| 撤销重做 | 基础撤销/重做 |
| 平台 | 仅 Electron 桌面应用 |

## 架构方案

**DOM 编辑 + Canvas 打印**

- 编辑时用 DOM 实现丰富交互（拖拽、实时预览、属性编辑）
- 打印/导出时渲染到 Canvas 确保精度
- 兼顾开发效率和打印质量

## 核心数据结构

### 模板定义

```typescript
interface Template {
  id: string
  name: string
  width: number          // 画布宽度(mm)
  height: number         // 画布高度(mm)
  paperType: string      // 预设纸张类型或 'custom'
  elements: Element[]    // 元素列表
  createdAt: number
  updatedAt: number
}
```

### 元素基类

```typescript
interface Element {
  id: string
  type: 'text' | 'image' | 'barcode' | 'qrcode' | 'shape' | 'table' | 'line'
  x: number, y: number   // 位置(mm)
  width: number, height: number
  rotation: number       // 旋转角度
  locked: boolean        // 是否锁定
  visible: boolean       // 显示条件表达式
  style: ElementStyle    // 样式属性
  dataBinding: DataBinding | null  // 数据绑定
}
```

### 数据源结构

```typescript
interface DataSource {
  id: string
  name: string
  type: 'json' | 'excel'
  fields: Field[]        // 字段列表
  sampleData: Record<string, any>[]  // 测试数据
}

interface DataBinding {
  type: 'field' | 'expression' | 'script'
  value: string
  // field: 直接绑定字段，如 "orderNo"
  // expression: 简单表达式，如 "{firstName} {lastName}"
  // script: 脚本计算，如 "price * quantity"
}

interface VisibilityRule {
  enabled: boolean
  expression: string  // 如: "amount > 100" 或 "status === 'paid'"
}
```

## 组件架构

```
src/
├── views/
│   └── Designer.vue              # 编辑器主页面
├── components/
│   ├── designer/
│   │   ├── ElementPanel.vue      # 左侧元素面板（拖拽源）
│   │   ├── Canvas.vue            # 中间画布区域
│   │   ├── PropertyPanel.vue     # 右侧属性面板
│   │   ├── Toolbar.vue           # 顶部工具栏
│   │   └── DataSourcePanel.vue   # 数据源管理面板
│   ├── elements/
│   │   ├── TextElement.vue       # 文本元素组件
│   │   ├── ImageElement.vue      # 图片元素组件
│   │   ├── BarcodeElement.vue    # 条形码元素组件
│   │   ├── QRCodeElement.vue     # 二维码元素组件
│   │   ├── TableElement.vue      # 表格元素组件
│   │   ├── ShapeElement.vue      # 形状元素组件
│   │   └── LineElement.vue       # 线条元素组件
│   └── common/
│       ├── DragHandle.vue        # 拖拽手柄/选中框
│       └── Ruler.vue             # 标尺组件
├── stores/
│   ├── template.ts               # 模板状态管理
│   ├── element.ts                # 元素状态管理
│   ├── history.ts                # 撤销/重做状态
│   └── dataSource.ts             # 数据源状态
└── utils/
    ├── canvasRenderer.ts         # Canvas 渲染（打印/导出）
    └── mmToPixel.ts              # 单位转换
```

## 编辑器布局

```
┌─────────────────────────────────────────────────────┐
│  Toolbar (保存、预览、打印、导出、撤销/重做)           │
├──────────┬──────────────────────────┬───────────────┤
│          │                          │               │
│  元素面板  │        画布区域           │   属性面板    │
│  - 文本    │  (带标尺、网格背景)        │  - 位置/尺寸  │
│  - 图片    │                          │  - 样式设置   │
│  - 条码    │                          │  - 数据绑定   │
│  - 表格    │                          │  - 条件显示   │
│  - 形状    │                          │               │
│          │                          │               │
├──────────┴──────────────────────────┴───────────────┤
│  DataSourcePanel (数据源管理，可折叠)                  │
└─────────────────────────────────────────────────────┘
```

## 核心交互流程

### 元素拖拽添加

```
用户从左侧面板拖拽元素图标
    ↓
拖入画布区域，显示占位预览
    ↓
释放鼠标，在落点创建元素实例
    ↓
自动选中新建元素，右侧显示属性面板
    ↓
用户可立即编辑属性或拖拽调整位置
```

### 元素编辑

```
点击选中元素 → 显示选中框和拖拽手柄
    ↓
├─ 拖拽移动：改变 x, y 坐标
├─ 拖拽手柄：改变 width, height
├─ 双击：进入内联编辑模式（文本/表格）
└─ 右侧面板：精确修改所有属性
    ↓
每次修改记录到历史栈（支持撤销）
```

### 数据绑定

```
右侧属性面板 → 数据绑定选项
    ↓
选择已导入的数据源字段
    ↓
元素显示为 {字段名} 占位符形式
    ↓
预览/打印时自动替换为真实数据
```

### 批量打印

```
点击"批量打印" → 选择模板和数据源文件
    ↓
解析数据文件，显示数据预览（前10条）
    ↓
用户确认打印范围（全部/选中记录）
    ↓
遍历数据渲染模板 → 调用打印接口
```

## 打印与导出

### 渲染策略

```typescript
// 打印渲染流程
async function renderForPrint(template, data): Promise<Blob> {
  // 1. 创建离屏 Canvas
  const canvas = createCanvas(template.width, template.height)
  const ctx = canvas.getContext('2d')

  // 2. 按层级顺序渲染每个元素
  for (const element of template.elements) {
    await renderElement(ctx, element, data)
  }

  // 3. 返回图片 Blob
  return canvasToBlob(canvas)
}
```

### 功能实现

| 功能 | 实现方式 |
|------|----------|
| 系统打印 | Electron `webContents.print()` API |
| PDF 导出 | Electron `webContents.printToPDF()` |
| 图片导出 | Canvas `toBlob()` + 文件保存对话框 |

### 批量打印优化

```
大数据量批量打印策略：
├─ 分批渲染（每批 50 条）
├─ 进度条显示
├─ 支持取消操作
└─ 生成合并 PDF 或逐页打印
```

## IndexedDB 存储

### 数据库结构

```typescript
const DB_NAME = 'PrintTemplateDB'
const DB_VERSION = 1

const STORES = {
  templates: 'templates',     // 模板存储
  dataSources: 'dataSources', // 数据源存储
  settings: 'settings'        // 应用设置
}
```

### Store 定义

```typescript
// templates store
interface TemplateRecord {
  id: string              // 主键
  name: string
  width: number
  height: number
  paperType: string
  elements: Element[]
  createdAt: number
  updatedAt: number
}
// 索引: name, createdAt, updatedAt

// dataSources store
interface DataSourceRecord {
  id: string              // 主键
  name: string
  type: 'json' | 'excel'
  fields: Field[]
  rawData: string         // JSON 字符串存储
  createdAt: number
}
// 索引: name, type
```

### 封装类

```typescript
class TemplateDB {
  private db: IDBDatabase

  async init(): Promise<void>

  // 模板操作
  async saveTemplate(template: Template): Promise<void>
  async getTemplate(id: string): Promise<Template | null>
  async listTemplates(): Promise<Template[]>
  async deleteTemplate(id: string): Promise<void>

  // 数据源操作
  async saveDataSource(dataSource: DataSource): Promise<void>
  async listDataSources(): Promise<DataSource[]>
  async deleteDataSource(id: string): Promise<void>
}
```

## 撤销/重做

### 历史状态管理

```typescript
interface HistoryState {
  elements: Element[]      // 元素快照
  timestamp: number
}

interface HistoryStore {
  past: HistoryState[]     // 历史栈
  present: HistoryState    // 当前状态
  future: HistoryState[]   // 重做栈
  maxHistory: number       // 最大历史记录数（默认 50）
}
```

### 核心方法

```typescript
// 记录快照
function pushState(elements: Element[]): void {
  history.past.push(history.present)
  history.present = { elements: cloneDeep(elements), timestamp: Date.now() }
  history.future = []

  if (history.past.length > history.maxHistory) {
    history.past.shift()
  }
}

// 撤销
function undo(): Element[] | null {
  if (history.past.length === 0) return null
  history.future.push(history.present)
  history.present = history.past.pop()!
  return history.present.elements
}

// 重做
function redo(): Element[] | null {
  if (history.future.length === 0) return null
  history.past.push(history.present)
  history.present = history.future.pop()!
  return history.present.elements
}
```

### 快捷键

- `Ctrl+Z` / `Cmd+Z`: 撤销
- `Ctrl+Y` / `Cmd+Shift+Z`: 重做

## 依赖库清单

| 用途 | 库名 | 说明 |
|------|------|------|
| 状态管理 | Pinia | 已有 |
| 样式 | Tailwind CSS | 已有 |
| 拖拽 | `@vueuse/core` | useDraggable 等 |
| 条形码 | `JsBarcode` | 多种条码格式支持 |
| 二维码 | `qrcode` | QR 码生成 |
| Excel 解析 | `xlsx` | SheetJS 社区版 |
| Canvas 打印 | `html2canvas` 或原生 | DOM 转 Canvas |
| 文件保存 | Electron dialog | 原生文件对话框 |
| ID 生成 | `nanoid` | 短 ID 生成 |

## 开发阶段

### 阶段一：基础框架

- 项目结构调整
- 编辑器三栏布局
- IndexedDB 封装
- 基础元素组件（文本、形状、线条）

### 阶段二：核心功能

- 拖拽添加/移动/缩放元素
- 属性面板编辑
- 撤销/重做
- 模板保存/加载

### 阶段三：高级元素

- 图片元素
- 条形码/二维码
- 表格元素
- 数据绑定功能

### 阶段四：打印导出

- Canvas 渲染打印
- PDF/图片导出
- 批量打印
- 数据源导入（JSON/Excel）

### 阶段五：完善优化

- 条件显示/脚本计算
- 性能优化
- 细节打磨
