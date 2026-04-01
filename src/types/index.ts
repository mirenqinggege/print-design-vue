/**
 * 打印模板设计工具 - 类型定义
 */

// ==================== 模板相关 ====================

/**
 * 模板定义
 */
export interface Template {
  id: string
  name: string
  width: number // 画布宽度(mm)
  height: number // 画布高度(mm)
  paperType: PaperType // 预设纸张类型
  elements: Element[]
  createdAt: number
  updatedAt: number
}

/**
 * 预设纸张类型
 */
export type PaperType =
  | 'a4'
  | 'a5'
  | 'letter'
  | 'thermal-80' // 热敏纸 80mm
  | 'thermal-58' // 热敏纸 58mm
  | 'label-40x30' // 标签 40x30mm
  | 'label-50x30' // 标签 50x30mm
  | 'label-100x70' // 标签 100x70mm
  | 'custom'

/**
 * 纸张预设配置
 */
export interface PaperPreset {
  type: PaperType
  name: string
  width: number
  height: number
}

// ==================== 元素相关 ====================

/**
 * 元素类型
 */
export type ElementType = 'text' | 'image' | 'barcode' | 'qrcode' | 'shape' | 'table' | 'line'

/**
 * 元素基类
 */
export interface BaseElement {
  id: string
  type: ElementType
  x: number // 位置(mm)
  y: number
  width: number
  height: number
  rotation: number // 旋转角度
  locked: boolean // 是否锁定
  visible: boolean // 是否可见
  visibilityRule?: VisibilityRule // 显示条件
  zIndex: number // 层级
  dataBinding?: DataBinding // 数据绑定
}

/**
 * 文本元素
 */
export interface TextElement extends BaseElement {
  type: 'text'
  content: string
  style: TextStyle
}

export interface TextStyle {
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
  textAlign: 'left' | 'center' | 'right'
  verticalAlign: 'top' | 'middle' | 'bottom'
  color: string
  backgroundColor?: string
  lineHeight: number // 倍数，如 1.5
  textDecoration: 'none' | 'underline' | 'line-through'
}

/**
 * 图片元素
 */
export interface ImageElement extends BaseElement {
  type: 'image'
  src: string // 图片路径或 base64
  fit: 'fill' | 'contain' | 'cover' | 'none'
  opacity: number
}

/**
 * 条形码元素
 */
export interface BarcodeElement extends BaseElement {
  type: 'barcode'
  value: string
  format: BarcodeFormat
  style: BarcodeStyle
}

export type BarcodeFormat =
  | 'CODE128'
  | 'CODE128A'
  | 'CODE128B'
  | 'CODE128C'
  | 'EAN13'
  | 'EAN8'
  | 'UPC'
  | 'CODE39'
  | 'ITF14'
  | 'MSI'
  | 'pharmacode'
  | 'codabar'

export interface BarcodeStyle {
  lineColor: string
  background: string
  barWidth: number // 单个条码宽度
  height: number // 条码高度
  displayValue: boolean // 是否显示值
  fontSize: number
  textAlign: 'left' | 'center' | 'right'
  margin: number
}

/**
 * 二维码元素
 */
export interface QRCodeElement extends BaseElement {
  type: 'qrcode'
  value: string
  style: QRCodeStyle
}

export interface QRCodeStyle {
  colorDark: string
  colorLight: string
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H'
  margin: number
}

/**
 * 形状元素
 */
export interface ShapeElement extends BaseElement {
  type: 'shape'
  shapeType: 'rect' | 'circle' | 'ellipse' | 'triangle'
  style: ShapeStyle
}

export interface ShapeStyle {
  fill: string
  stroke: string
  strokeWidth: number
  radius: number // 圆角
}

/**
 * 线条元素
 * width 表示长度，rotation 表示方向角度（0度为水平向右）
 */
export interface LineElement extends BaseElement {
  type: 'line'
  style: LineStyle
}

export interface LineStyle {
  stroke: string
  strokeWidth: number
  strokeStyle: 'solid' | 'dashed' | 'dotted'
}

/**
 * 表格元素
 * 注意：表格的 dataBinding 是 TableDataBinding 类型，与普通元素的 DataBinding 不同
 */
