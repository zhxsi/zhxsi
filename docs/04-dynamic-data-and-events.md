# 第四阶段：动态数据与事件交互

> **阶段目标**：从“静态挂载渲染一次”进阶到“多维动态切换 + 点击图表下钻交互”——吃透 `setOption` 的合并策略（默认合并 vs `notMerge` vs `replaceMerge`）、高频切换时的请求竞态取消，以及 `ECElementEvent` 的安全类型收窄与事件解绑。

---

## 1. 核心概念拆解

### 1.1 `setOption` 合并策略：为什么切换维度后会出现“幽灵旧柱子”？

ECharts 实例初始化后，在组件存活期间**不需要每次换数据都 `dispose()` 重建**，只需复用同一个实例重复调用 `chart.setOption(nextOption, opts)`。

但默认情况下（`notMerge: false`），ECharts 采用**按数组下标增量合并**策略：

| 策略参数 | 行为机制 | 典型表现与适用场景 |
| --- | --- | --- |
| 默认（`{ notMerge: false }`） | 新旧配置深度合并；`series` 数组按索引覆盖，**多出来的旧索引会被保留** | **经典踩坑**：从 2 个系列（如「季度模式：线上 + 内训」）切到 1 个系列（如「月度模式：本月合计」）时，旧的第 2 个系列会**残留**在图上变成“幽灵柱子”！ |
| **`{ notMerge: true }`** | 彻底丢弃旧配置，完全以本次 `option` 重绘 | **切换视图 / 下钻 / 维度变化首选**：保证系列数量变化、单双轴切换时绝对干净无残留 |
| `{ replaceMerge: ['series'] }` | 仅对指定顶层组件（如 `'series'`）全量替换，其余组件平滑保留 | 当只想彻底替换 `series` 又希望保留用户当前的 `legend` 选中或 `dataZoom` 缩放状态时非常实用 |

> **关键原则**：复用实例 + `setOption(option, { notMerge: true })`，既能彻底清理残留系列，又能保留过渡动画和实例上下文，远比暴力 `dispose()` + `init()` 优雅！

### 1.2 动态切换时的多请求竞态（`AbortController` 进阶用法）

Stage 3 中一个组件只发一次请求；但在 Stage 4 中，用户可能连续快速点击「季度 → 月度 → 订单 → 点击某根柱子下钻」：

- 如果请求 A（慢，600ms）先发出，请求 B（快，200ms）后发出：
  - 请求 B 先返回渲染出正确画面；
  - 400ms 后请求 A 姗姗来迟，直接把旧数据覆盖到了新画面上（**数据错乱 / 竞态覆盖**）！
- **正确治理模式**：
  - 将 `activeController: AbortController | null = null` 维护为组件级变量；
  - **每次发起新请求前**，先 `activeController?.abort()` 掐断上一条尚未完成的请求，再创建新的 `new AbortController()`；
  - 在 `onBeforeUnmount` 中同样调用 `activeController?.abort()` 兜底清理。

### 1.3 点击事件与下钻交互（`chart.on` / `chart.off`）

ECharts 实例内置事件系统，支持直接监听图形元素点击事件：

- **绑定方式**：
  - `chart.on('click', handler)`：监听画布上所有带交互的元素点击（包含系列图形、坐标轴、图例等）；
  - `chart.on('click', 'series', handler)`（带 `query` 过滤）：仅在点击**数据系列图形**（如柱条、折线点、饼图扇区）时触发。
- **防重复绑定与清理**：
  - 事件绑定应在 `init` 后只绑定一次（不要放在每次 `setOption` 的请求函数里，否则切 5 次筛选项就会触发 5 次重复回调！）；
  - 若需动态更换监听函数，使用 `chart.off('click', handler)` 解绑（组件销毁调 `dispose()` 时会自动解绑全部事件）。
- **下钻交互的数据流闭环**：
  1. 总览态渲染 4 个业务线柱状图（记住当前 `categories` 元数据数组，含 `categoryId` 与 `categoryName`）；
  2. 用户点击某根柱子 → 触发 `'click'` 回调 → 校验处于总览态且点击目标是系列柱条 → 通过 `params.dataIndex` 定位到对应 `categoryId` 与 `categoryName`；
  3. 通知父组件进入下钻态（显示面包屑与「返回总览」按钮）→ 请求 `GET /api/charts/sales-drilldown/:categoryId` → 以 `{ notMerge: true }` 重绘子品类明细图（例如柱状图展示营收/订单 + 折线右轴展示增长率 `growthRate%`）；
  4. 点击「返回总览」→ 回到总览接口并用 `{ notMerge: true }` 还原总览图！

