<template>
  <section class="mx-auto max-w-5xl px-6 pb-12">
    <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div ref="chartRef" class="h-96 w-full"></div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { init } from '@/lib/echarts';
import type { BarChartOption, ECharts } from '@/lib/echarts';
import { isAbortError } from '@/types/api';
import { isStudyHoursData } from '@/types/charts';
import { request } from '@/utils/request';

const chartRef = useTemplateRef<HTMLDivElement>('chartRef');
const controller = new AbortController();
let chart: ECharts | null = null;

onMounted(async () => {
  const el = chartRef.value;
  if (!el) return;

  chart = init(el);
  chart.showLoading({ text: '数据加载中...' });

  try {
    const data = await request.get('/api/charts/study-hours', {
      params: { delay: 500 },
      isData: isStudyHoursData,
      signal: controller.signal,
    });
    if (!chart || chart.isDisposed()) return;

    const option: BarChartOption = {
      title: { text: data.title },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: {
        top: 64,
        right: 24,
        bottom: 32,
        left: 24,
        outerBoundsMode: 'auto',
        outerBoundsContain: 'all',
      },
      xAxis: {
        type: 'category',
        data: data.records.map((item) => item.topic),
      },
      yAxis: {
        type: 'value',
        name: data.unit,
      },
      series: [
        {
          name: '学习时长',
          type: 'bar',
          barMaxWidth: 44,
          itemStyle: { borderRadius: [6, 6, 0, 0] },
          data: data.records.map((item) => item.hours),
        },
      ],
    };

    chart.hideLoading();
    chart.setOption(option);
  } catch (error) {
    if (isAbortError(error)) return;
    if (chart && !chart.isDisposed()) {
      chart.showLoading({ text: '数据加载失败，请重试', showSpinner: false });
    }
  }
});

onBeforeUnmount(() => {
  controller.abort();
  if (chart && !chart.isDisposed()) {
    chart.dispose();
  }
  chart = null;
});
</script>