export interface TableElement extends Omit<BaseElement, 'dataBinding'> {
  type: 'table'
  columns: TableColumn[]
  headerRow?: TableRow // 表头行（可选，默认使用 columns 生成）
  tableDataBinding?: TableDataBinding // 绑定数据数组（使用不同属性名避免与 BaseElement 冲突）
  style: TableStyle
}

export interface TableColumn {
  key: string
  title: string
  width: number // 列宽百分比
}

export interface TableRow {
  cells: TableCell[]
}

export interface TableCell {
  content: string
  dataBinding?: DataBinding
  style?: Partial<TextStyle>
}

export interface TableStyle {
  headerStyle: Partial<TextStyle> & { backgroundColor?: string }
  cellStyle: Partial<TextStyle>
  borderWidth: number
  borderColor: string
  showHeader: boolean
}

/**
 * 表格数据绑定（绑定数组类型数据）
 */
export interface TableDataBinding {
  dataSourceId: string // 数据源ID
  fieldPath: string // 字段路径，如 "items" 或 "order.details"
  maxRows?: number // 最大行数限制
}

/**
 * 元素联合类型
 */
export type Element =
  | TextElement
  | ImageElement
  | BarcodeElement
  | QRCodeElement
  | ShapeElement
  | LineElement
  | TableElement

// ==================== 数据绑定相关 ====================

/**
 * 数据绑定类型
 */
export type DataBindingType = 'field' | 'expression' | 'script'

/**
 * 数据绑定
 */
export interface DataBinding {
  type: DataBindingType
  value: string
  // field: 直接绑定字段，如 "orderNo"
  // expression: 简单表达式，如 "{firstName} {lastName}"
  // script: 脚本计算，如 "price * quantity"
}

/**
 * 显示条件规则
 */
export interface VisibilityRule {
  enabled: boolean
  expression: string // 如: "amount > 100" 或 "status === 'paid'"
}

// ==================== 数据源相关 ====================

/**
 * 数据源
 */
export interface DataSource {
  id: string
  name: string
  type: 'json' | 'excel'
  fields: DataSourceField[]
  data: Record<string, any>[] // 实际数据
  createdAt: number
}

/**
 * 数据源字段
 */
export interface DataSourceField {
  key: string
  name: string
  type: 'string' | 'number' | 'boolean' | 'date'
}

// ==================== 历史记录相关 ====================

/**
 * 历史状态快照
 */
export interface HistoryState {
  elements: Element[]
  timestamp: number
}

/**
 * 历史记录存储
 */
export interface HistoryStore {
  past: HistoryState[]
  present: HistoryState | null
  future: HistoryState[]
}

// ==================== 编辑器相关 ====================

/**
 * 编辑器状态
 */
export interface EditorState {
  selectedElementIds: string[]
  hoveredElementId: string | null
  zoom: number // 缩放比例
  gridVisible: boolean // 是否显示网格
  rulerVisible: boolean // 是否显示标尺
  snapToGrid: boolean // 是否吸附网格
  gridSize: number // 网格大小(mm)
}

/**
 * 元素操作类型
 */
export type ElementAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'move'
  | 'resize'
  | 'rotate'

/**
 * 元素操作记录
 */
export interface ElementOperation {
  action: ElementAction
  elementId: string
  oldValue?: Partial<Element>
  newValue?: Partial<Element>
  timestamp: number
}

// ==================== 打印相关 ====================

/**
 * 打印配置
 */
export interface PrintConfig {
  copies: number // 打印份数
  paperSize: { width: number; height: number } // 纸张尺寸(mm)
  orientation: 'portrait' | 'landscape' // 方向
  margins: { top: number; right: number; bottom: number; left: number } // 边距(mm)
}

/**
 * 批量打印配置
 */
export interface BatchPrintConfig {
  templateId: string
  dataSourceId: string
  recordRange: 'all' | 'selected' // 打印范围
  selectedIndices?: number[] // 选中的记录索引
}

/**
 * 导出格式
 */
export type ExportFormat = 'pdf' | 'png' | 'jpeg'

/**
 * 导出配置
 */
export interface ExportConfig {
  format: ExportFormat
  quality?: number // 图片质量 0-100
  dpi?: number // 分辨率
}
