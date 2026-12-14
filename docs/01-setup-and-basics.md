# 第一阶段：环境搭建与最小闭环

> **阶段目标**：打通 Vue 3.5 + TypeScript（`@tsconfig/strictest`）+ ECharts 6 的最小渲染闭环，建立「DOM 时机 → 实例创建 → 声明式配置 → 类型安全收窄」的四步思维模型。

---

## 1. 核心概念拆解

### 1.1 DOM 挂载时机：为什么不能直接在 `<script setup>` 顶层初始化？

ECharts 本质上是一个**强依赖真实 DOM 节点**的可视化渲染引擎（底层基于 `zrender` 操作 Canvas 或 SVG）：

1. **`<script setup>` 同步执行阶段**：组件尚未挂载到页面，模板中的容器节点还不存在，模板引用值为 `null`。
2. **`onMounted` 生命周期阶段**：真实 DOM 已经插入文档流，此时才能安全获取目标 `HTMLDivElement` 并调用 `echarts.init`。

### 1.2 容器尺寸约束：为什么经常出现「代码没报错但图表空白」？

调用 `echarts.init(dom)` 时，ECharts 会立刻读取容器的渲染尺寸（`clientWidth` / `clientHeight`）来确定画布大小：

- 块级 `<div>` 默认宽度撑满父容器，但**默认高度为 `0`**（因为初始内容为空）。
- 若未在 CSS / Tailwind 中给容器显式指定高度（或明确指定 `opts.width` / `opts.height`），画布高度将为 `0px`，图表不可见且控制台会打印 `Can't get DOM width or height` 警告。

### 1.3 最小柱状图的声明式心智模型

ECharts 的核心思想是**配置驱动（Option-Driven）**：你不需要手动操作画笔去画矩形，而是通过一份结构化配置对象声明「坐标系 + 组件 + 数据系列」：

| 顶层配置键 | 角色职责 | 基础柱状图常用核心字段（语义说明） |
| --- | --- | --- |
| `title` | 图表标题组件 | 主标题文案 `text`、副标题 `subtext`、定位 `left` / `top` |
| `xAxis` | 直角坐标系 X 轴 | 轴类型 `type`（柱状图通常为类目轴 `'category'`）、类目刻度集合 `data` |
| `yAxis` | 直角坐标系 Y 轴 | 轴类型 `type`（通常为数值轴 `'value'`）、坐标轴名称 `name` |
| `series` | 数据系列数组 | 系列类型 `type`（柱状图为 `'bar'`）、系列名称 `name`、数值集合 `data`、柱条宽度 `barWidth` |

> **数据建模好习惯**：业务中原始数据往往是对象数组（每项同时包含名称与数值），建议先用自定义 TS `interface` 建模，再派生出 `xAxis.data` 与 `series[i].data`，避免手动维护两份可能错位的裸数组。

---

## 2. TypeScript 类型体系与签名速查（基于 ECharts 6.1）

### 2.1 核心入口与实例类型签名

摘自 `node_modules/echarts/types/dist/echarts.d.cts`：

```ts
// 初始化函数签名
declare function init(
  dom?: HTMLElement | null,
  theme?: string | object | null,
  opts?: EChartsInitOpts
): EChartsType;

// 初始化可选参数
type EChartsInitOpts = {
  locale?: string | LocaleOption;
  renderer?: 'canvas' | 'svg';
  devicePixelRatio?: number;
  useDirtyRect?: boolean;
  useCoarsePointer?: boolean;
  pointerSize?: number;
  ssr?: boolean;
  width?: number | string;
  height?: number | string;
};

// 实例类型（ECharts 是 EChartsType 的导出别名，二者等价）
export type { ECharts, EChartsType, EChartsOption, EChartsInitOpts };
```

> **细节洞察**：`init` 的第一个参数在类型签名上允许 `null | undefined`，这仅仅是为了兼容服务端渲染（`ssr: true`）场景。**在浏览器端渲染时，如果传入 `null` 运行时会异常**，因此仍必须在调用前主动收窄非空！

### 2.2 `EChartsOption` 的结构关系

