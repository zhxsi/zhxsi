# 第五阶段：架构进阶与类型安全封装

> **阶段目标**：完成从“单页手写图表”到“企业级可视化基础设施”的终极跃迁——掌握 ECharts 6.1 模块化按需引入（Tree-shaking 瘦身）、利用 `ComposeOption` 打造编译期严格受限的配置类型，并使用 **Vue 3.5 + TypeScript 泛型**封装高复用的 `<BaseChart />` 底座组件。

---

## 1. 核心概念拆解

### 1.1 为什么生产环境必须“按需引入”（Tree-shaking）？

前 4 关我们写 `import { init } from 'echarts'` 或 `import * as echarts from 'echarts'` 时，实际上引入了 ECharts 全量包（包含 20+ 种图型：地图、K 线、桑基图、旭日图、雷达图、关系图等，未压缩超 1MB）。

**ECharts 6.1 模块化架构分为 5 个清晰的子入口**：

| 子路径 | 职责 | 本阶段常用导出（运行时模块 / 类型） |
| --- | --- | --- |
| `echarts/core` | 核心引擎（不含任何具体图型与渲染器） | 运行时：`init`、`use`；类型：`ComposeOption`、`ECharts`、`EChartsCoreOption`、`EChartsInitOpts`、`ECElementEvent`、`SetOptionOpts` |
| `echarts/charts` | 具体图表类型 | 运行时：`BarChart`、`LineChart`、`PieChart`；类型：`BarSeriesOption`、`LineSeriesOption`、`PieSeriesOption` |
| `echarts/components` | 辅助组件（标题、图例、网格、提示框等） | 运行时：`TitleComponent`、`TooltipComponent`、`GridComponent`、`LegendComponent`；类型：`TitleComponentOption`、`TooltipComponentOption`、`GridComponentOption`、`LegendComponentOption` |
| `echarts/features` | 可选增强特性 | 运行时：`LabelLayout`（饼图/标签智能防重叠）、`UniversalTransition`（跨图型平滑形变动画） |
| `echarts/renderers` | 渲染后端（**必须至少注册一个！**） | 运行时：`CanvasRenderer` 或 `SVGRenderer` |

> **两大必知运行坑**：
> 1. **漏注渲染器会直接抛错**：从 `echarts/core` 初始化时，如果没有调用 `use([CanvasRenderer, ...])`，运行时会直接报错 `Renderer 'canvas' is not imported`！
> 2. **不要混用全量入口**：项目中一旦在别处（或本模块里）继续写 `from 'echarts'`，全量包会被重新拖进构建产物。集中在一个注册中心文件（如 `src/lib/echarts.ts`）统一完成 `use([...])` 并统一再导出所需方法与类型，是团队工程的最佳实践。

### 1.2 `ComposeOption` 的编译期魔法：让未注册的图型在写代码时就报错

使用全量 `EChartsOption` 时，即使你只注册了柱状图和折线图，写 `{ series: [{ type: 'radar', ... }] }` TS 也不会拦你——直到浏览器跑起来才炸出运行时异常 `Series radar not exists`。

**`ComposeOption<OptionUnion>` 彻底把这类错误前移到编译期**：

- 源码原理（摘自 `node_modules/echarts/types/dist/echarts.d.cts`）：
  - `ComposeOption` 会遍历你传入的联合类型里每个组件/系列的 `mainType` 字段，自动拼装出**仅包含这些已注册键名**的配置类型；
  - **自动派生依赖（`Dependencies`）**：只要你放进了 `GridComponentOption`，`ComposeOption` 会**自动推导并挂载 `xAxis`、`yAxis` 与 `axisPointer`**，无需（也无法）单独从 `echarts/components` 导入 `XAxisComponent`！
- **分层类型设计**：
  - 可以先定义公共组件联合类型 `BaseComponentOption = TitleComponentOption | TooltipComponentOption | LegendComponentOption`；
  - 再派生出按图型隔离的精准配置类型：
    - `BarChartOption = ComposeOption<BaseComponentOption | GridComponentOption | BarSeriesOption>`
    - `LineChartOption = ComposeOption<BaseComponentOption | GridComponentOption | LineSeriesOption>`
    - `PieChartOption = ComposeOption<BaseComponentOption | PieSeriesOption>`（注意：饼图不需要直角坐标系，甚至连 `GridComponentOption` 都不必放进去，误写 `xAxis` 都会被 TS 拦住！）
    - `AppChartOption = ComposeOption<BaseComponentOption | GridComponentOption | BarSeriesOption | LineSeriesOption | PieSeriesOption>`（整个注册中心支持的完整联合配置）

### 1.3 使用 Vue 3.5 + TS 泛型封装通用 `<BaseChart />`

回想前 4 关：我们在每个业务图表组件里都重复写了 `useTemplateRef`、`shallowRef`、`ResizeObserver` + `rAF`、`showLoading` / `hideLoading`、`setOption(..., { notMerge: true })`、事件监听与 `onBeforeUnmount` 销毁——这些全是与具体业务无关的**纯图表底座逻辑**！

