<template>
  <section class="mx-auto max-w-6xl space-y-5 px-6 pb-12">
    <div
      class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-sm"
    >
      <div>
        <h1 class="text-lg font-bold text-stone-900">
          第五阶段：按需引入与通用泛型图表综合看板
        </h1>
        <p class="mt-0.5 text-xs text-stone-500">
          三张不同图型（柱状图 / 环形饼图 / 双轴折线图）共享同一个通用泛型图表底座，并在编译期按图型严格校验配置
        </p>
      </div>

      <div class="flex items-center gap-3">
        <span class="text-xs text-stone-500">更新时间：{{ updatedAtText }}</span>
        <button
          type="button"
          class="cursor-pointer rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="isLoading"
          @click="handleRefresh"
        >
          {{ isLoading ? '刷新中...' : '刷新看板数据' }}
        </button>
      </div>
    </div>

    <div
      class="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900"
    >
      最近点击回显（验证通用图表组件点击事件透传）：
      <span class="font-semibold">{{ lastClickSummary }}</span>
    </div>

    <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <article class="min-w-0 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 class="mb-3 text-sm font-semibold text-stone-800">
          模块一：本周学习时长（柱状图）
        </h2>
        <div class="h-80 w-full">
          <BaseChart
            :option="barOption"
            :loading="isLoading"
            :error-text="errorMessage"
            @chart-click="(event) => handleChartClick('本周学习时长', event)"
          />
        </div>
      </article>

      <article class="min-w-0 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 class="mb-3 text-sm font-semibold text-stone-800">
          模块二：流量渠道占比（环形饼图）
        </h2>
        <div class="h-80 w-full">
          <BaseChart
            :option="pieOption"
            :loading="isLoading"
            :error-text="errorMessage"
            @chart-click="(event) => handleChartClick('流量渠道占比', event)"
          />
        </div>
      </article>
    </div>

    <article class="min-w-0 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 class="mb-3 text-sm font-semibold text-stone-800">
        模块三：周活跃用户与转化率趋势（双轴折线图）
      </h2>
      <div class="h-88 w-full">
        <BaseChart
          :option="lineOption"
          :loading="isLoading"
          :error-text="errorMessage"
          @chart-click="(event) => handleChartClick('周活跃与转化趋势', event)"
        />
      </div>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import BaseChart from '@/components/BaseChart.vue';
import type {
  BarChartOption,
  ECElementEvent,
  LineChartOption,
  PieChartOption,
} from '@/lib/echarts';
import { isAbortError } from '@/types/api';
import { isDashboardSummaryData } from '@/types/charts';
import type { DashboardSummaryData } from '@/types/charts';
import { request } from '@/utils/request';

const summary = ref<DashboardSummaryData | null>(null);
const isLoading = ref(false);
const errorMessage = ref<string | null>(null);
const lastClickSummary = ref('暂无点击（点击任意图表数据项后在此显示）');

let activeController: AbortController | null = null;

const updatedAtText = computed(() => {
  if (!summary.value) return '未加载';
  const date = new Date(summary.value.updatedAt);
  return Number.isNaN(date.getTime()) ? summary.value.updatedAt : date.toLocaleString('zh-CN');
});

