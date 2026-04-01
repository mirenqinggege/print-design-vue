<script setup lang="ts">
/**
 * 属性面板 - 右侧属性编辑区
 * 用于编辑选中元素的属性
 */

// 临时占位：当前无状态管理，后续接入 store
const noSelection = true
</script>

<template>
  <aside class="w-72 bg-white border-l border-gray-300 flex flex-col">
    <!-- 面板标题 -->
    <div class="px-4 py-3 border-b border-gray-200">
      <h2 class="text-sm font-medium text-gray-700">属性</h2>
    </div>

    <!-- 无选中状态 -->
    <div v-if="noSelection" class="flex-1 flex items-center justify-center">
      <p class="text-sm text-gray-400">请选择一个元素</p>
    </div>

    <!-- 属性编辑区域 -->
    <div v-else class="flex-1 overflow-auto p-4">
      <!-- 位置/尺寸 -->
      <div class="mb-6">
        <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">位置与尺寸</h3>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-gray-600 mb-1">X (mm)</label>
            <input
              type="number"
              class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">Y (mm)</label>
            <input
              type="number"
              class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">宽度 (mm)</label>
            <input
              type="number"
              class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-xs text-gray-600 mb-1">高度 (mm)</label>
            <input
              type="number"
              class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <!-- 旋转角度 -->
      <div class="mb-6">
        <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">旋转</h3>
        <div>
          <label class="block text-xs text-gray-600 mb-1">角度 (°)</label>
          <input
            type="number"
            class="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      <!-- 样式设置（占位） -->
      <div class="mb-6">
        <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">样式</h3>
        <p class="text-sm text-gray-400">根据元素类型显示不同样式选项</p>
      </div>

      <!-- 数据绑定（占位） -->
      <div class="mb-6">
        <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">数据绑定</h3>
        <p class="text-sm text-gray-400">选择数据源字段</p>
      </div>

      <!-- 显示条件（占位） -->
      <div class="mb-6">
        <h3 class="text-xs font-medium text-gray-500 uppercase mb-3">显示条件</h3>
        <p class="text-sm text-gray-400">设置元素显示规则</p>
      </div>
    </div>

    <!-- 底部操作 -->
    <div v-if="!noSelection" class="px-4 py-3 border-t border-gray-200">
      <button
        class="w-full px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded border border-red-200"
      >
        删除元素
      </button>
    </div>
  </aside>
</template>
