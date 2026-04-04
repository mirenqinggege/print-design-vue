# 标尺改进设计

## 概述

修复标尺组件的布局和动态渲染问题，使标尺正确显示可视区域尺寸，并随画布滚动动态更新刻度值。

## 当前问题

1. **尺寸不正确**：顶部标尺宽度使用画布宽度而非可视区域宽度
2. **高度不正确**：左侧标尺高度使用画布高度而非可视区域高度
3. **布局问题**：标尺使用 absolute 定位，未正确响应容器尺寸变化

## 目标行为

| 项目 | 改进前 | 改进后 |
|------|--------|--------|
| 标尺长度 | 画布尺寸 + 100 | 可视区域尺寸 |
| 标尺定位 | absolute + 固定值 | 固定在视口边缘 |
| 刻度计算 | 基于 startOffset 偏移 | 显示画布绝对坐标 |

## 设计详情

### 布局结构

```
┌─────────────────────────────────────────────────────┐
│                      Toolbar                         │
├────┬──────────────────────────────────┬─────────────┤
│    │  顶部标尺 (固定，宽度=可视区域宽度) │             │
│ 左 ├──────────────────────────────────┤             │
│ 侧 │                                  │             │
│ 标 │                                  │    右侧     │
│ 尺 │       画布滚动区域                │    属性     │
│    │       (overflow: auto)           │    面板     │
│ 固 │                                  │             │
│ 定 │                                  │             │
│    │                                  │             │
└────┴──────────────────────────────────┴─────────────┘
```

### 数据流

```
画布容器 ──ResizeObserver──> 可视区域尺寸
   │                              │
   └──scroll 事件──> scrollX/scrollY
                                   │
                                   ▼
                          标尺组件重绘
                          (刻度 = 滚动偏移 + 可视范围)
```

## 实现要点

### 1. 获取可视区域尺寸

使用 `ResizeObserver` 监听画布容器尺寸变化：

```typescript
const containerWidth = ref(0)
const containerHeight = ref(0)
const scrollContainerRef = ref<HTMLElement | null>(null)

onMounted(() => {
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      containerWidth.value = entry.contentRect.width
      containerHeight.value = entry.contentRect.height
    }
  })
  if (scrollContainerRef.value) {
    observer.observe(scrollContainerRef.value)
  }
})
```

### 2. 固定标尺位置

- 顶部标尺固定在视口顶部，水平滚动时位置不变
- 左侧标尺固定在视口左侧，垂直滚动时位置不变
- 使用 flex 布局替代 absolute 定位

### 3. 刻度动态渲染

已有的 `startOffset` 机制可复用：
- 传递 `-scrollX` / `-scrollY` 作为 `startOffset`
- 标尺组件内部根据偏移计算可见刻度范围

## 文件修改

### src/pages/designer.vue

- 添加 `containerWidth` / `containerHeight` ref
- 添加 `scrollContainerRef` 引用
- 使用 `ResizeObserver` 监听容器尺寸
- 修改模板：标尺 `length` 使用可视区域尺寸
- 移除 absolute 定位，改用 flex 布局

### src/components/common/Ruler.vue

无需修改，已支持动态刻度渲染。

## 测试验证

- [ ] 缩放窗口时，标尺长度自适应
- [ ] 滚动画布时，刻度值显示正确的画布坐标
- [ ] 左侧标尺高度正确匹配可视区域高度
- [ ] 顶部标尺宽度正确匹配可视区域宽度
