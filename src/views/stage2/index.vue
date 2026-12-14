<template>
  <section class="mx-auto max-w-5xl px-6 pb-12">
    <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div ref="chartRef" class="h-104 w-full"></div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { init } from '@/lib/echarts';
import type { AppChartOption, ECharts } from '@/lib/echarts';
import { isAbortError } from '@/types/api';
import { isMonthlyPerformanceData } from '@/types/charts';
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
    const data = await request.get('/api/charts/monthly-performance', {
      params: { year: 2026 },
      isData: isMonthlyPerformanceData,
      signal: controller.signal,
    });
    if (!chart || chart.isDisposed()) return;

    const option: AppChartOption = {
      title: { text: data.title },
      legend: {
        bottom: 8,
        left: 'center',
      },
      grid: {
        top: 72,
        right: 24,
        bottom: 48,
        left: 24,
        outerBoundsMode: 'auto',
        outerBoundsContain: 'all',
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params) => {
          const list = Array.isArray(params) ? params : [params];
          const first = list[0];
          if (!first) return '';

          const rows = list
            .map((item) => {
              const marker = item.marker ?? '';
              const name = item.seriesName ?? '';
              const unit = item.seriesType === 'line' || name === '完成率' ? '%' : '小时';
              const valueText =
                typeof item.value === 'number' || typeof item.value === 'string'
                  ? String(item.value)
                  : '-';
              return `${marker}${name}：<b>${valueText}${unit}</b>`;
            })
            .join('<br/>');

          const tip = data.records[first.dataIndex]?.highlight ?? '';
          const footer = tip ? `<hr style="margin:4px 0"/>💡 ${tip}` : '';
          return `<b>${first.name}</b><br/>${rows}${footer}`;
        },
      },
      xAxis: {
        type: 'category',
        data: data.records.map((item) => item.month),
      },
      yAxis: [
        { type: 'value', name: '小时' },
        {
          type: 'value',
          name: '完成率',
          splitLine: { show: false },
          axisLabel: { formatter: '{value}%' },
        },
      ],
      series: [
        {
          name: '计划时长',
          type: 'bar',
          yAxisIndex: 0,
          barMaxWidth: 28,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          data: data.records.map((item) => item.plannedHours),
        },
        {
          name: '实际时长',
          type: 'bar',
          yAxisIndex: 0,
          barMaxWidth: 28,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          data: data.records.map((item) => item.actualHours),
        },
        {
          name: '完成率',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbolSize: 10,
          itemStyle: { color: '#dc2626' },
          lineStyle: { color: '#dc2626', width: 2.5 },
          data: data.records.map((item) => item.completionRate),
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
