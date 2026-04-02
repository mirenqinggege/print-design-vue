import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import './style.css'
import App from './App.vue'
import { db } from './utils/db'

// 声明 window.ipcRenderer 类型
declare global {
  interface Window {
    ipcRenderer?: {
      on(channel: string, listener: (event: unknown, ...args: unknown[]) => void): void
      off(channel: string, listener: (event: unknown, ...args: unknown[]) => void): void
      send(channel: string, ...args: unknown[]): void
      invoke(channel: string, ...args: unknown[]): Promise<unknown>
    }
  }
}

async function bootstrap() {
  // 先初始化 IndexedDB
  try {
    await db.init()
    console.log('IndexedDB 初始化成功')
  } catch (error) {
    console.error('IndexedDB 初始化失败:', error)
  }

  const app = createApp(App)

  app.use(createPinia())
  app.use(router)

  app.mount('#app').$nextTick(() => {
    // Use contextBridge
    window.ipcRenderer?.on('main-process-message', (_event, message) => {
      console.log(message)
    })
  })
}

bootstrap()
