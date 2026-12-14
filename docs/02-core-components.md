# 第二阶段：核心组件与样式定制

> **阶段目标**：突破“默认样式单柱图”，掌握直角坐标系布局（`grid`）、多系列与双 Y 轴协同（`legend` + `yAxis[]` + `series[]`），并攻克 ECharts + TypeScript 中最高频的难点——**`tooltip.formatter` 回调函数的联合类型收窄**。

---

## 1. 核心概念拆解

### 1.1 `grid`：直角坐标系绘图区的“相框边距”

`grid` 决定了 X 轴、Y 轴以及柱子/折线在画布中所占的矩形区域，核心定位属性来自 `BoxLayoutOptionMixin`：

- `top` / `right` / `bottom` / `left`：支持像素数值（如 `64`）或百分比字符串（如 `'12%'`）。
- **组件排布统筹原则**：`title`（标题）、`legend`（图例）和 `grid`（绘图区）默认共用同一块画布。如果 `title` 和 `legend` 都放在顶部，必须给 `grid.top` 留出足够空间，否则会出现标题、图例与 Y 轴单位文字重叠。
- **ECharts 6.1 重要变化（避开过时教程）**：
  - ECharts 5 时代常用的 `grid.containLabel: true` 在 **ECharts 6 中已标记为 `@deprecated`**。
  - ECharts 6 引入了更精确的防溢出机制：`outerBoundsMode`（默认 `'auto'`，可选 `'same'` / `'none'`）与 `outerBoundsContain`（默认 `'all'`，同时约束坐标轴刻度标签与坐标轴名称不超出画布边界）。

### 1.2 `legend` 与多系列联动机制

- **绑定纽带**：`legend` 并不是靠数组下标匹配系列，而是严格通过 **`series[i].name`** 进行关联！
  - 每个系列必须配置明确且唯一的 `name`；
  - 若省略 `legend.data`，ECharts 会自动从所有 `series` 的 `name` 中收集图例项；
  - 用户点击图例时，ECharts 自动隐藏/显示对应的 `series`。
- 常用外观与布局字段：`top` / `bottom` / `left` / `orient`（`'horizontal' | 'vertical'`）/ `icon` / `itemGap`。

### 1.3 多系列组合图（柱状图 + 折线图）与双 Y 轴

当同一张图需要同时呈现**不同量纲**的数据（例如「学习小时数（0~60 小时）」与「目标完成率（0~120%）」）：

1. **为什么不能共用单 Y 轴？** 两组指标单位不同，且当两组数值量级悬殊时，量级小的系列会被压扁在 X 轴底部失去可读性。
2. **双 Y 轴配置模型**：
   - `yAxis` 从单个对象改为**长度为 2 的对象数组**（索引 `0` 默认在左侧，索引 `1` 默认在右侧）；
   - 在每个 `series` 项上通过 **`yAxisIndex: 0`** 或 **`yAxisIndex: 1`** 显式绑定它所参照的 Y 轴；
   - 可通过 `axisLabel.formatter` 给刻度文字加上单位后缀（例如 `'{value}%'`）。
3. **常见视觉定制维度**：
   - 柱状图（`series-bar`）：`barWidth` / `barMaxWidth`、`barGap`、`itemStyle.borderRadius`（支持 4 元素数组 `[左上, 右上, 右下, 左下]` 实现仅顶部圆角）；
   - 折线图（`series-line`）：`smooth`（平滑曲线）、`symbol` / `symbolSize`（拐点形状与大小）、`lineStyle.width`。

---

## 2. TypeScript 类型深度解析：`tooltip.formatter`（本阶段核心考点）

### 2.1 ECharts 6.1 官方类型签名

摘自 `node_modules/echarts/types/dist/echarts.d.cts`：

```ts
// 顶层 tooltip.formatter 的 params 类型：永远是“单个 | 数组”的联合类型！
type TopLevelFormatterParams = CallbackDataParams | CallbackDataParams[];
// 导出别名：TooltipComponentFormatterCallbackParams

// 同步回调签名
interface TooltipFormatterCallback<T> {
  (params: T, asyncTicket: string): string | HTMLElement | HTMLElement[];
}

// 每个数据点在回调中携带的参数结构（节选高频字段）
interface CallbackDataParams {
  componentType: string;
  seriesType?: string;
  seriesIndex?: number;
  seriesName?: string;        // 注意：可选属性，类型为 string | undefined
  name: string;               // 当前类目名（如 "1月"）
  dataIndex: number;          // 当前数据项在原数组中的下标（极有用！可回查原始业务对象）
  value: OptionDataItem | OptionDataValue;
  color?: ZRColor;
  marker?: string;            // ECharts 内置生成的彩色圆点 HTML 片段，类型为 string | undefined
}

// 推荐用 import type 引入
import type {
  EChartsOption,
  TooltipComponentFormatterCallbackParams
} from 'echarts';
```