---

## 2. TypeScript 类型深度解析：`ECElementEvent` 与 `SetOptionOpts`（ECharts 6.1）

### 2.1 官方类型签名速查

摘自 `node_modules/echarts/types/dist/echarts.d.cts`：

```ts
// setOption 第二参数配置项
interface SetOptionOpts {
  notMerge?: boolean;
  lazyUpdate?: boolean;
  silent?: boolean;
  replaceMerge?: GlobalModelSetOptionOpts['replaceMerge'];
  transition?: SetOptionTransitionOpt;
}

// 鼠标元素事件回调参数（继承自 CallbackDataParams）
interface ECElementEvent extends ECEventData, CallbackDataParams {
  type: ZRElementEventName; // 如 'click' | 'mouseover' | ...
  event?: ElementEvent;
  // 继承自 CallbackDataParams 的常用字段：
  // componentType: string;    // 点击系列图形时为 'series'
  // seriesType?: string;      // 如 'bar' | 'line'
  // seriesName?: string;
  // name: string;             // 类目名称（如 "数据可视化"）
  // dataIndex: number;        // 点击项在数据数组中的下标
  // data: OptionDataItem;     // 原始数据项（极宽泛的联合类型！）
  // value: OptionDataItem | OptionDataValue;
}

// 推荐用 import type 引入
import type {
  ECharts,
  EChartsOption,
  ECElementEvent,
  SetOptionOpts
} from 'echarts';
```

### 2.2 `ECElementEvent` 类型收窄的两种工程姿势（零 `as`！）

当用户在总览柱状图上点击某根柱子，我们需要拿到后端约定的 **`categoryId`**（如 `'dataviz'`）去请求下钻接口。如何以 100% 类型安全的方式拿到 `categoryId`？

- **姿势 A（推荐：通过 `params.dataIndex` 回查强类型业务数组）**：
  1. 先收窄事件来源：`if (params.componentType !== 'series') return;`
  2. 用 `params.dataIndex` 回查缓存的 `SalesCategoryMeta[]`：`const category = currentCategories[params.dataIndex]`；
  3. 受 `@tsconfig/strictest` 的 `noUncheckedIndexedAccess` 保护，`category` 类型为 `SalesCategoryMeta | undefined`；
  4. 写一句 `if (!category) return;`，之后直接安全读取 `category.categoryId` 与 `category.categoryName`！
- **姿势 B（如果把业务字段附加进 ECharts 的 `series.data` 项对象中）**：
  - ECharts 回调里 `params.data` 的静态类型是宽泛的 `OptionDataItem`（可能是数字、数组、日期或普通对象），**严禁**写 `(params.data as MyItem).categoryId`！
  - 必须编写自定义类型守卫（`typeof data === 'object' && data !== null && 'categoryId' in data && typeof data.categoryId === 'string'`）收窄后才能读取。

---

## 3. 配套后端接口契约（Stage 4）

### 接口 A：销售总览（支持动态切换维度与指标）
- **地址**：`GET http://localhost:3000/api/charts/sales-overview?range=quarter&metric=revenue&delay=350`
  - `range`: `'quarter'`（返回 **2 条**系列）| `'month'`（返回 **1 条**系列）—— 刻意制造系列数量变化，专用于验证 `notMerge: true`！
  - `metric`: `'revenue'`（万元）| `'orders'`（单）
- **响应类型签名提示**（外层复用 `ApiResponse<T>`）：

```ts
type SalesRange = 'quarter' | 'month';
type SalesMetric = 'revenue' | 'orders';

interface SalesCategoryMeta {
  categoryId: string;
  categoryName: string;
}

interface SalesSeriesItem {
  id: string;
  name: string;
  unit: string;
  values: number[];
}

interface SalesOverviewData {
  range: SalesRange;
  metric: SalesMetric;
  title: string;
  categories: SalesCategoryMeta[];
  series: SalesSeriesItem[];
}
```

### 接口 B：业务线下钻明细
- **地址**：`GET http://localhost:3000/api/charts/sales-drilldown/:categoryId?delay=350`
  - 可用 `categoryId`：`frontend` / `backend` / `dataviz` / `devops`（非法 ID 返回 `404`）
- **响应类型签名提示**：

```ts
interface SalesDrilldownItem {
  subCategory: string;
  revenue: number;
  orders: number;
  growthRate: number; // 同比增长率 (%)
}

interface SalesDrilldownData {
  categoryId: string;
  categoryName: string;
  unit: string;
  items: SalesDrilldownItem[];
}
```

---

## 4. 官方配置项与 API 查询路径

