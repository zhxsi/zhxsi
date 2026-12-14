import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitepress';

const srcDir = fileURLToPath(new URL('../../src', import.meta.url));
const envDir = fileURLToPath(new URL('../../src/env', import.meta.url));
const envMode =
  process.env['APP_ENV_MODE'] ||
  (process.env['NODE_ENV'] === 'production' ? 'production' : 'development');
const env = loadEnv(envMode, envDir);
const apiProxyTarget = env['VITE_API_PROXY_TARGET'];
const apiProxy = apiProxyTarget
  ? {
      '/api': {
        target: apiProxyTarget,
        changeOrigin: true,
      },
    }
  : {};

export default defineConfig({
  base: '/docs/',
  outDir: '../dist/docs',
  lang: 'zh-CN',
  title: '数据可视化实战笔记',
  description: '基于 Vue 3、TypeScript 严格模式与 ECharts 6 的五阶段实战笔记与复盘',
  lastUpdated: false,
  vite: {
    envDir,
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '@': srcDir,
      },
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      proxy: apiProxy,
    },
  },
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '总览与图谱', link: '/README' },
      {
        text: '五阶段笔记',
        items: [
          { text: '第一阶段：环境搭建与最小闭环', link: '/01-setup-and-basics' },
          { text: '第二阶段：核心组件与样式定制', link: '/02-core-components' },
          { text: '第三阶段：生命周期、响应式与内存安全', link: '/03-lifecycle-and-resize' },
          { text: '第四阶段：动态数据与事件交互', link: '/04-dynamic-data-and-events' },
          { text: '第五阶段：架构进阶与类型安全封装', link: '/05-architecture-and-encapsulation' },
        ],
      },
    ],
    sidebar: [
      {
        text: '课程总览',
        items: [{ text: '学习路线与接口总览', link: '/README' }],
      },
      {
        text: '五阶段实战笔记',
        items: [
          { text: '第一阶段：环境搭建与最小闭环', link: '/01-setup-and-basics' },
          { text: '第二阶段：核心组件与样式定制', link: '/02-core-components' },
          { text: '第三阶段：生命周期、响应式与内存安全', link: '/03-lifecycle-and-resize' },
          { text: '第四阶段：动态数据与事件交互', link: '/04-dynamic-data-and-events' },
          { text: '第五阶段：架构进阶与类型安全封装', link: '/05-architecture-and-encapsulation' },
        ],
      },
    ],
    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: '搜索笔记',
            buttonAriaLabel: '搜索笔记',
          },
          modal: {
            noResultsText: '无法找到相关结果',
            resetButtonTitle: '清除查询条件',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭',
            },
          },
        },
      },
    },
    outline: {
      level: [2, 3],
      label: '本页目录',
    },
    docFooter: {
      prev: '上一阶段',
      next: '下一阶段',
    },
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '目录',
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    langMenuLabel: '切换语言',
    notFound: {
      title: '页面未找到',
      quote: '你访问的页面可能已经移动或不存在，请从下方返回文档首页。',
      linkLabel: '返回首页',
      linkText: '返回文档首页',
    },
  },
});