```ts
// EChartsOption 汇总了所有组件与系列的联合类型
interface EChartsOption extends ECBasicOption {
  title?: TitleOption | TitleOption[];
  xAxis?: XAXisOption | XAXisOption[];
  yAxis?: YAXisOption | YAXisOption[];
  series?: SeriesOption | SeriesOption[];
  // ...其余组件配置
}
```

其中 `SeriesOption` 是所有已注册系列类型（`BarSeriesOption | LineSeriesOption | PieSeriesOption | ...`）组成的**可辨识联合类型（Discriminated Union）**，判别字段是 `type`：

- 当你在 `series` 的某个元素中写 `type: 'bar'` 时，TS 会将该对象收窄为 `BarSeriesOption`，此时 IDE 会精准提示柱状图专属属性（如 `barWidth`、`barMaxWidth`、`showBackground`）。

### 2.3 两大高频 TS 陷阱（结合 `@tsconfig/strictest`）

1. **字面量类型拓宽（Type Widening）**：
   - 如果声明配置对象时**没有**显式标注 `: EChartsOption`（或使用 `satisfies EChartsOption`），TS 会把 `{ type: 'bar' }` 中的 `'bar'` 推导为宽泛的 `string`。
   - 当后续传给 `setOption(...)` 时，TS 会报错：`Type 'string' is not assignable to type '"bar" | "line" | ...'`。
   - **解法**：在声明配置变量时直接给出类型约束（`: EChartsOption` 或 `satisfies EChartsOption`），触发上下文类型推断（Contextual Typing）。
2. **`@tsconfig/strictest` 专属防线**：
   - **`strictNullChecks`**：Vue 3.5 的 `useTemplateRef<HTMLDivElement>(key)` 或 `ref<HTMLDivElement | null>(null)` 的 `.value` 类型均包含 `null`，必须通过条件判断（类型守卫）收窄为 `HTMLDivElement`，严禁用 `!` 或 `as` 强行跳过。
   - **`exactOptionalPropertyTypes: true`**：可选属性（如 `name?: string`）不能显式赋值为 `undefined`；不需要该属性时应直接省略。
   - **`noUnusedLocals: true`**：导入了未使用的变量/类型或声明了未使用的实例变量，都会导致 `vue-tsc --noEmit` 报错。
   - **`import type` 规范**：纯类型引入（如 `EChartsOption`、`ECharts`）推荐使用 `import type { ... } from "echarts"`，清晰区分运行时值与编译期类型。

---

## 3. 配套后端接口契约（Stage 1）

- **接口地址**：`GET http://localhost:3000/api/charts/study-hours`（可结合项目环境变量 `import.meta.env.VITE_BASE_URL`）
- **响应类型签名提示**（不含业务请求代码，建议在前端独立定义对应接口并做运行时校验或类型收窄）：

```ts
interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

interface StudyHourRecord {
  topic: string;
  hours: number;
}

interface StudyHoursData {
  title: string;
  unit: string;
  records: StudyHourRecord[];
}
```

> **类型安全思考**：`await res.json()` 在 TypeScript 标准库中的返回类型是 `Promise<any>`。如何在**不使用 `any` 和 `as` 断言**的前提下，安全地把接口 JSON 变成 `StudyHoursData`？（提示：思考 `unknown` + 类型守卫函数 `isStudyHoursResponse(payload: unknown): payload is ApiResponse<StudyHoursData>`！）

---

## 4. 官方配置项与 API 查询路径

建议养成直接查阅 ECharts 官方文档的习惯（中文官网：`https://echarts.apache.org/zh/`）：

- **初始化与实例方法**：`文档 → API → echarts.init`、`echartsInstance.setOption`
- **标题配置**：`文档 → 配置项手册 → title`（关注 `text`、`left`、`textStyle`）
- **X / Y 轴配置**：`文档 → 配置项手册 → xAxis` / `yAxis`（关注 `type`、`name`、`data`）
- **柱状图系列配置**：`文档 → 配置项手册 → series-bar`（关注 `type`、`name`、`data`、`barWidth`、`itemStyle.borderRadius`）

---

## 5. 本阶段核心自检问题（写代码前先思考）

