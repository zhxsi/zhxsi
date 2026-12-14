# 第三阶段：生命周期、响应式与内存安全

> **阶段目标**：跨越“能画出来”到“生产级稳定运行”的分水岭——理解 Vue 3 响应式代理与 ECharts 实例的冲突根源，掌握容器级 `ResizeObserver` 自适应，并建立包含 `dispose()` 与 `AbortController` 在内的零内存泄漏销毁闭环。

---

## 1. 核心概念拆解

### 1.1 为什么绝对不能用 Vue 的深度响应式代理存储 ECharts 实例？

在 Vue 3 中，用 `ref(value)` 或 `reactive(obj)` 存放对象时，Vue 会通过 ES6 `Proxy` 对该对象及其**所有嵌套属性**进行递归代理拦截。

但 ECharts 实例属于**重型第三方类实例**（内部持有 `zrender` 场景树、私有成员 `_zr` / `_model` / `_dom` 以及强依赖原始 `this` 的底层方法）：

| 存储方式 | Vue 是否递归代理内部属性 | 后果与适用场景 |
| --- | --- | --- |
| `ref<ECharts \| null>(null)` | ❌ **会深度 Proxy** | **踩坑重灾区**：常出现 Tooltip 不显示、点击图例失灵、内部方法 `this` 指向异常、以及 Vue 对海量渲染节点做无谓依赖收集导致性能暴跌 |
| `shallowRef<ECharts \| null>(null)` | ✅ **仅浅层追踪 `.value` 替换** | **官方推荐**：需要响应“实例是否已创建/销毁”或跨组合式函数传递时首选 |
| 普通变量 `let chart: ECharts \| null = null` | ✅ **完全不代理** | **轻量推荐**：组件内部私用、不需要触发模板重绘时最简洁高效 |
| `markRaw(echarts.init(...))` | ✅ **显式豁免代理** | 当实例必须挂在某个 `reactive` 容器对象上时用于兜底豁免 |

### 1.2 为什么 `window.resize` 不够，必须用 `ResizeObserver`？

- **`window.addEventListener('resize', ...)` 的盲区**：它只监听**浏览器整个视口**尺寸变化。在真实中后台与大屏场景里，侧边栏折叠/展开、拖拽分栏、Tab 显隐切换都会改变图表容器宽度，但 `window` 尺寸丝毫未变——图表会出现横向溢出或大片留白。
- **浏览器原生 `ResizeObserver`**：直接盯住**目标 DOM 容器本身**的内容盒尺寸变化，无论窗口缩放还是布局折叠都能精准感知。
- **两个生产级防抖/防崩细节**：
  1. **合帧 / 防抖**：侧边栏带 CSS 过渡动画（例如 `transition-all duration-300`）时，300ms 内容器尺寸会连续触发几十次回调。用 `requestAnimationFrame` 合帧（或防抖）再调用 `chart.resize(...)`，既丝滑又不卡顿主线程；组件卸载时务必取消挂起的帧/定时器（`cancelAnimationFrame` / `clearTimeout`）。
  2. **0 尺寸保护**：若容器因样式折叠或 `display: none` 瞬时宽高变为 `0`，跳过本次 `resize()`，避免画布尺寸塌缩。
  3. **Flex 布局关键 CSS 坑**：当图表容器放在 `flex` 子项中时，记得给伸缩主区域加上 **`min-w-0`**（Tailwind），否则 Flex 子项默认 `min-width: auto` 会被内部 `<canvas>` 撑死，导致容器**能放大但缩不回去**！

### 1.3 内存安全与异步竞态治理：完整销毁清单

ECharts 实例会在内部绑定大量鼠标/触控事件、维护 `zrender` 渲染循环和 Canvas 位图缓存。Vue 移除 DOM 节点**不会**自动销毁 ECharts 实例——路由反复切换或 `v-if` 反复开关时，旧实例会持续驻留内存造成泄漏。

**在 `onBeforeUnmount` 中必须完成的 4 步清理闭环**：

