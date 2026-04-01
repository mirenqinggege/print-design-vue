# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个 Vue 3 + Vite + Electron 桌面应用项目。使用 TypeScript 编写，采用 vite-plugin-electron 插件集成 Electron。

## 常用命令

```bash
# 安装依赖
pnpm install

# 启动开发服务器（同时启动 Vite 和 Electron）
pnpm dev

# 构建生产版本（类型检查 + Vite 构建 + Electron 打包）
pnpm build

# 预览构建结果
pnpm preview
```

## 项目架构

```
├── electron/           # Electron 主进程代码
│   ├── main.ts         # 主进程入口，创建 BrowserWindow
│   ├── preload.ts      # 预加载脚本，通过 contextBridge 暴露 IPC API
│   └── electron-env.d.ts # TypeScript 类型声明
├── src/                # Vue 渲染进程代码
│   ├── main.ts         # Vue 应用入口
│   ├── App.vue         # 根组件
│   └── components/     # Vue 组件
├── dist/               # Vite 构建输出（渲染进程）
├── dist-electron/      # Electron 构建输出（主进程）
└── release/            # Electron 打包输出
```

## 架构要点

### 主进程与渲染进程通信

- 使用 `contextBridge` 安全地暴露 `ipcRenderer` API 到渲染进程
- 渲染进程通过 `window.ipcRenderer` 访问 IPC 方法：`on`, `off`, `send`, `invoke`
- 参见 `electron/preload.ts` 和 `electron/main.ts` 中的实现

### 构建流程

1. `vue-tsc` 进行类型检查
2. `vite build` 构建渲染进程代码到 `dist/`
3. `vite-plugin-electron` 构建主进程代码到 `dist-electron/`
4. `electron-builder` 打包为可执行文件，输出到 `release/`

### Electron 配置

- 打包配置在 `electron-builder.json5`
- 入口文件：`dist-electron/main.js`（由 package.json 的 `main` 字段指定）
- 支持 Windows (NSIS 安装包)、macOS (DMG)、Linux (AppImage)