**职责切分（高内聚、低耦合）**：

- **`<BaseChart />` 负责（纯技术底座）**：
  1. 维护 DOM 引用、ECharts 实例生命周期（`shallowRef` + `init` + `dispose` + 置空）；
  2. 内置 `ResizeObserver` + `rAF` 尺寸自适应（支持通过 `autoresize` 开关）；
  3. 响应 `props.option`、`props.loading`、`props.errorText` 的变化，自动驱动 `showLoading` / `hideLoading` / `setOption(option, { notMerge })`；
  4. 绑定 `'click'` 事件并向外 `emit('chartClick', event)`（带精确 `ECElementEvent` 类型）；
  5. 通过 `defineExpose` 暴露受控方法（如 `getInstance()`、`resize()`），绝不直接把可变内部引用甩给父组件乱改。
- **业务页面负责（纯数据与视觉配置）**：
  - 请求接口、管理业务状态、用 `computed<BarChartOption | null>(...)` / `computed<PieChartOption | null>(...)` / `computed<LineChartOption | null>(...)` 产出强类型 `option` 并喂给 `<BaseChart />`！

---

## 2. TypeScript 类型签名速查（Vue 3.5 泛型 SFC + ECharts 6.1）

### 2.1 `ComposeOption` 核心签名

```ts
// 摘自 echarts/core
import type {
  ComposeOption,
  ECElementEvent,
  ECharts,
  EChartsCoreOption,
  EChartsInitOpts,
  SetOptionOpts
} from 'echarts/core';

// 任意 ComposeOption<...> 的产出都满足 EChartsCoreOption 约束！
declare type ComposeOption<OptionUnion extends ComponentOption> = ...;
```

### 2.2 Vue 3.5 泛型组件语法与 Props / Emits / Expose 契约提示

```ts
// 在 BaseChart.vue 顶部声明泛型参数：
// <script setup lang="ts" generic="TOption extends EChartsCoreOption = AppChartOption">

// Props 类型契约参考（推荐使用 Vue 3.5 响应式 Props 解构赋默认值，避开 withDefaults + exactOptionalPropertyTypes 的边界冲突）
interface BaseChartProps<TOption extends EChartsCoreOption> {
  option: TOption | null;
  loading?: boolean;
  errorText?: string | null;
  notMerge?: boolean;
  autoresize?: boolean;
  initOpts?: EChartsInitOpts;
}

// Emits 类型契约参考
interface BaseChartEmits {
  chartClick: [event: ECElementEvent];
  ready: [instance: ECharts];
}

// Expose 类型契约参考
interface BaseChartExpose {
  getInstance: () => ECharts | null;
  resize: () => void;
}
```

> **`@tsconfig/strictest` 的 `exactOptionalPropertyTypes` 实战小贴士**：
> - 在 Vue 3.5 中，使用 `const { option, loading = false, errorText = null, notMerge = true, autoresize = true, initOpts } = defineProps<BaseChartProps<TOption>>()` 后：
> - 当父组件传入 `:option="barOption"`（类型为 `BarChartOption | null`）时，TS 会自动把泛型 `TOption` 推导为 `BarChartOption`；
> - 监听解构出来的 props 时记得传入 getter 函数（如 `watch(() => option, ...)`、`watch(() => [loading, errorText], ...)`），否则会丢失响应性！
> - 调用 `echarts.init(el, undefined, initOpts)` 时，注意 ECharts 6 的 `init(dom, theme, opts)` 第二个参数是 `theme?: string | object | null`，传 `undefined` 或 `null` 均可，但若 `initOpts` 本身是 `undefined` 且启用 `exactOptionalPropertyTypes`，直接透传第三个参数前需确认类型兼容（或按需传参）。

---

## 3. 配套后端接口契约（Stage 5）

- **接口地址**：`GET http://localhost:3000/api/charts/dashboard-summary?delay=400`
- **响应类型签名提示**（外层复用 `ApiResponse<T>`）：

```ts
interface StudyHourRecord {
  topic: string;
  hours: number;
}

interface StudyHoursData {
  title: string;
  unit: string;
  records: StudyHourRecord[];
}

interface ChannelShareItem {
  channel: string;
  value: number;
}

interface WeeklyTrendPoint {
  week: string;
  activeUsers: number;
  conversionRate: number; // 百分比数值，如 5.7 表示 5.7%
}

interface DashboardSummaryData {
  updatedAt: string;
  studyHours: StudyHoursData;
  channelShare: ChannelShareItem[];
  weeklyTrend: WeeklyTrendPoint[];
}
```

---

## 4. 官方文档查询路径

- **按需引入与 `ComposeOption`**：`文档 → 使用手册 → 在项目中引入 ECharts`（重点阅读“按需引入 ECharts 图表和组件”与“在 TypeScript 中按需引入”）
- **饼图 / 环形图配置**：`文档 → 配置项手册 → series-pie`（关注 `radius: ['42%', '70%']` 环形图、`avoidLabelOverlap`、`itemStyle.borderRadius`、`label`）
- **Vue 3.5 泛型组件**：Vue 官方文档 `TypeScript → 搭配组合式 API 使用 → 泛型组件` 与 `响应式 Props 解构`

