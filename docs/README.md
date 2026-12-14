# 数据可视化与 TypeScript 实战笔记

> 本学习目录采用「苏格拉底式教学 + 闯关实操」模式构建。文档仅沉淀**核心原理、TS 类型关系、官方配置查询路径与错题复盘**，所有业务代码均由学习者在 `src/` 中独立完成。

## 环境与技术栈基准

| 维度 | 版本 / 配置 | 学习关联要点 |
| --- | --- | --- |
| 框架 | Vue `^3.5.38` | 支持 `<script setup lang="ts">`、`useTemplateRef`、`shallowRef` |
| 图表库 | ECharts `^6.1.0` | 自带完整 TS 类型声明（`echarts/types/dist/echarts.d.cts`） |
| 路由 | Vue Router `^5.1.0` | `src/views/**/index.vue` 自动生成页面路由，`components/` 自动排除 |
| 样式 | Tailwind CSS `^4.3.1` | 用于快速赋予图表容器显式尺寸与布局 |
| 类型系统 | TypeScript `^6.0.3` + `@tsconfig/strictest` | 开启 `strict`、`exactOptionalPropertyTypes`、`noUncheckedIndexedAccess`、`noUnusedLocals` 等最严格约束 |

## 常用校验命令（PowerShell）

- 启动本地开发服务：`npm run dev`
- 全量 Vue + TS 严格类型体检：`npx vue-tsc --noEmit`
- 单文件代码规范检查：`npx eslint src/views/<你的文件路径>`

## 配套后端数据接口总览（`E:\workspaces\study\nest`）

后端默认监听 `http://localhost:3000`（已开启 CORS，所有接口均支持可选 `?delay=0~2000` 模拟网络延迟），统一响应信封格式为 `ApiResponse<T>`（`{ code: number; message: string; data: T }`）：

| 对应阶段 | 请求方式与路径 | 可选参数 | 用途说明 |
| --- | --- | --- | --- |
| 第一阶段 | `GET /api/charts/study-hours` | `delay` | 本周各模块学习时长基础柱状图数据 |
| 第二阶段 | `GET /api/charts/monthly-performance` | `year=2025\|2026`, `delay` | 多系列月度计划/实际对比与富文本浮层数据 |
| 第三阶段 | `GET /api/charts/realtime-metrics` | `points=1~16`, `delay` | 系统负载时序监控数据（适配多图表与响应式面板） |
| 第四阶段 | `GET /api/charts/sales-overview` | `range=quarter\|month`, `metric=revenue\|orders`, `delay` | 动态切换维度/指标（季度返回 2 系列、月度返回 1 系列，专练全量替换） |
| 第四阶段 | `GET /api/charts/sales-drilldown/:categoryId` | `delay` | 点击下钻明细（支持 `frontend` / `backend` / `dataviz` / `devops`，非法返回 404） |
| 第五阶段 | `GET /api/charts/dashboard-summary` | `delay` | 综合多图型看板聚合数据（柱状/折线/饼图，专练按需引入与泛型封装） |

启动后端命令（在 `E:\workspaces\study\nest` 目录执行）：`pnpm run start:dev`

## 闯关路线与进度总览

| 阶段 | 文档 | 核心主题 | 状态 |
| --- | --- | --- | --- |
| 第一阶段 | [01-setup-and-basics.md](./01-setup-and-basics.md) | 环境搭建与最小闭环（DOM 挂载时机、`echarts.init`、基础柱状图、`EChartsOption`） | ✅ 已通关 |
| 第二阶段 | [02-core-components.md](./02-core-components.md) | 核心组件与样式定制（`grid`、`tooltip` 回调 TS 参数、`legend` 与多系列） | ✅ 已通关 |
| 第三阶段 | [03-lifecycle-and-resize.md](./03-lifecycle-and-resize.md) | 生命周期、响应式与内存安全（`ResizeObserver`、`dispose()`、为何避免深度响应式代理） | ✅ 已通关 |
| 第四阶段 | [04-dynamic-data-and-events.md](./04-dynamic-data-and-events.md) | 动态数据与事件交互（异步更新、`notMerge`、`ECElementEvent` 类型收窄与下钻） | ✅ 已通关 |
| 第五阶段 | [05-architecture-and-encapsulation.md](./05-architecture-and-encapsulation.md) | 架构进阶与类型安全封装（按需引入、`ComposeOption`、TS 泛型 `<BaseChart />`） | ✅ 已完成（参考实现） |

---

## 全 5 阶段核心知识体系总复盘

| 阶段 | 核心能力标签 | 最容易踩的坑（一言以蔽之） | 生产级铁律 |
| --- | --- | --- | --- |
| **第一阶段** | DOM 挂载、`init`、`EChartsOption` | 漏写 `<script setup lang="ts">` 导致 `vue-tsc` 静默跳过；漏写泛型 `<T>` 参数导致连锁 `TS7006` | 容器必给显式高度、`onMounted` + 非空收窄、`const option: EChartsOption` 锁类型 |
| **第二阶段** | `grid`、`legend`、双 Y 轴、`tooltip.formatter` | 配了双 Y 轴却忘写 `yAxisIndex`；写死 `max: 100` 截断超额数据；`finally { hideLoading() }` 误吞失败提示 | ECharts 6 用 `outerBoundsMode` 替代 `containLabel`；`formatter` 必用 `Array.isArray(params)` + `first = list[0]` 收窄 |
| **第三阶段** | `shallowRef`、`ResizeObserver`、`dispose`、`AbortController` | 用 `ref` 深度代理 ECharts 实例；`isDisposed()` 逻辑反转或检查在 `await` 之前；`catch` 误写 `instanceof Error` 吞掉所有报错 | 绝不深度代理实例；弹性主区加 `min-w-0`；销毁四连击 `abort` → `cancelAnimationFrame` → `disconnect` → `dispose + 置空` |
| **第四阶段** | `notMerge`、高频切换竞态、`ECElementEvent` 下钻 | 切换系列数时不传 `{ notMerge: true }` 残留幽灵旧柱子；重复写数组下标 `arr[i]` 迫使使用 `!`；未过滤 `componentType === 'series'` | 复用实例 + `{ notMerge: true }`；每次新请求前 `abort` 旧请求；提取局部常量零 `!` 收窄 `ECElementEvent` |
| **第五阶段** | 按需引入、`ComposeOption`、Vue 3.5 泛型 `<BaseChart />` | 漏注 `CanvasRenderer` 运行时报错；某处残留 `from 'echarts'` 破坏按需瘦身；旧请求 `finally` 提前关掉新请求加载态 | 集中注册中心 `src/lib/echarts.ts` + `ComposeOption` 编译期图型隔离 + 泛型底座 `<BaseChart />` 统一封装 |

