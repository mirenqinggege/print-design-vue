# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

Vue 3 + Vite + Electron 桌面应用，使用 TypeScript 编写。

## 常用命令

```bash
pnpm install          # 安装依赖
pnpm dev              # 启动开发服务器（Vite + Electron）
pnpm build            # 类型检查 + 构建 + Electron 打包
pnpm preview          # 预览构建结果
```

## 项目架构

```
electron/             # Electron 主进程
├── main.ts           # 主进程入口，创建 BrowserWindow
├── preload.ts        # 预加载脚本，contextBridge 暴露 IPC API
src/                  # Vue 渲染进程
├── router/           # Vue Router 路由配置
├── stores/           # Pinia 状态管理
├── views/            # 页面组件
├── components/       # 通用组件
dist/                 # Vite 构建输出
dist-electron/        # Electron 构建输出
release/              # Electron 打包输出
```

## 架构要点

### 主进程与渲染进程通信

- `contextBridge` 安全暴露 `ipcRenderer` API
- 渲染进程通过 `window.ipcRenderer` 访问：`on`, `off`, `send`, `invoke`

### 路径别名

- `@/*` 映射到 `src/*`（tsconfig.json + vite.config.ts）

### 构建流程

1. `vue-tsc` 类型检查
2. `vite build` 构建渲染进程 → `dist/`
3. `vite-plugin-electron` 构建主进程 → `dist-electron/`
4. `electron-builder` 打包 → `release/`

### Electron 配置

- 打包配置：`electron-builder.json5`
- 入口：`dist-electron/main.js`
- 支持 Windows (NSIS)、macOS (DMG)、Linux (AppImage)
