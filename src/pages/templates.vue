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
  <div class="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-indigo-100 selection:text-indigo-900">
    <!-- 顶部导航 -->
    <header class="border-b border-slate-200/80 sticky top-0 z-20 backdrop-blur-md bg-white/80">
      <div class="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-linear-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-200 text-white">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h1 class="text-xl font-bold bg-clip-text text-transparent bg-linear-to-r from-slate-800 to-slate-600">打印模板设计</h1>
        </div>
        
        <button
          class="group relative px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-full hover:bg-indigo-700 transition-all shadow-md hover:shadow-xl hover:shadow-indigo-200 flex items-center gap-2 overflow-hidden active:scale-95"
          @click="handleNewTemplate"
        >
          <span class="absolute inset-0 w-full h-full -mt-1 rounded-lg opacity-30 bg-linear-to-b from-transparent via-transparent to-black"></span>
          <svg
            class="w-4 h-4 transition-transform group-hover:rotate-90"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span class="relative">新建模板</span>
        </button>
      </div>
    </header>

    <!-- 主内容区域 -->
    <main class="max-w-7xl mx-auto px-6 py-8">
      
      <!-- 加载状态 -->
      <div
        v-if="isLoading"
        class="flex flex-col items-center justify-center py-20"
      >
        <div class="relative w-16 h-16">
          <div class="absolute inset-0 rounded-full border-t-2 border-indigo-500 animate-spin"></div>
          <div class="absolute inset-2 rounded-full border-t-2 border-purple-500 animate-spin" style="animation-direction: reverse;"></div>
        </div>
        <div class="mt-4 text-slate-500 font-medium">正在加载模板...</div>
      </div>

      <!-- 空状态 -->
      <div
        v-else-if="templates.length === 0"
        class="flex flex-col items-center justify-center py-32 bg-white rounded-3xl border border-slate-100 shadow-sm"
      >
        <div class="w-24 h-24 mb-6 rounded-3xl bg-indigo-50 flex items-center justify-center text-indigo-300">
          <svg class="w-12 h-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="3" width="18" height="18" rx="4" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v8M8 12h8" />
          </svg>
        </div>
        <h3 class="text-xl font-bold text-slate-700 mb-2">暂无任何模板</h3>
        <p class="text-slate-500 mb-8 max-w-sm text-center">您还没有创建过打印模板，赶快创建一个开始您的设计之旅吧！</p>
        <button
          class="px-6 py-3 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-full transition-all shadow-lg shadow-indigo-200 hover:-translate-y-0.5 active:translate-y-0"
          @click="handleNewTemplate"
        >
          创建第一个模板
        </button>
      </div>

      <!-- 模板列表 -->
      <div
        v-else
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
      >
        <div
          v-for="template in templates"
          :key="template.id"
          class="group bg-white rounded-2xl border border-slate-200/60 overflow-hidden hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-100/50 transition-all duration-300 cursor-pointer flex flex-col transform hover:-translate-y-1"
          @click="handleOpenTemplate(template.id)"
        >
          <!-- 模板预览区域 -->
          <div class="h-48 bg-slate-50 relative flex items-center justify-center p-4 overflow-hidden border-b border-slate-100">
            <!-- 装饰背景 -->
            <div class="absolute inset-0 opacity-30 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] bg-size-[16px_16px]"></div>
            
            <div
              class="relative bg-white shadow-sm transition-transform duration-500 group-hover:scale-105"
              :style="{
                width: `${Math.min(template.width * 2, 160)}px`,
                height: `${Math.min(template.height * 2, 120)}px`,
                boxShadow: '0 4px 20px -2px rgba(0,0,0,0.05)'
              }"
            >
              <!-- 元素预览（简化） -->
              <div
                v-for="el in template.elements.slice(0, 8)"
                :key="el.id"
                class="absolute bg-indigo-50/50 border border-indigo-100 rounded-sm transition-colors group-hover:bg-indigo-100/50 group-hover:border-indigo-200"
                :style="{
                  left: `${(el.x / template.width) * 100}%`,
                  top: `${(el.y / template.height) * 100}%`,
                  width: `${(el.width / template.width) * 100}%`,
                  height: `${(el.height / template.height) * 100}%`,
                }"
              />
            </div>
            
            <!-- 悬停操作遮罩 -->
            <div class="absolute inset-0 bg-indigo-900/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center">
              <button
                class="transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 px-5 py-2.5 text-sm font-medium text-indigo-600 bg-white rounded-full shadow-lg flex items-center gap-2 hover:bg-indigo-50"
              >
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                继续编辑
              </button>
            </div>
          </div>

          <!-- 模板信息 -->
          <div class="p-5 flex-1 flex flex-col bg-white">
            <div class="flex items-start justify-between mb-3 gap-3">
              <h3 class="font-semibold text-slate-800 truncate text-lg transition-colors group-hover:text-indigo-600" :title="template.name">
                {{ template.name }}
              </h3>
              <button
                class="shrink-0 p-1.5 -mr-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                title="删除模板"
                @click.stop="handleDeleteTemplate(template)"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </div>
            
            <div class="flex flex-wrap items-center gap-2 mb-4 mt-auto">
              <span class="inline-flex items-center px-2 py-1 rounded bg-slate-100 text-xs text-slate-600 font-medium">
                {{ getPaperTypeName(template.paperType) }}
              </span>
              <span class="inline-flex items-center px-2 py-1 rounded bg-slate-100 text-xs text-slate-600 font-medium whitespace-nowrap">
                {{ template.width }}×{{ template.height }} mm
              </span>
              <span class="inline-flex items-center px-2 py-1 rounded bg-indigo-50 text-xs text-indigo-600 font-medium">
                {{ template.elements.length }} 元素
              </span>
            </div>
            
            <div class="pt-3 border-t border-slate-100 flex items-center text-xs text-slate-400">
              <svg class="w-3.5 h-3.5 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {{ formatDate(template.updatedAt) }}
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- 新建模板对话框 - 带有动画效果 -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="showNewDialog"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0"
      >
        <!-- 背景遮罩 -->
        <div class="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" @click="showNewDialog = false"></div>

        <!-- 弹窗内容 -->
        <div class="relative bg-white rounded-2xl shadow-2xl w-full max-w-md transform transition-all overflow-hidden">
          <div class="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h2 class="text-lg font-semibold text-slate-800 flex items-center gap-2">
              <svg class="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
              </svg>
              新建打印模板
            </h2>
            <button @click="showNewDialog = false" class="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors">
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div class="px-6 py-6">
            <label class="block">
              <span class="block text-sm font-medium text-slate-700 mb-2">模板名称 <span class="text-red-500">*</span></span>
              <input
                v-model="newTemplateName"
                type="text"
                class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors placeholder:text-slate-400"
                placeholder="例如：发货单模板、商品标签"
                @keyup.enter="confirmNewTemplate"
                autofocus
              >
            </label>
            <p class="mt-2 text-xs text-slate-500">创建一个好记的名字，方便以后查找使用。</p>
          </div>
          
          <div class="px-6 py-4 bg-slate-50/50 flex justify-end gap-3 border-t border-slate-100">
            <button
              class="px-4 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 rounded-lg border border-slate-200 shadow-sm transition-colors"
              @click="showNewDialog = false"
            >
              取消
            </button>
            <button
              class="px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm shadow-indigo-200 transition-colors flex items-center gap-1.5"
              @click="confirmNewTemplate"
            >
              配置模板
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 删除确认对话框 - 带有动画效果 -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="showDeleteDialog"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0"
      >
        <!-- 背景遮罩 -->
        <div class="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" @click="showDeleteDialog = false"></div>

        <!-- 弹窗内容 -->
        <div class="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm transform transition-all overflow-hidden">
          <div class="p-6">
            <div class="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4 mx-auto">
              <svg class="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 class="text-lg font-bold text-center text-slate-800 mb-2">确认删除模板？</h3>
            <p class="text-slate-600 text-center text-sm mb-6">
              您确定要删除 <span class="font-semibold text-slate-800">"{{ templateToDelete?.name }}"</span> 吗？<br>此操作不可撤销，删除后无法恢复。
            </p>
            
            <div class="flex gap-3">
              <button
                class="flex-1 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 transition-colors"
                @click="showDeleteDialog = false"
              >
                保留
              </button>
              <button
                class="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-sm shadow-red-200 transition-colors"
                @click="confirmDeleteTemplate"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