### 2.2 为什么 `formatter(params)` 一上手就报错？

| 触发方式 | 运行时 ECharts 实际传入的 `params` | TypeScript 静态推导出的 `params` 类型 |
| --- | --- | --- |
| `trigger: 'item'` | 单个 `CallbackDataParams` 对象 | `CallbackDataParams \| CallbackDataParams[]` |
| `trigger: 'axis'` | `CallbackDataParams[]` 数组 | `CallbackDataParams \| CallbackDataParams[]` |

> **关键认知**：TS 的类型系统**不会**根据你写的是 `trigger: 'axis'` 自动把 `params` 窄化成数组！因此直接写 `params.map(...)` 或 `params[0]` 会立刻触发编译报错。

### 2.3 零 `as` 收窄思路与 `@tsconfig/strictest` 联动防坑

1. **联合类型收窄**：
   - 使用内置类型守卫 **`Array.isArray(params)`** 将联合类型统一规整为 `CallbackDataParams[]`（例如：若是数组则直接使用，否则包成单元素数组）。
2. **`noUncheckedIndexedAccess: true` 严格数组下标检查**：
   - 即使收窄成 `CallbackDataParams[]`，读取 `list[0]` 时 TS 推导的类型依然是 **`CallbackDataParams | undefined`**（因为空数组取下标 0 是 `undefined`）。
   - 同理，利用 `first.dataIndex` 回查原始接口数据 `records[first.dataIndex]` 时，得到的也是 **`MonthlyPerformanceRecord | undefined`**。
   - **正确解法**：用 `if (!first) return ''` 或可选链 + 空值合并（`?.` / `??`）显式兜底，禁止使用 `!` 非空断言。
3. **可选字段与 `value` 类型处理**：
   - `item.marker` 和 `item.seriesName` 都是 `string | undefined`，拼接 HTML 时用 `?? ''` 兜底；
   - `item.value` 是联合类型（可能为 `number`、`string`、对象等），需先判断（例如 `typeof item.value === 'number'`）或安全转换后再格式化展示。
4. **避开旧版 JS 教程的坑**：
   - 网上很多 JS 教程爱写 `params[0].axisValueLabel`，但 ECharts 官方 TS 类型 `CallbackDataParams` 中**没有声明 `axisValueLabel`**，在严格 TS 下会报 `TS2339`。获取当前 X 轴类目名请直接使用标准的 **`first.name`**。

---

## 3. 配套后端接口契约（Stage 2）

- **接口地址**：`GET http://localhost:3000/api/charts/monthly-performance?year=2026`
  - 可选查询参数：`year=2025` 或 `year=2026`（默认 `2026`）；调试加载态可附加 `&delay=500`
- **响应类型签名提示**（外层复用 `ApiResponse<T>`）：

```ts
interface MonthlyPerformanceRecord {
  month: string;          // 如 "1月"
  plannedHours: number;   // 计划学习时长（小时）
  actualHours: number;    // 实际学习时长（小时）
  completionRate: number; // 完成率（百分比数值，如 110 代表 110%）
  highlight: string;      // 当月核心复盘亮点（用于在自定义 tooltip 底部展示）
}

interface MonthlyPerformanceData {
  year: number;
  title: string;
  records: MonthlyPerformanceRecord[];
}
```

---

## 4. 官方配置项查询路径

- **直角坐标系边距与边界**：`文档 → 配置项手册 → grid`（关注 `top`、`right`、`bottom`、`left`、`outerBoundsMode`、`outerBoundsContain`）
- **图例组件**：`文档 → 配置项手册 → legend`（关注 `top`、`left`、`icon`、`itemGap`）
- **双 Y 轴**：`文档 → 配置项手册 → yAxis`（关注数组配置、`name`、`min`、`max`、`axisLabel.formatter`、`splitLine`）
- **提示框与回调**：`文档 → 配置项手册 → tooltip`（关注 `trigger`、`axisPointer.type`、`formatter`）
- **柱状图 & 折线图样式**：`文档 → 配置项手册 → series-bar`（`barWidth`、`itemStyle.borderRadius`、`yAxisIndex`）与 `series-line`（`smooth`、`symbolSize`、`yAxisIndex`）