- **合并策略**：`文档 → API → echartsInstance.setOption`（重点阅读 `notMerge` 与 `replaceMerge` 说明）
- **事件系统**：`文档 → API → echartsInstance.on` / `echartsInstance.off`、`文档 → API → events → 鼠标事件`
- **交互手势反馈**：`文档 → 配置项手册 → series-bar → cursor`（总览可点击时设为 `'pointer'`，下钻明细不可再点击时设为 `'default'`）

---

## 5. 本阶段核心自检问题（写代码前先思考）

1. 如果在「季度（2 系列）」切换到「月度（1 系列）」时故意把 `{ notMerge: true }` 删掉，页面上会出现什么视觉 Bug？（强烈建议先亲眼试一次再补上！）
2. 如果把 `chart.on('click', ...)` 写在了每次 `watch` 触发的拉取函数内部，切几次筛选按钮后再点击柱子会发生什么？
3. 当图表已经处于**下钻明细视图**时，用户再次点击柱子会发生什么？该如何防止在明细视图重复触发下钻？
4. 如果用户快速连续点击「季度 → 月度 → 营收 → 订单」，怎么保证先发后至的慢请求不会覆盖最新状态？

---

## 6. 通关复盘与避坑记录

> 🎉 **通关状态**：已通过 `vue-tsc --noEmit` 与 `eslint` 双零报错检验，全程 **0 `any` / 0 `as` / 0 `!`**，成功实现数据归一化层（`normalizeData`）、`notMerge: true` 多系列无残留切换、高频请求竞态中止与 `ECElementEvent` 精准点击下钻！

### 本阶段踩过的坑与核心收获

1. **红线复发与“零 `!` / 零 `as`”的肌肉记忆重塑**
   - **踩坑**：初版在 `catch` 中误用了 `(e as Error).name`，并在 `unitMap.get(p.seriesName!)`、`list[0]!.name`、`chartRef.value!`、`categoriesCache[p.dataIndex]!` 等 5 处使用了非空断言 `!`。
   - **核心技巧（为什么重复写下标无法收窄？）**：`if (arr[i]) { use(arr[i]) }` 在开启 `noUncheckedIndexedAccess` 时第二次 `arr[i]` 依然被视为可能 `undefined`。只需提取为局部常量 `const target = arr[i]; if (target) { use(target); }`，就能在不写任何 `!` 的前提下完美收窄。

2. **`ECElementEvent` 精确事件过滤与防误触**
   - 通过 `import type { ECElementEvent } from 'echarts'` 显式约束事件回调参数，并结合 `instance.on('click', 'series', ...)` + `p.componentType !== 'series' || props.categoryId !== null` 双重守卫，既保证仅在总览态点击柱条才触发下钻，又防止下钻明细页重复触发下钻。

3. **数据抽象与系列分支的优雅设计**
   - 利用 `'series' in data` 类型守卫将总览与下钻两套异构响应归一化为统一的 `NormalizedData`，并按 `s.type === 'line'` / `'bar'` 分支独立构造系列配置：既避免了柱状图专属属性（`barMaxWidth`、`cursor`）混入折线图，又实现了总览可点击小手光标（`cursor: 'pointer'`）与下钻默认光标（`'default'`）的清晰交互区分。

4. **全链路竞态防线闭环**
   - 每次 `render()` 开始先 `controller?.abort()` 掐断旧请求再建新 `AbortController`；
   - 在最后一次 `await res.json()` 之后检查 `if (!chart.value || chart.value.isDisposed()) return`；
   - 在 `catch`、`rAF` 回调和 `onBeforeUnmount` 中统一执行 `isDisposed()` 守卫并在销毁后置空 `chart.value = null`。

### 顺手沉淀的一条高阶工程小习惯

- **异步快照思维**：在 `render()` 发起 `fetch` 前把当前 `props.metric` 存成局部常量 `const currentMetric = props.metric`，即使未来去掉 `abort`，也能确保 `await` 回来做 `normalizeData` 时使用的 `metric` 与发出请求时的 URL 参数严格一致。

---

## 7. 在线实时演示与同步源码

<DemoPreview
  stage="stage4"
  title="第四阶段 实时演示：多维切换与点击下钻"
  api="GET /api/charts/sales-overview & sales-drilldown/:categoryId"
/>

:::: details 点击展开查看最新源码（实时同步 src/views/stage4/）
::: code-group
<<< @/../src/views/stage4/components/SalesDrilldownChart.vue [SalesDrilldownChart.vue]
<<< @/../src/views/stage4/index.vue [stage4/index.vue]
:::
::::

