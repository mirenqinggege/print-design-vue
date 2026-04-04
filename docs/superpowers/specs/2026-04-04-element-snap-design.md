# 元素拖动吸附功能设计

## 概述

实现元素在画布中拖动时，自动吸附到同一条 X 轴或 Y 轴的可见元素边缘的功能。

## 需求

- **触发条件**：元素边缘（左/右/上/下）与可见元素的边缘对齐
- **视觉反馈**：显示贯穿画布的虚线辅助线
- **吸附阈值**：固定值 1mm
- **吸附行为**：直接吸附（进入阈值范围立即对齐）
- **吸附目标**：仅可见元素（`visible: true`）

## 技术设计

### 文件改动

仅修改 `src/components/designer/Canvas.vue`。

### 新增状态

```typescript
// 吸附线状态
const snapLines = ref<{ x: number[]; y: number[] }>({ x: [], y: [] })

// 吸附阈值（mm）
const SNAP_THRESHOLD = 1
```

### 新增函数

#### `calculateSnap`

计算元素吸附位置和吸附线。

**参数**：
- `elementX` - 元素 X 坐标
- `elementY` - 元素 Y 坐标
- `width` - 元素宽度
- `height` - 元素高度

**返回**：
```typescript
{
  snappedX: number,      // 吸附后的 X 坐标
  snappedY: number,      // 吸附后的 Y 坐标
  snapLines: { x: number[], y: number[] }  // 需要显示的吸附线
}
```

**逻辑**：
1. 计算当前元素的四条边：`left`, `right`, `top`, `bottom`
2. 获取所有可见的其他元素，计算它们的四条边
3. 对于每对边缘，检查距离是否小于 `SNAP_THRESHOLD`
4. 如果小于阈值，记录吸附偏移和吸附线位置
5. 返回吸附后的坐标和吸附线数据

### 改动函数

#### `onDragMove`

在计算新位置后，调用 `calculateSnap` 获取吸附结果，使用吸附后的坐标更新元素位置，同时更新 `snapLines` 状态。

#### `onDragEnd`

清除 `snapLines` 状态，隐藏辅助线。

### 模板改动

在画布容器内添加辅助线渲染层：

```html
<!-- 吸附辅助线 -->
<div class="snap-lines">
  <div v-for="x in snapLines.x" :key="'x-' + x" class="snap-line-x" :style="{ left: x * scale + 'px' }" />
  <div v-for="y in snapLines.y" :key="'y-' + y" class="snap-line-y" :style="{ top: y * scale + 'px' }" />
</div>
```

### 样式改动

```css
.snap-lines {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.snap-line-x,
.snap-line-y {
  position: absolute;
  background: transparent;
  border-color: #ff4757;
  border-style: dashed;
}

.snap-line-x {
  width: 0;
  height: 100%;
  border-left-width: 1px;
}

.snap-line-y {
  height: 0;
  width: 100%;
  border-top-width: 1px;
}
```

## 数据流

```
用户拖动元素
    ↓
onDragMove 计算新位置
    ↓
calculateSnap 计算吸附
    ↓
更新元素位置 + snapLines 状态
    ↓
Canvas 重新渲染（元素 + 辅助线）
    ↓
onDragEnd 清除 snapLines
```

## 测试要点

1. 拖动元素靠近另一个可见元素的边缘时，应自动吸附
2. 吸附时应显示红色虚线辅助线
3. 拖动结束后辅助线消失
4. 不可见元素不应触发吸附
5. 吸附阈值范围内才触发吸附
