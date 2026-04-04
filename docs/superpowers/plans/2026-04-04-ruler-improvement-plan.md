# 标尺改进实现计划

## 概述

基于 `docs/superpowers/specs/2026-04-04-ruler-improvement-design.md` 规范，修复标尺组件的布局和动态渲染问题。

## 修改范围

| 文件 | 修改类型 | 说明 |
|------|---------|------|
| `src/pages/designer.vue` | 修改 | 重构标尺布局，添加容器尺寸监听 |

## 实现步骤

### 步骤 1：添加可视区域尺寸状态

在 `designer.vue` 中添加响应式状态：

```typescript
// 可视区域尺寸
const containerWidth = ref(0)
const containerHeight = ref(0)
const scrollContainerRef = ref<HTMLElement | null>(null)
```

### 步骤 2：添加 ResizeObserver 监听

在 `onMounted` 中添加 ResizeObserver：

```typescript
let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  // ... 现有代码 ...
  
  // 监听可视区域尺寸变化
  resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      containerWidth.value = entry.contentRect.width
      containerHeight.value = entry.contentRect.height
    }
  })
  if (scrollContainerRef.value) {
    resizeObserver.observe(scrollContainerRef.value)
  }
})

onUnmounted(() => {
  resizeObserver?.disconnect()
})
```

### 步骤 3：重构模板布局

修改模板，将标尺长度改为可视区域尺寸：

**改动前：**
```vue
<Ruler
  v-if="rulerVisible"
  orientation="horizontal"
  :length="canvasPixelSize.width + 100"
  :start-offset="-scrollX"
/>
```

**改动后：**
```vue
<Ruler
  v-if="rulerVisible"
  orientation="horizontal"
  :length="containerWidth"
  :start-offset="-scrollX"
/>
```

同理修改左侧标尺的 `length` 为 `containerHeight`。

### 步骤 4：添加 ref 引用

给滚动容器添加 ref：

```vue
<div
  ref="scrollContainerRef"
  class="flex-1 overflow-auto bg-gray-200 p-4"
  @scroll="onScroll"
>
```

### 步骤 5：调整布局结构

移除 absolute 定位，确保标尺固定在正确位置：

- 顶部标尺容器：使用 flex 布局，固定高度 24px
- 左侧标尺容器：使用 flex 布局，固定宽度 24px

## 验证检查清单

- [ ] 标尺长度随窗口缩放自适应
- [ ] 滚动画布时刻度值正确更新
- [ ] 左侧标尺高度匹配可视区域
- [ ] 顶部标尺宽度匹配可视区域
- [ ] 无 TypeScript 类型错误
- [ ] 无控制台错误

## 风险评估

- **低风险**：改动范围小，仅涉及一个文件
- **兼容性**：保持现有 API 不变，Ruler 组件无需修改
