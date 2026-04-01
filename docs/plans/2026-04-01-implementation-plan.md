# 打印模板设计工具 - 实施计划

## 并行开发策略

将任务分为 **轨道 A** 和 **轨道 B**，两条轨道可并行开发，互不冲突。

---

## 阶段一：基础框架

### 轨道 A：编辑器布局与组件

| 任务 | 文件 | 说明 |
|------|------|------|
| A1. 创建类型定义 | `src/types/index.ts` | Template, Element, DataSource 等接口定义 |
| A2. 编辑器主布局 | `src/views/Designer.vue` | 三栏布局容器 |
| A3. 元素面板组件 | `src/components/designer/ElementPanel.vue` | 左侧拖拽元素列表 |
| A4. 画布组件 | `src/components/designer/Canvas.vue` | 中间画布区域（含网格背景） |
| A5. 属性面板组件 | `src/components/designer/PropertyPanel.vue` | 右侧属性编辑区（先搭建框架） |
| A6. 工具栏组件 | `src/components/designer/Toolbar.vue` | 顶部工具栏 |

### 轨道 B：数据层与状态管理

| 任务 | 文件 | 说明 |
|------|------|------|
| B1. IndexedDB 封装 | `src/utils/db.ts` | TemplateDB 类，增删改查方法 |
| B2. 模板 Store | `src/stores/template.ts` | 当前模板状态管理 |
| B3. 元素 Store | `src/stores/element.ts` | 元素列表、选中状态管理 |
| B4. 路由配置更新 | `src/router/index.ts` | 添加 /designer 路由 |

### 阶段一依赖关系

```
轨道 A                          轨道 B
   │                              │
   ├─ A1 类型定义 ─────────────────┼─→ B1-B4 可依赖 A1
   │                              │
   ├─ A2-A6 布局组件               ├─ B1 IndexedDB
   │      (独立开发)               │      (独立开发)
   │                              │
   └─ 完成后等待 B 完成 ────────────┘
                 ↓
            集成测试
```

---

## 阶段二：核心功能

### 轨道 A：画布交互

| 任务 | 文件 | 说明 |
|------|------|------|
| A7. 拖拽手柄组件 | `src/components/common/DragHandle.vue` | 选中框、缩放手柄 |
| A8. 元素拖拽添加 | `src/components/designer/Canvas.vue` | 从面板拖入画布创建元素 |
| A9. 元素移动/缩放 | `src/components/designer/Canvas.vue` | 拖拽移动、手柄缩放 |
| A10. 文本元素组件 | `src/components/elements/TextElement.vue` | 基础文本元素 |
| A11. 形状元素组件 | `src/components/elements/ShapeElement.vue` | 矩形、圆形 |
| A12. 线条元素组件 | `src/components/elements/LineElement.vue` | 直线 |

### 轨道 B：属性编辑与历史记录

| 任务 | 文件 | 说明 |
|------|------|------|
| B5. 历史记录 Store | `src/stores/history.ts` | 撤销/重做状态管理 |
| B6. 历史记录 Hooks | `src/composables/useHistory.ts` | pushState/undo/redo |
| B7. 属性面板-位置尺寸 | `src/components/designer/PropertyPanel.vue` | x, y, width, height 编辑 |
| B8. 属性面板-样式 | `src/components/designer/PropertyPanel.vue` | 字体、颜色、边框等 |
| B9. 模板保存/加载 | `src/views/Designer.vue` | 调用 IndexedDB 保存/读取 |
| B10. 模板列表页 | `src/views/TemplateList.vue` | 已保存模板列表 |

### 阶段二依赖关系

```
轨道 A                          轨道 B
   │                              │
   ├─ A7-A9 画布交互               ├─ B5-B6 历史记录
   │      (依赖 A4)                │      (独立开发)
   │                              │
   ├─ A10-A12 元素组件             ├─ B7-B8 属性面板
   │      (依赖 A1)                │      (依赖 A4, A7)
   │                              │
   └─ 完成后集成 ←──────────────────┤
                                  ├─ B9-B10 模板管理
                                  │      (依赖 B1)
                                  │
                                  └─ 完成后集成
```

---

## 阶段三：高级元素与数据绑定

### 轨道 A：特殊元素

| 任务 | 文件 | 说明 |
|------|------|------|
| A13. 图片元素组件 | `src/components/elements/ImageElement.vue` | 图片上传与显示 |
| A14. 条形码元素组件 | `src/components/elements/BarcodeElement.vue` | JsBarcode 集成 |
| A15. 二维码元素组件 | `src/components/elements/QRCodeElement.vue` | qrcode 库集成 |
| A16. 表格元素组件 | `src/components/elements/TableElement.vue` | 简单表格 |

### 轨道 B：数据绑定系统

| 任务 | 文件 | 说明 |
|------|------|------|
| B11. 数据源 Store | `src/stores/dataSource.ts` | 数据源状态管理 |
| B12. 数据源面板 | `src/components/designer/DataSourcePanel.vue` | 数据源导入与管理 |
| B13. JSON 解析 | `src/utils/parsers/jsonParser.ts` | JSON 文件解析 |
| B14. Excel 解析 | `src/utils/parsers/excelParser.ts` | xlsx 库集成 |
| B15. 数据绑定 UI | `src/components/designer/PropertyPanel.vue` | 元素数据绑定选择器 |
| B16. 表达式引擎 | `src/utils/expressionEngine.ts` | 简单表达式求值 |

### 阶段三依赖关系

