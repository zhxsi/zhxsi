<template>
  <section class="mx-auto max-w-6xl px-6 pb-12">
    <div class="flex gap-4">
      <aside
        class="shrink-0 overflow-hidden rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition-all duration-300"
        :class="isSidebarCollapsed ? 'w-16' : 'w-64'"
      >
        <div class="flex items-center justify-between">
          <span v-if="!isSidebarCollapsed" class="text-sm font-semibold text-stone-800">
            监控面板导航
          </span>
          <span v-else class="mx-auto text-sm font-semibold text-stone-500">栏</span>
        </div>

        <ul v-if="!isSidebarCollapsed" class="mt-4 space-y-2 text-sm text-stone-600">
          <li class="rounded-lg bg-stone-100 px-3 py-2 font-medium text-stone-900">
            实时系统负载
          </li>
          <li class="rounded-lg px-3 py-2 text-stone-400">节点健康度（示例）</li>
          <li class="rounded-lg px-3 py-2 text-stone-400">接口延迟分布（示例）</li>
        </ul>
      </aside>

      <main class="min-w-0 flex-1 space-y-4">
        <div
          class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-sm"
        >
          <div>
            <h1 class="text-lg font-bold text-stone-900">第三阶段：生命周期与容器自适应测试台</h1>
            <p class="mt-0.5 text-xs text-stone-500">
              折叠侧边栏可测试容器尺寸自适应；加载中快速切换挂载与销毁可测试请求中止与实例回收
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-stone-300 bg-stone-50 px-3.5 py-2 text-sm font-medium text-stone-800 transition hover:bg-stone-100"
              @click="isSidebarCollapsed = !isSidebarCollapsed"
            >
              {{ isSidebarCollapsed ? '展开侧边栏' : '折叠侧边栏' }}
            </button>

            <button
              type="button"
              class="cursor-pointer rounded-lg px-3.5 py-2 text-sm font-medium text-white transition"
              :class="
                isChartMounted
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-stone-900 hover:bg-stone-800'
              "
              @click="isChartMounted = !isChartMounted"
            >
              {{ isChartMounted ? '销毁图表组件' : '重新挂载图表' }}
            </button>
          </div>
        </div>

        <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div class="mb-3 flex items-center justify-between text-xs text-stone-500">
            <span>侧边栏状态：{{ isSidebarCollapsed ? '已折叠（窄栏）' : '已展开（宽栏）' }}</span>
            <span>图表组件状态：{{ isChartMounted ? '已挂载' : '已卸载' }}</span>
          </div>

          <MetricsChart v-if="isChartMounted" />

          <div
            v-else
            class="flex h-96 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 text-sm text-stone-500"
          >
            图表组件已卸载，点击右上角「重新挂载图表」可再次触发初始化与请求
          </div>
        </div>
      </main>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import MetricsChart from './components/MetricsChart.vue';

const isSidebarCollapsed = ref(false);
const isChartMounted = ref(true);
</script>