1. 在 Vue 3.5 中，`useTemplateRef<HTMLDivElement>('...')` 与传统 `ref<HTMLDivElement | null>(null)` 在模板绑定和类型推导上有什么异同？
2. 为什么即使写了 `onMounted`，TypeScript 依然认为模板引用的 `.value` 可能是 `null`？
3. 在 `option` 对象上使用 `: EChartsOption` 与 `satisfies EChartsOption` 有什么区别？
4. 如果改为从后端异步拉取数据，组件在请求返回前就已经被卸载怎么办？以及如何在不依赖 `as` 的情况下收窄 `response.json()` 的返回值？

---

## 6. 通关复盘与避坑记录

> 🎉 **通关状态**：已通过 `vue-tsc --noEmit` 与 `eslint` 双零报错检验，成功跑通「Vue 3.5 + TS 严格模式 + NestJS 真实接口 + ECharts 6 基础柱状图」最小闭环！

### 本阶段踩过的坑与核心收获

1. **`<script setup>` 漏写 `lang="ts"` 的“假绿灯”陷阱**
   - **现象**：首次执行 `vue-tsc --noEmit` 居然零报错，误以为没有类型问题。
   - **根因**：未加 `lang="ts"` 时，Vue 编译器把脚本块当纯 JS 跳过检查，导致 `@tsconfig/strictest` 完全未生效。
   - **解法**：所有 Vue TS 组件必须显式声明 `<script setup lang="ts">`。

2. **DOM 模板引用泛型选错 & 非空收窄**
   - **踩坑**：IDE 自动补全曾误选 `HTMLDListElement`（`<dl>`），后修正为 `HTMLDivElement`（`<div>`）。
   - **收获**：掌握了 `useTemplateRef<HTMLDivElement>(...)` + `if (el !== null)` 类型守卫，不用 `!` 和 `as` 也能安全传入 `echarts.init`。

3. **泛型接口 `ApiResponse<T>` 的“两层套娃”与连锁报错排查**
   - **踩坑**：先后遇到 `Property 'data' does not exist on type 'StudyHoursData'`（把外层信封标成了内层数据）和 `TS2314: Generic type 'ApiResponse<T>' requires 1 type argument(s)`（忘记填泛型尖括号参数），并引发 `.map(item => ...)` 的 `TS7006` 连锁报错。
   - **核心领悟**：`.map(item => item.topic)` 本身无需手标参数类型——只要上游数据正确标注为 `ApiResponse<StudyHoursData>`，TS 会沿数据流自动推导 `item` 为 `StudyHourRecord`。

4. **`const option: echarts.EChartsOption` 的真正意义**
   - `myChart.setOption(option)` 的入口签名非常宽松（`ECBasicOption`），不加显式 `EChartsOption` 约束时拼错配置字段也不会报错。显式加上类型锁后，既能防字面量拓宽，又能获得完整的官方配置自动补全。

5. **现代工程规范细节**
   - 将嵌套双 `await (await fetch(...)).json()` 拆分为独立步骤，补齐 `response.ok` 判断与 `try / catch` 异常捕获；
   - 统一以 `const` 替代 `var` / 无必要的 `let`；
   - 移除未安装 `sass` 依赖却声明的 `lang="scss"`。

### 留给后续阶段继续打磨的伏笔

- **纯类型导入分离**：逐步养成用 `import type { EChartsOption } from 'echarts'` 替代命名空间引用，为 Stage 5 按需引入铺路。
- **零 `any` 运行时响应校验**：`response.json()` 返回 `Promise<any>`，后续在 Stage 4 动态数据阶段将重点实践 `unknown` + 自定义类型守卫与 `code === 0` 校验。
- **样式定制与页面状态 UI**：柱条圆角/宽度定制与页面级 loading / error 提示将在 Stage 2 直接落地强化。

---

## 7. 在线实时演示与同步源码

<DemoPreview
  stage="stage1"
  title="第一阶段 实时演示：本周学习时长基础柱状图"
  api="GET /api/charts/study-hours"
/>

::: details 点击展开查看最新源码（实时同步 src/views/stage1/index.vue）
<<< @/../src/views/stage1/index.vue
:::

