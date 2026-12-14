# ECharts + TypeScript 实战项目

基于 **Vue 3.5 + TypeScript 6 (`@tsconfig/strictest`) + ECharts 6.1 + Vite 8 + Tailwind CSS v4 + VitePress 2** 构建的五阶段数据可视化实战与文档一体化工程，配套 NestJS 后端数据服务位于 `../nest`。

## 目录结构

```text
zhxsi/
├── docs/                      # VitePress 2 五阶段笔记（内置实时演示与源码同步）
│   ├── .vitepress/            # VitePress 配置、无冲突 Tailwind v4 主题与 DemoPreview 容器
│   ├── index.md               # 文档站首页
│   ├── README.md              # 课程进度与全 5 阶段知识图谱
│   └── 01~05-*.md             # 五阶段独立原理笔记、实战演示与避坑复盘
├── scripts/
│   └── serve.ts               # 本地联启主应用 + VitePress（按 --mode 区分环境，同端口 /docs/ 代理）
└── src/
    ├── env/                   # 分环境配置（.env.development / .env.production）
    ├── env.d.ts               # 环境变量 TypeScript 类型声明
    ├── lib/echarts.ts         # ECharts 6.1 按需引入注册中心与 ComposeOption 类型工厂
    ├── components/BaseChart.vue # Vue 3.5 泛型通用图表底座组件
    ├── types/                 # 统一 ApiResponse 契约、图表 DTO 与零 any 运行时守卫
    ├── utils/request.ts       # 泛型 HTTP 客户端 request（get/post/put/patch/delete + params + timeout + TypeGuard）
    └── views/stage1~stage5/   # 五阶段实战演练页面（自动文件路由）
```

## 快速启动

```powershell
# 1. 启动配套 NestJS 数据接口（3000 端口）
Set-Location E:\workspaces\study\nest
pnpm run start:dev

# 2. 默认一键联启主应用 + VitePress 文档站（统一通过 80 端口访问）
Set-Location E:\workspaces\study\zhxsi
npm run dev
```

- 主应用：`http://10.10.10.4/stage1` ~ `http://10.10.10.4/stage5`
- 文档与实时演示站：`http://10.10.10.4/docs/`

## 常用脚本

| 脚本 | 说明 |
| --- | --- |
| `npm run dev` | 默认同时启动主应用（80）与 VitePress 文档站（经 `/docs/` 代理合并至 80） |
| `npm run prod` | 以生产模式同时启动主应用与 VitePress 文档站 |
| `npm run build:dev` | 开发模式一体化构建（主应用 `dist/` + `vue-tsc` + 文档站 `dist/docs/`） |
| `npm run build:prod` | 线上一体化构建（主应用 `dist/` + `vue-tsc` + 文档站 `dist/docs/`） |
| `npm run preview` | 静态预览合并后的 `dist/`（含 `/docs/` 与 `/api` 代理） |
