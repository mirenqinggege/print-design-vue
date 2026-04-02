<script setup lang="ts">
/**
 * 模板列表页
 * 展示已保存模板列表，支持新建/删除/打开模板
 */
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useTemplateStore, PAPER_PRESETS } from '@/stores/template'
import type { Template } from '@/types'

const router = useRouter()
const templateStore = useTemplateStore()

const isLoading = computed(() => templateStore.isLoading)
const templates = computed(() => templateStore.templateList)

// 新建模板对话框
const showNewDialog = ref(false)
const newTemplateName = ref('')

// 删除确认对话框
const showDeleteDialog = ref(false)
const templateToDelete = ref<Template | null>(null)

// 加载模板列表
onMounted(async () => {
  await templateStore.loadTemplateList()
})

// 新建模板
async function handleNewTemplate() {
  newTemplateName.value = ''
  showNewDialog.value = true
}

async function confirmNewTemplate() {
  showNewDialog.value = false
  templateStore.newTemplate(newTemplateName.value || '未命名模板')
  router.push('/designer')
}

// 打开模板
async function handleOpenTemplate(id: string) {
  await templateStore.openTemplate(id)
  router.push('/designer')
}

// 删除模板
function handleDeleteTemplate(template: Template) {
  templateToDelete.value = template
  showDeleteDialog.value = true
}

async function confirmDeleteTemplate() {
  if (!templateToDelete.value) return
  showDeleteDialog.value = false
  await templateStore.deleteTemplate(templateToDelete.value.id)
  templateToDelete.value = null
}

// 获取纸张类型名称
function getPaperTypeName(paperType: string): string {
  return PAPER_PRESETS[paperType as keyof typeof PAPER_PRESETS]?.name ?? paperType
}

// 格式化日期
function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<template>
  <div class="min-h-screen bg-gray-100">
    <!-- 顶部导航 -->
    <header class="bg-white border-b border-gray-200 px-6 py-4">
      <div class="max-w-6xl mx-auto flex items-center justify-between">
        <h1 class="text-xl font-semibold text-gray-800">打印模板设计工具</h1>
        <button
          class="px-4 py-2 text-sm text-white bg-blue-500 hover:bg-blue-600 rounded flex items-center gap-2"
          @click="handleNewTemplate"
        >
          <svg
            class="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          新建模板
        </button>
      </div>
    </header>

    <!-- 主内容区域 -->
    <main class="max-w-6xl mx-auto p-6">
      <!-- 加载状态 -->
      <div
        v-if="isLoading"
        class="flex items-center justify-center py-12"
      >
        <div class="text-gray-500">加载中...</div>
      </div>

      <!-- 空状态 -->
      <div
        v-else-if="templates.length === 0"
        class="text-center py-12"
      >
        <div class="text-gray-400 mb-4">
          <svg
            class="w-16 h-16 mx-auto"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <rect
              x="3"
              y="3"
              width="18"
              height="18"
              rx="2"
            />
            <path d="M12 8v8M8 12h8" />
          </svg>
        </div>
        <p class="text-gray-500 mb-4">暂无模板</p>
        <button
          class="px-4 py-2 text-sm text-white bg-blue-500 hover:bg-blue-600 rounded"
          @click="handleNewTemplate"
        >
          创建第一个模板
        </button>
      </div>

      <!-- 模板列表 -->
      <div
        v-else
        class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <div
          v-for="template in templates"
          :key="template.id"
          class="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow cursor-pointer group"
          @click="handleOpenTemplate(template.id)"
        >
          <!-- 模板预览区域 -->
          <div class="h-40 bg-gray-50 flex items-center justify-center relative">
            <div
              class="border border-gray-300 bg-white"
              :style="{
                width: `${Math.min(template.width * 2, 120)}px`,
                height: `${Math.min(template.height * 2, 100)}px`,
              }"
            >
              <!-- 元素预览（简化） -->
              <div
                v-for="el in template.elements.slice(0, 5)"
                :key="el.id"
                class="absolute bg-gray-200 border border-gray-300"
                :style="{
                  left: `${(el.x / template.width) * 100}%`,
                  top: `${(el.y / template.height) * 100}%`,
                  width: `${(el.width / template.width) * 100}%`,
                  height: `${(el.height / template.height) * 100}%`,
                }"
              />
            </div>
            <!-- 悬停操作 -->
            <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all flex items-center justify-center">
              <button
                class="opacity-0 group-hover:opacity-100 px-3 py-1.5 text-sm text-white bg-blue-500 rounded"
              >
                打开编辑
              </button>
            </div>
          </div>

          <!-- 模板信息 -->
          <div class="p-4">
            <div class="flex items-start justify-between mb-2">
              <h3 class="font-medium text-gray-800 truncate">
                {{ template.name }}
              </h3>
              <button
                class="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-red-500"
                title="删除"
                @click.stop="handleDeleteTemplate(template)"
              >
                <svg
                  class="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </div>
            <div class="flex items-center gap-4 text-xs text-gray-500">
              <span>{{ getPaperTypeName(template.paperType) }}</span>
              <span>{{ template.width }} × {{ template.height }} mm</span>
              <span>{{ template.elements.length }} 个元素</span>
            </div>
            <div class="text-xs text-gray-400 mt-2">
              更新于 {{ formatDate(template.updatedAt) }}
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- 新建模板对话框 -->
    <div
      v-if="showNewDialog"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showNewDialog = false"
    >
      <div class="bg-white rounded-lg p-6 w-96">
        <h2 class="text-lg font-medium mb-4">新建模板</h2>
        <label class="block mb-4">
          <span class="text-sm text-gray-600">模板名称</span>
          <input
            v-model="newTemplateName"
            type="text"
            class="w-full mt-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="请输入模板名称"
            @keyup.enter="confirmNewTemplate"
          >
        </label>
        <div class="flex justify-end gap-2">
          <button
            class="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded border border-gray-300"
            @click="showNewDialog = false"
          >
            取消
          </button>
          <button
            class="px-4 py-2 text-sm text-white bg-blue-500 hover:bg-blue-600 rounded"
            @click="confirmNewTemplate"
          >
            创建
          </button>
        </div>
      </div>
    </div>

    <!-- 删除确认对话框 -->
    <div
      v-if="showDeleteDialog"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showDeleteDialog = false"
    >
      <div class="bg-white rounded-lg p-6 w-96">
        <h2 class="text-lg font-medium mb-4">确认删除</h2>
        <p class="text-gray-600 mb-4">
          确定要删除模板「{{ templateToDelete?.name }}」吗？此操作不可撤销。
        </p>
        <div class="flex justify-end gap-2">
          <button
            class="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded border border-gray-300"
            @click="showDeleteDialog = false"
          >
            取消
          </button>
          <button
            class="px-4 py-2 text-sm text-white bg-red-500 hover:bg-red-600 rounded"
            @click="confirmDeleteTemplate"
          >
            删除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
