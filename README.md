# Print Design Vue

基于 Vue 3 + Vite + Electron 的桌面打印设计应用，使用 TypeScript 开发。

## 技术栈

- **前端框架**: Vue 3 + TypeScript
- **构建工具**: Vite 5
- **桌面框架**: Electron 30
- **状态管理**: Pinia
- **路由管理**: Vue Router
- **样式方案**: Tailwind CSS 4
- **打印相关**:
  - jsPDF - PDF 生成
  - html2canvas - HTML 转 Canvas
  - JsBarcode - 条形码生成
  - QRCode - 二维码生成
- **数据处理**: xlsx (Excel 读写)

## 项目结构

```
electron/                 # Electron 主进程
├── main.ts              # 主进程入口，创建 BrowserWindow
├── preload.ts           # 预加载脚本，contextBridge 暴露 IPC API
src/                     # Vue 渲染进程
├── router/              # Vue Router 路由配置
├── stores/              # Pinia 状态管理
├── views/               # 页面组件
├── components/          # 通用组件
├── assets/              # 静态资源
├── App.vue              # 根组件
└── main.ts              # 渲染进程入口
dist/                    # Vite 构建输出
dist-electron/           # Electron 构建输出
release/                 # Electron 打包输出
```

## 快速开始

### 环境要求

- Node.js 18+
- pnpm (推荐) / npm / yarn

### 安装依赖

```bash
pnpm install
```

### 开发模式

```bash
pnpm dev
```

启动开发服务器，自动打开 Electron 窗口，支持热更新。

### 构建打包

```bash
pnpm build
```

执行以下步骤：
1. `vue-tsc` 类型检查
2. `vite build` 构建渲染进程 → `dist/`
3. `vite-plugin-electron` 构建主进程 → `dist-electron/`
4. `electron-builder` 打包应用 → `release/`

### 预览构建结果

```bash
pnpm preview
```

## 架构要点

### 主进程与渲染进程通信

通过 `contextBridge` 安全暴露 `ipcRenderer` API：

```typescript
// 渲染进程使用
window.ipcRenderer.on(channel, callback)
window.ipcRenderer.off(channel, callback)
window.ipcRenderer.send(channel, data)
window.ipcRenderer.invoke(channel, data)
```

### 路径别名

`@/*` 映射到 `src/*`，配置于 `tsconfig.json` 和 `vite.config.ts`。

### Electron 配置

打包配置位于 `electron-builder.json5`，支持：
- Windows (NSIS 安装包)
- macOS (DMG)
- Linux (AppImage)

## IDE 推荐

- [VS Code](https://code.visualvisualstudio.com/)
- [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (禁用 Vetur)
- [TypeScript Vue Plugin (Volar)](https://marketplace.visualstudio.com/items?itemName=Vue.vscode-typescript-vue-plugin)

## License

MIT