1. **中止在途异步请求**：调用 `abortController.abort()`，防止组件已卸载后慢接口才返回并尝试操作已销毁的实例；
2. **清理挂起调度**：取消未执行的 `requestAnimationFrame`（或 `setTimeout`）句柄；
3. **断开 DOM 尺寸观察器**：调用 `resizeObserver.disconnect()` 并置空引用；
4. **销毁图表实例**：判断 `!chart.isDisposed()` 后调用 `chart.dispose()`，并将实例引用置为 `null`。

> **异步竞态防线**：
> - 将 `abortController.signal` 传给 `fetch(url, { signal })`；
> - 当用户快速卸载组件中止请求时，`fetch` 会抛出 `name === 'AbortError'` 的异常——这属于正常清理，在 `catch (error: unknown)` 中通过类型守卫识别后直接静默返回，不要误报“数据加载失败”；
> - 在 `await` 恢复执行后、调用 `setOption` 前，再次确认实例存在且 `!chart.isDisposed()`。

---

## 2. TypeScript 类型签名速查（ECharts 6.1 + Web API）

### 2.1 ECharts 生命周期与缩放签名

摘自 `node_modules/echarts/types/dist/echarts.d.cts`：

```ts
interface ResizeOpts {
  width?: number | 'auto';
  height?: number | 'auto';
  animation?: AnimationOption;
  silent?: boolean;
}

interface EChartsType {
  resize(opts?: ResizeOpts): void;
  dispose(): void;
  isDisposed(): boolean;
  clear(): void;
}

// 辅助查询：检测某个 DOM 上是否已有未销毁实例（避免重复 init 警告）
declare function getInstanceByDom(dom: HTMLElement): EChartsType | undefined;

import type { ECharts, EChartsOption, ResizeOpts } from 'echarts';
```

### 2.2 浏览器原生 `ResizeObserver` 与 `catch (error: unknown)` 收窄

```ts
// ResizeObserver 构造签名（DOM lib 内置）
interface ResizeObserverCallback {
  (entries: ResizeObserverEntry[], observer: ResizeObserver): void;
}

// @tsconfig/strictest 开启了 useUnknownInCatchVariables：
// catch (error) 中的 error 类型自动为 unknown！
// 严禁写 (error as Error).name，需使用 instanceof 收窄：
//   error instanceof DOMException && error.name === 'AbortError'
//   或 error instanceof Error && error.name === 'AbortError'
```

> **Vue 3.5 `shallowRef` 类型签名**：
> `import { shallowRef } from 'vue';` → `shallowRef<ECharts | null>(null)`，返回的 `ShallowRef<ECharts | null>` 读写时仍通过 `.value`，但内部实例保持原始对象不被 Proxy 包装。

---

## 3. 配套后端接口契约（Stage 3）

- **接口地址**：`GET http://localhost:3000/api/charts/realtime-metrics?points=12&delay=600`
  - 可选参数：`points=1~16`（默认 `12`），`delay=0~2000`（建议测试竞态时带 `delay=600` 或 `1200`）
- **响应类型签名提示**（外层复用 `ApiResponse<T>`，推荐抽至 `src/types/api.ts`）：

```ts
interface MetricPoint {
  timestamp: string;   // 如 "09:00"
  cpuUsage: number;    // CPU 使用率 (%)
  memoryUsage: number; // 内存使用率 (%)
  qps: number;         // 接口吞吐量 (req/s)
}

interface RealtimeMetricsData {
  title: string;
  points: MetricPoint[];
}
```

---

## 4. 官方文档与 Web API 查询路径

- **ECharts 实例生命周期**：`文档 → API → echartsInstance.resize`、`echartsInstance.dispose`、`echartsInstance.isDisposed`、`echarts.getInstanceByDom`
- **Vue 3 浅层响应式**：Vue 官方文档 `API → 响应式进阶 → shallowRef / markRaw`
- **MDN Web API**：`ResizeObserver`、`ResizeObserverEntry.contentRect`、`AbortController`、`requestAnimationFrame`

---