---

## 5. 本阶段核心自检问题（写代码前先思考）

1. 如果 `series` 中有一项忘记写 `name`，`legend` 和 `tooltip` 会出现什么现象？
2. 为什么在 `tooltip.formatter` 中，明明已经配置了 `trigger: 'axis'`，TS 依然不允许直接调用 `params.map(...)`？
3. 在开启 `noUncheckedIndexedAccess` 的项目里，拿到 `const list = Array.isArray(params) ? params : [params]` 后，为什么 `list[0].name` 依然会报红？
4. 在 `formatter` 里，除了直接显示每个系列的数值，如何通过 `dataIndex` 把后端返回、但并未画在坐标轴上的额外业务字段（如 `highlight`）展示到浮层里？

---

## 6. 通关复盘与避坑记录

> 🎉 **通关状态**：已通过 `vue-tsc --noEmit` 与 `eslint` 双零报错检验，全程 0 `any` / 0 `as` / 0 `!`，成功构建双 Y 轴三系列组合图与富文本 `tooltip.formatter`！

### 本阶段踩过的坑与核心收获

1. **双 Y 轴配置了却没生效（`yAxisIndex` 漏配）**
   - **踩坑**：`yAxis` 配了左右两条轴，但 `series` 里未声明 `yAxisIndex` 时，ECharts 会默认把所有系列全部挂到索引 `0`（左轴），导致右轴空转。
   - **解法**：柱状图显式绑定 `yAxisIndex: 0`，完成率折线显式绑定 `yAxisIndex: 1`。

2. **固定坐标轴上限截断超额数据（`max: 100` 陷阱）**
   - **踩坑**：给完成率右轴写死 `max: 100`，但真实业务中 2 月、4 月、6 月完成率均超过 `100%`（最高 `110%`），会导致折线顶点冲出绘图区被截断。
   - **收获**：除非业务明确封顶，否则优先交给 ECharts 自动计算刻度上限，同时用 `axisLabel.formatter: '{value}%'` 清晰呈现单位。

3. **`tooltip.formatter` 联合类型收窄与严格空值防线**
   - 成功使用 `Array.isArray(params)` 将 `CallbackDataParams | CallbackDataParams[]` 统一收窄为数组；
   - 借助 `const first = list[0]; if (!first) return ''` 和 `?? ''` 完美通过 `@tsconfig/strictest` 的 `noUncheckedIndexedAccess` 检查，并利用 `first.dataIndex` 回查原始 `records` 数组，把未画在坐标轴上的 `highlight` 亮点优雅展示在浮层底部。

4. **ECharts 6.1 布局升级与加载/错误状态协同**
   - 主动把已废弃的 `grid.containLabel: true` 升级为 ECharts 6 推荐的 `outerBoundsMode: "auto"` + `outerBoundsContain: "all"`；
   - 巧妙发现若把 `myChart.hideLoading()` 放在 `finally` 里，会把失败分支设置的错误提示立刻清掉，因此改为在成功拿到响应后再 `hideLoading()`，并在失败 / `catch` 分支用 `showLoading({ text: "...", showSpinner: false })` 展示友好提示。

### 留作进阶审美与工程习惯的小贴士

- **折线色与图例色一致性**：如果只给折线系列配 `lineStyle.color`，线条会变色但图例图标、拐点和 Tooltip 的 `marker` 圆点仍使用默认调色板色；同时指定该系列的 `itemStyle.color`（或顶层 `color` 调色板）即可让视觉完全统一。
- **公共类型抽取**：`ApiResponse<T>` 已在两个页面重复定义，下一阶段起可顺手抽到 `src/types/api.ts` 统一复用。

---

## 7. 在线实时演示与同步源码

<DemoPreview
  stage="stage2"
  title="第二阶段 实时演示：双纵轴月度学习计划与实际完成对比"
  api="GET /api/charts/monthly-performance?year=2026"
/>

::: details 点击展开查看最新源码（实时同步 src/views/stage2/index.vue）
<<< @/../src/views/stage2/index.vue
:::

