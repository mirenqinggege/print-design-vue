# 元素拖动吸附功能实现计划

## 概述

在 Canvas.vue 中实现元素拖动时的边缘吸附功能，包含吸附计算逻辑和辅助线渲染。

## 实现步骤

### Step 1: 添加吸附状态

在 `Canvas.vue` 的 `<script setup>` 中添加：

- `snapLines` ref：存储当前需要显示的吸附线坐标
- `SNAP_THRESHOLD` 常量：吸附阈值 1mm

**位置**：在现有拖拽状态变量之后（约第 30 行）

---

### Step 2: 实现 calculateSnap 函数

在 `Canvas.vue` 中新增 `calculateSnap` 函数：

```typescript
interface SnapResult {
  x: number
  y: number
  snapLines: { x: number[]; y: number[] }
}

function calculateSnap(
  elementX: number,
  elementY: number,
  width: number,
  height: number,
  currentElementId: string
): SnapResult
```

**逻辑**：
1. 计算当前元素的边缘坐标（left, right, top, bottom）
2. 遍历所有可见的其他元素，收集它们的边缘坐标
3. 对比边缘距离，找出在阈值内的匹配
4. 计算吸附偏移量，确定吸附后位置
5. 收集需要显示的吸附线坐标

**位置**：在 `onDragEnd` 函数之后（约第 145 行）

---

### Step 3: 改动 onDragMove 函数

在 `onDragMove` 中，计算新位置后调用 `calculateSnap`：

```typescript
// 原代码计算 newX, newY 后
const result = calculateSnap(newX, newY, element.width, element.height, draggingElementId.value!)

// 更新吸附线状态
snapLines.value = result.snapLines

// 使用吸附后的坐标更新元素
elementStore.updateElement(draggingElementId.value, {
  x: result.x,
  y: result.y,
})
```

---

### Step 4: 改动 onDragEnd 函数

在 `onDragEnd` 中清除吸附线状态：

```typescript
function onDragEnd() {
  isDragging.value = false
  draggingElementId.value = null
  snapLines.value = { x: [], y: [] }  // 新增：清除吸附线

  document.removeEventListener('mousemove', onDragMove)
  document.removeEventListener('mouseup', onDragEnd)
}
```

---

### Step 5: 添加辅助线渲染

在画布容器内（`DragHandle` 之前）添加辅助线层：

```html
<!-- 吸附辅助线 -->
<div class="snap-lines">
  <div
    v-for="x in snapLines.x"
    :key="'snap-x-' + x"
    class="snap-line-x"
    :style="{ left: x * scale + 'px' }"
  />
  <div
    v-for="y in snapLines.y"
    :key="'snap-y-' + y"
    class="snap-line-y"
    :style="{ top: y * scale + 'px' }"
  />
</div>
```

**位置**：在 `<!-- 元素渲染 -->` 区块之后，`DragHandle` 之前（约第 280 行）

---

### Step 6: 添加 CSS 样式

在 `<style>` 中添加吸附线样式：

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

---

## 验证清单

- [ ] 拖动元素靠近可见元素边缘时自动吸附
- [ ] 吸附时显示红色虚线辅助线
- [ ] 拖动结束后辅助线消失
- [ ] 不可见元素不触发吸附
- [ ] 吸附阈值 1mm 生效

## 风险

- **性能**：每次拖动都遍历所有元素计算吸附，元素数量多时可能有性能问题。当前设计适用于中小规模画布，如后续需要可优化。