```
轨道 A                          轨道 B
   │                              │
   ├─ A13-A16 元素组件             ├─ B11-B12 数据源管理
   │      (独立开发)               │      (依赖 B1)
   │                              │
   └─ 完成后等待 ←─────────────────┤
                                  ├─ B13-B14 解析器
                                  │      (独立开发)
                                  │
                                  ├─ B15 数据绑定 UI
                                  │      (依赖 A10-A16)
                                  │
                                  └─ B16 表达式引擎
                                         (独立开发)
```

---

## 阶段四：打印导出

### 轨道 A：打印渲染

| 任务 | 文件 | 说明 |
|------|------|------|
| A17. Canvas 渲染器 | `src/utils/canvasRenderer.ts` | 元素到 Canvas 绘制 |
| A18. 预览组件 | `src/components/designer/PreviewModal.vue` | 打印预览弹窗 |
| A19. PDF 导出 | `src/utils/exporters/pdfExporter.ts` | Electron printToPDF |
| A20. 图片导出 | `src/utils/exporters/imageExporter.ts` | Canvas to PNG/JPG |

### 轨道 B：批量打印与数据流

| 任务 | 文件 | 说明 |
|------|------|------|
| B17. 打印服务 | `src/utils/printService.ts` | Electron 打印 API 封装 |
| B18. 批量打印组件 | `src/components/designer/BatchPrintModal.vue` | 批量打印界面 |
| B19. 批量打印逻辑 | `src/utils/batchPrint.ts` | 分批渲染、进度控制 |
| B20. 主进程 IPC | `electron/print.ts` | 打印相关 IPC 通信 |

### 阶段四依赖关系

```
轨道 A                          轨道 B
   │                              │
   ├─ A17 Canvas 渲染             ├─ B17 打印服务
   │      (依赖 A10-A16)          │      (独立开发)
   │                              │
   ├─ A18 预览组件                ├─ B18 批量打印 UI
   │      (依赖 A17)              │      (依赖 B12)
   │                              │
   ├─ A19-A20 导出器              ├─ B19 批量打印逻辑
   │      (依赖 A17)              │      (依赖 A17, B17)
   │                              │
   └─ 完成后集成 ←─────────────────┤
                                  └─ B20 主进程 IPC
                                         (依赖 B17)
```

---

## 阶段五：完善优化

### 单轨开发（功能完善后统一处理）

| 任务 | 说明 |
|------|------|
| 条件显示功能 | VisibilityRule 实现 |
| 脚本计算 | 安全的脚本执行 |
| 标尺组件 | Canvas 左侧/顶部标尺 |
| 快捷键系统 | 复制/粘贴/删除/对齐 |
| 性能优化 | 大量元素/批量打印优化 |
| 错误处理 | 全局错误捕获与提示 |
| 用户体验 | 加载状态、操作反馈 |

---

## 开发顺序建议

### 并行启动顺序

```
启动 Agent 1 (轨道 A)：
  阶段一: A1 → A2 → A3 → A4 → A5 → A6
  阶段二: A7 → A8 → A9 → A10 → A11 → A12
  阶段三: A13 → A14 → A15 → A16
  阶段四: A17 → A18 → A19 → A20

启动 Agent 2 (轨道 B)：
  阶段一: B1 → B2 → B3 → B4 (A1 完成后开始)
  阶段二: B5 → B6 → B7 → B8 → B9 → B10
  阶段三: B11 → B12 → B13 → B14 → B15 → B16
  阶段四: B17 → B18 → B19 → B20
```

### 关键同步点

| 同步点 | 条件 | 说明 |
|--------|------|------|
| 阶段一完成 | A1-A6 完成，B1-B4 完成 | 两条轨道集成测试 |
| 阶段二完成 | A7-A12 完成，B5-B10 完成 | 集成后可保存模板 |
| 阶段三完成 | A13-A16 完成，B11-B16 完成 | 集成后可数据绑定 |
| 阶段四完成 | A17-A20 完成，B17-B20 完成 | 集成后可打印导出 |

---

## 文件归属汇总

### 轨道 A 文件清单

```
src/types/index.ts
src/views/Designer.vue (布局部分)
src/components/designer/ElementPanel.vue
src/components/designer/Canvas.vue
src/components/designer/PropertyPanel.vue (结构)
src/components/designer/Toolbar.vue
src/components/designer/PreviewModal.vue
src/components/designer/BatchPrintModal.vue
src/components/common/DragHandle.vue
src/components/common/Ruler.vue
src/components/elements/*.vue (所有元素组件)
src/utils/canvasRenderer.ts
src/utils/exporters/*.ts
src/composables/useHistory.ts
```

### 轨道 B 文件清单

```
src/utils/db.ts
src/utils/parsers/*.ts
src/utils/expressionEngine.ts
src/utils/printService.ts
src/utils/batchPrint.ts
src/stores/template.ts
src/stores/element.ts
src/stores/history.ts
src/stores/dataSource.ts
src/components/designer/PropertyPanel.vue (属性编辑逻辑)
src/components/designer/DataSourcePanel.vue
src/views/TemplateList.vue
src/router/index.ts
electron/print.ts
```

### 共享文件（需协调）

| 文件 | 处理方式 |
|------|----------|
| `src/views/Designer.vue` | A 负责布局结构，B 负责保存/加载逻辑 |
| `src/components/designer/PropertyPanel.vue` | A 负责结构，B 负责属性编辑 |
| `src/stores/element.ts` | A 定义元素操作，B 可读取状态 |

---

## 安装依赖

阶段开始前需安装的依赖：

```bash
pnpm add @vueuse/core nanoid
pnpm add jsbarcode qrcode
pnpm add xlsx
pnpm add html2canvas
pnpm add -D @types/qrcode
```