---

## 5. 本阶段核心自检问题（写代码前先思考）

1. 如果在 `PieChartOption`（只组合了 `PieSeriesOption`，未包含 `GridComponentOption`）中强行写入 `xAxis: { type: 'category' }`，TypeScript 会报什么错？如果写入 `series: [{ type: 'bar' }]` 呢？
2. 为什么在 `<BaseChart />` 内部，`watch(() => option, ...)` 在父组件返回新 `computed` 对象时不需要开启 `deep: true`？
3. 如果父组件先传了 `loading = true`，数据返回后同时变成 `loading = false` 且 `option` 有值，`<BaseChart />` 里该如何协调 `showLoading` / `hideLoading` / `setOption` 的执行顺序，保证不会把加载圈或错误提示误盖掉？
4. 为什么 `<BaseChart />` 应该通过 `defineExpose({ getInstance, resize })` 暴露方法，而不是直接暴露内部可写的 `chart` ref？

---

## 6. 阶段总结与参考实现架构拆解

> ✅ **完成状态**：学习模式已按要求结束，Stage 5 参考实现已生成并通过 `npm run build:prod`（主应用 Vite 8 生产构建 + `vue-tsc --noEmit` + VitePress 文档构建）与 `eslint` 全量零报错校验，全程 **0 `any` / 0 `as` / 0 `!`**。

### 6.1 Stage 5 三层架构落地清单

| 层级 | 文件路径 | 核心职责与设计亮点 |
| --- | --- | --- |
| **注册与类型中心** | `src/lib/echarts.ts` | 严格只从 `echarts/core`、`echarts/charts`、`echarts/components`、`echarts/features`、`echarts/renderers` 按需引入；通过 `ComposeOption` 派生 `BarChartOption`、`LineChartOption`、`PieChartOption`（不含 `GridComponentOption`）与 `AppChartOption` |
| **泛型图表底座** | `src/components/BaseChart.vue` | 使用 Vue 3.5 `generic="TOption extends EChartsCoreOption = AppChartOption"` 与响应式 Props 解构；统一收口 `shallowRef`、`ResizeObserver` + `rAF`、`loading` / `errorText` / `option` 同步、`notMerge`、`'click'` 事件透传（`ECElementEvent`）、`onBeforeUnmount` 销毁闭环与 `defineExpose({ getInstance, resize })` |
| **业务看板页面** | `src/views/stage5/index.vue` | 接入 `GET /api/charts/dashboard-summary?delay=400`，演示 `unknown` + 逐层类型谓词守卫零 `any` 解析 JSON、`AbortController` 竞态取消与 `activeController === controller` 精准关闭 loading，并用 3 个独立 `computed` 驱动三张不同图型的 `<BaseChart />` |

### 6.2 关键架构避坑与构建实测观察

1. **全仓按需引入实测对比（`npm run build:prod` 真实数据）**
   - 优化前（Stage 1~4 残留全量 `from 'echarts'`）：`echarts` chunk 为 **`1,116.95 kB`**（gzip **`370.51 kB`**）；
   - 优化后（全仓统一收口至 `src/lib/echarts.ts`，并在 `eslint.config.ts` 中通过 `no-restricted-imports` 禁用全量 `'echarts'` 导入）：`echarts` chunk 降至 **`583.07 kB`**（gzip **`198.63 kB`**），**体积直降 47.8%**！
2. **连续刷新时 `finally` 关闭 loading 的微妙竞态**
   - 当用户快速连续点击两次「刷新看板数据」：请求 A 被 `abort()` 提前进入 `finally`，而请求 B 仍在路上。如果 `finally` 无条件执行 `isLoading.value = false`，会把请求 B 的加载动画提前关掉！
   - **解法**：在 `finally` 中判断 `if (activeController === controller) { isLoading.value = false; }`，只允许“当前最新请求”关闭 loading。
3. **公共请求与零 `any` 运行时守卫收口**
   - 全项目已收口至 `src/types/api.ts`、`src/types/charts.ts` 与 `src/utils/request.ts`（泛型客户端 `request` / `request.get` / `createRequest`，内置 `params` 序列化、`timeout` 超时、`RequestError` 与 `AbortSignal` 取消），以 `unknown` 切断 `response.json()` 的 `Promise<any>` 源头，并在 5 个阶段全面实现编译期 + 运行期双重零 `any` / 零 `as` / 零 `!` 校验。

---

## 7. 在线实时演示与同步源码

<DemoPreview
  stage="stage5"
  title="第五阶段 实时演示：按需引入与通用泛型图表三图型看板"
  api="GET /api/charts/dashboard-summary?delay=400"
/>

:::: details 点击展开查看最新源码（实时同步 src/lib + BaseChart + stage5）
::: code-group
<<< @/../src/lib/echarts.ts [src/lib/echarts.ts]
<<< @/../src/components/BaseChart.vue [src/components/BaseChart.vue]
<<< @/../src/views/stage5/index.vue [src/views/stage5/index.vue]
:::
::::

