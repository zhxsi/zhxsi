<template>
  <div ref="chartRef" class="h-96 w-full rounded-xl border border-stone-200 bg-stone-50/40"></div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue';
import { init } from '@/lib/echarts';
import type { ECharts, LineChartOption } from '@/lib/echarts';
import { isAbortError } from '@/types/api';
import { isRealtimeMetricsData } from '@/types/charts';
import { request } from '@/utils/request';

const chartRef = useTemplateRef<HTMLDivElement>('chartRef');
const myChart = shallowRef<ECharts | null>(null);
const controller = new AbortController();

let rafId = 0;
let observer: ResizeObserver | null = null;

onMounted(async () => {
  const el = chartRef.value;
  if (!el) return;

  observer = new ResizeObserver(([entry]) => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const { width = 0, height = 0 } = entry?.contentRect ?? {};
      if (width > 0 && height > 0 && myChart.value && !myChart.value.isDisposed()) {
        myChart.value.resize({ width, height });
      }
    });
  });
  observer.observe(el);

  const instance = init(el);
  myChart.value = instance;
  instance.showLoading({ text: '数据加载中...' });

  try {
    const data = await request.get('/api/charts/realtime-metrics', {
      params: { points: 12, delay: 600 },
      isData: isRealtimeMetricsData,
      signal: controller.signal,
    });
    if (!myChart.value || myChart.value.isDisposed()) return;

    const option: LineChartOption = {
      title: { text: data.title },
      legend: { bottom: 8, left: 'center' },
      grid: {
        top: 72,
        right: 24,
        bottom: 45,
        left: 24,
        outerBoundsMode: 'auto',
        outerBoundsContain: 'all',
      },
      xAxis: {
        type: 'category',
        data: data.points.map((point) => point.timestamp),
      },
      yAxis: [
        { name: '使用率', type: 'value', axisLabel: { formatter: '{value}%' } },
        {
          name: '吞吐量',
          type: 'value',
          splitLine: { show: false },
          axisLabel: { formatter: '{value} 次/秒' },
        },
      ],
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          const list = Array.isArray(params) ? params : [params];
          const first = list[0];
          if (!first) return '';

          const rows = list
            .map((item) => {
              const marker = item.marker ?? '';
              const name = item.seriesName ?? '';
              const unit = name === '每秒请求数' ? ' 次/秒' : '%';
              const valueText =
                typeof item.value === 'number' || typeof item.value === 'string'
                  ? String(item.value)
                  : '-';
              return `${marker}${name}：<b>${valueText}${unit}</b>`;
            })
            .join('<br/>');

          return `<b>${first.name}</b><br/>${rows}`;
        },
      },
      series: [
        {
          name: 'CPU 使用率',
          type: 'line',
          yAxisIndex: 0,
          smooth: true,
          areaStyle: { opacity: 0.12 },
          data: data.points.map((point) => point.cpuUsage),
        },
        {
          name: '内存使用率',
          type: 'line',
          yAxisIndex: 0,
          smooth: true,
          areaStyle: { opacity: 0.12 },
          data: data.points.map((point) => point.memoryUsage),
        },
        {
          name: '每秒请求数',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          data: data.points.map((point) => point.qps),
        },
      ],
    };

    myChart.value.hideLoading();
    myChart.value.setOption(option);
  } catch (error) {
    if (isAbortError(error)) return;
    if (myChart.value && !myChart.value.isDisposed()) {
      myChart.value.showLoading({ text: '数据加载失败，请重试', showSpinner: false });
    }
  }
});

onBeforeUnmount(() => {
  controller.abort();
  cancelAnimationFrame(rafId);
  observer?.disconnect();
  observer = null;

  if (myChart.value && !myChart.value.isDisposed()) {
    myChart.value.dispose();
  }
  myChart.value = null;
});
</script>