## 5. 本阶段核心自检问题（写代码前先思考）

1. 如果把图表容器放在 Flex 布局右侧（`flex-1`）却忘记加 `min-w-0`，折叠侧边栏后再重新展开时会出现什么现象？
2. 为什么在 `onMounted` 里先 `echarts.init`，然后去 `await fetch(...)`，如果在请求返回前组件就被 `v-if="false"` 销毁了，不写竞态保护会发生什么报错？
3. 在 `catch (error)` 中，为什么本项目的 TS 不允许直接写 `error.name === 'AbortError'`？不用 `as` 该怎么合法收窄？
4. 为什么推荐用 `shallowRef<ECharts | null>(null)` 或普通变量，而不是 `ref<ECharts | null>(null)`？

---

## 6. 通关复盘与避坑记录

> 🎉 **通关状态**：已通过 `vue-tsc --noEmit` 与 `eslint` 双零报错检验，全程 0 `any` / 0 `as` / 0 `!`，成功搭建包含浅层响应式实例、容器级 `ResizeObserver` 合帧自适应、`AbortController` 竞态防线与完整 `dispose()` 清理的生产级监控组件！

### 本阶段踩过的坑与核心收获

1. **`isDisposed()` 布尔逻辑反转 & 检查时机误区**
   - **踩坑**：曾把 `if (myChart.value && myChart.value.isDisposed())` 放在 `fetch` 之前——一方面 `isDisposed()` 为 `true` 表示“已销毁”（刚 `init` 完的新实例一定为 `false`，导致永远进不去 `if` 卡死在 loading）；另一方面，同步 `init` 后立刻检查没有意义，真正的危险窗口在每次异步 `await` 暂停之后。
   - **收获**：牢记**“每次 `await` 恢复执行后、调用实例方法前”**才是检查 `!chart || chart.isDisposed()` 的黄金时机（尤其不要漏掉 `await response.json()` 这一步异步之后的检查）。

2. **`dispose()` 之后忘记置空引用的连锁竞态**
   - **踩坑**：早期在 `onBeforeUnmount` 只调了 `myChart.value.dispose()` 而没写 `myChart.value = null`，导致 `controller.abort()` 跳进 `catch` 时 `myChart.value !== null` 依然成立，险些对已销毁实例调用 `showLoading()`。
   - **收获**：销毁闭环四连击缺一不可：`abort()` → `cancelAnimationFrame()` → `observer.disconnect()` → `dispose()` + **`myChart.value = null`**。

3. **`catch (error)` 过度拦截吞掉真实网络错误**
   - **踩坑**：在收窄 `unknown` 类型的 `error` 时，曾只写了 `if (error instanceof Error) return`，把断网 `TypeError`、解析 `SyntaxError` 等所有错误一并静默吞掉，导致失败提示永远不会出现。
   - **收获**：必须组合精确条件 `(error instanceof DOMException || error instanceof Error) && error.name === 'AbortError'`，只放行主动取消，真实异常照常提示用户。

4. **核心工程能力落地**
   - 熟练使用 `const myChart = shallowRef<ECharts | null>(null)` 避开 Vue 深度 Proxy；
   - 使用 `ResizeObserver` + `cancelAnimationFrame` / `requestAnimationFrame` + `width > 0 && height > 0` 保护，配合 Flex 右侧主区 `min-w-0` 实现侧边栏平滑折叠自适应；
   - 保持 `onBeforeMount` 等无用导入零残留，顺利通过严苛模式静态体检。

---

## 7. 在线实时演示与同步源码

<DemoPreview
  stage="stage3"
  title="第三阶段 实时演示：可折叠侧边栏与销毁竞态测试台"
  api="GET /api/charts/realtime-metrics?points=12&delay=600"
/>

:::: details 点击展开查看最新源码（实时同步 src/views/stage3/）
::: code-group
<<< @/../src/views/stage3/components/MetricsChart.vue [MetricsChart.vue]
<<< @/../src/views/stage3/index.vue [stage3/index.vue]
:::
::::