const barOption = computed<BarChartOption | null>(() => {
  const studyHours = summary.value?.studyHours;
  if (!studyHours) return null;

  return {
    title: {
      text: studyHours.title,
      left: 'left',
      textStyle: { fontSize: 14 },
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    grid: {
      top: 56,
      right: 20,
      bottom: 24,
      left: 20,
      outerBoundsMode: 'auto',
      outerBoundsContain: 'all',
    },
    xAxis: {
      type: 'category',
      data: studyHours.records.map((item) => item.topic),
    },
    yAxis: {
      type: 'value',
      name: studyHours.unit,
    },
    series: [
      {
        name: '学习时长',
        type: 'bar',
        barMaxWidth: 32,
        cursor: 'pointer',
        itemStyle: {
          borderRadius: [6, 6, 0, 0],
          color: '#292524',
        },
        data: studyHours.records.map((item) => item.hours),
      },
    ],
  };
});

const pieOption = computed<PieChartOption | null>(() => {
  const channels = summary.value?.channelShare;
  if (!channels) return null;

  return {
    tooltip: {
      trigger: 'item',
      formatter: '{b}：{c} ({d}%)',
    },
    legend: {
      bottom: 4,
      left: 'center',
    },
    series: [
      {
        name: '流量渠道',
        type: 'pie',
        radius: ['42%', '70%'],
        center: ['50%', '45%'],
        avoidLabelOverlap: true,
        cursor: 'pointer',
        itemStyle: {
          borderRadius: 6,
          borderColor: '#ffffff',
          borderWidth: 2,
        },
        label: {
          formatter: '{b} {d}%',
        },
        data: channels.map((item) => ({
          name: item.channel,
          value: item.value,
        })),
      },
    ],
  };
});

const lineOption = computed<LineChartOption | null>(() => {
  const trend = summary.value?.weeklyTrend;
  if (!trend) return null;

  return {
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const list = Array.isArray(params) ? params : [params];
        const first = list[0];
        if (!first) return '';

        const rows = list.map((item) => {
          const marker = item.marker ?? '';
          const seriesName = item.seriesName ?? '';
          const unit = seriesName === '转化率' ? '%' : ' 人';
          const displayValue =
            typeof item.value === 'number' || typeof item.value === 'string'
              ? String(item.value)
              : '-';
          return `${marker}${seriesName}：<b>${displayValue}${unit}</b>`;
        });

        return [`<b>${first.name}</b>`, ...rows].join('<br/>');
      },
    },
    legend: {
      bottom: 4,
      left: 'center',
    },
    grid: {
      top: 52,
      right: 24,
      bottom: 42,
      left: 24,
      outerBoundsMode: 'auto',
      outerBoundsContain: 'all',
    },
    xAxis: {
      type: 'category',
      data: trend.map((point) => point.week),
    },
    yAxis: [
      {
        type: 'value',
        name: '活跃用户',
        axisLabel: { formatter: '{value}人' },
      },
      {
        type: 'value',
        name: '转化率',
        splitLine: { show: false },
        axisLabel: { formatter: '{value}%' },
      },
    ],
    series: [
      {
        name: '周活跃用户',
        type: 'line',
        yAxisIndex: 0,
        smooth: true,
        symbolSize: 8,
        cursor: 'pointer',
        itemStyle: { color: '#2563eb' },
        lineStyle: { width: 3 },
        areaStyle: { opacity: 0.12 },
        data: trend.map((point) => point.activeUsers),
      },
      {
        name: '转化率',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbolSize: 8,
        cursor: 'pointer',
        itemStyle: { color: '#d97706' },
        lineStyle: { width: 3 },
        data: trend.map((point) => point.conversionRate),
      },
    ],
  };
});

async function fetchDashboard() {
  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;

  isLoading.value = true;
  errorMessage.value = null;

  try {
    const data = await request.get('/api/charts/dashboard-summary', {
      params: { delay: 400 },
      isData: isDashboardSummaryData,
      signal: controller.signal,
    });
    if (controller.signal.aborted) return;

    summary.value = data;
  } catch (error) {
    if (isAbortError(error)) return;
    errorMessage.value = '看板数据加载失败，请确认后端服务已启动后重试';
  } finally {
    if (activeController === controller) {
      isLoading.value = false;
    }
  }
}

function handleRefresh() {
  void fetchDashboard();
}

function handleChartClick(moduleName: string, event: ECElementEvent) {
  const seriesLabel = event.seriesName ? `[${event.seriesName}] ` : '';
  const valueText =
    typeof event.value === 'number' || typeof event.value === 'string'
      ? String(event.value)
      : JSON.stringify(event.value);
  lastClickSummary.value = `${moduleName} → ${seriesLabel}${event.name}：${valueText}`;
}

onMounted(() => {
  void fetchDashboard();
});

onBeforeUnmount(() => {
  activeController?.abort();
  activeController = null;
});
</script>
