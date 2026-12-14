<template>
  <div ref="chartRef" class="h-104 w-full rounded-xl border border-stone-200 bg-stone-50/40"></div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue';
import { init } from '@/lib/echarts';
import type { AppChartOption, ECElementEvent, ECharts } from '@/lib/echarts';
import { isAbortError } from '@/types/api';
import {
  isSalesDrilldownData,
  isSalesOverviewData,
} from '@/types/charts';
import type {
  SalesCategoryMeta,
  SalesDrilldownData,
  SalesMetric,
  SalesOverviewData,
  SalesRange,
} from '@/types/charts';
import { request } from '@/utils/request';

interface ChartSeries {
  id: string;
  name: string;
  unit: string;
  type: 'bar' | 'line';
  values: number[];
}

interface NormalizedData {
  title: string;
  xLabels: string[];
  categories: SalesCategoryMeta[];
  series: ChartSeries[];
}

const props = defineProps<{
  range: SalesRange;
  metric: SalesMetric;
  categoryId: string | null;
}>();

const emit = defineEmits<{
  selectCategory: [payload: SalesCategoryMeta];
}>();

const chartRef = useTemplateRef<HTMLDivElement>('chartRef');
const chart = shallowRef<ECharts | null>(null);

let categoriesCache: SalesCategoryMeta[] = [];
let controller: AbortController | null = null;
let observer: ResizeObserver | null = null;
let rafId = 0;

function normalizeData(
  data: SalesOverviewData | SalesDrilldownData,
  metric: SalesMetric
): NormalizedData {
  if ('series' in data) {
    return {
      title: data.title,
      xLabels: data.categories.map((c) => c.categoryName),
      categories: data.categories,
      series: data.series.map((s) => ({ ...s, type: 'bar' })),
    };
  }

  const isRevenue = metric === 'revenue';
  const metricName = isRevenue ? '营收' : '订单量';

  return {
    title: `${data.categoryName} - 细分${metricName}分布`,
    xLabels: data.items.map((item) => item.subCategory),
    categories: [],
    series: [
      {
        id: `drilldown-${metric}`,
        name: metricName,
        unit: isRevenue ? data.unit : '单',
        type: 'bar',
        values: data.items.map((item) => item[metric]),
      },
      {
        id: 'drilldown-growth',
        name: '增长率',
        unit: '%',
        type: 'line',
        values: data.items.map((item) => item.growthRate),
      },
    ],
  };
}

function createOption(data: NormalizedData): AppChartOption {
  const units = [...new Set(data.series.map((s) => s.unit))];
  const unitMap = new Map(data.series.map((s) => [s.name, s.unit]));
  const isOverview = data.categories.length > 0;

  return {
    title: { text: data.title },
    legend: { bottom: 8, left: 'center' },
    grid: {
      top: 75,
      right: 24,
      bottom: 45,
      left: 24,
      outerBoundsMode: 'auto',
      outerBoundsContain: 'all',
    },
    xAxis: { type: 'category', data: data.xLabels },
    yAxis: units.map((unit, i) => ({
      type: 'value',
      name: unit,
      splitLine: { show: i === 0 },
      axisLabel: { formatter: `{value}${unit}` },
    })),
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const list = Array.isArray(params) ? params : [params];
        const first = list[0];
        if (!first) return '';

        const rows = list.map((p) => {
          const marker = p.marker ?? '';
          const name = p.seriesName ?? '';
          const unit = p.seriesName ? (unitMap.get(p.seriesName) ?? '') : '';
          const valueText =
            typeof p.value === 'number' || typeof p.value === 'string'
              ? String(p.value)
              : '-';
          return `${marker}${name}：<b>${valueText}${unit}</b>`;
        });
        return [`<b>${first.name}</b>`, ...rows].join('<br/>');
      },
    },
    series: data.series.map((s) => {
      const yAxisIndex = Math.max(0, units.indexOf(s.unit));

      if (s.type === 'line') {
        return {
          id: s.id,
          name: s.name,
          type: 'line',
          smooth: true,
          yAxisIndex,
          data: s.values,
        };
      }

      return {
        id: s.id,
        name: s.name,
        type: 'bar',
        barMaxWidth: 40,
        cursor: isOverview ? 'pointer' : 'default',
        itemStyle: { borderRadius: [4, 4, 0, 0] },
        yAxisIndex,
        data: s.values,
      };
    }),
  };
}

async function render() {
  if (!chart.value || chart.value.isDisposed()) return;

  controller?.abort();
  const currentController = new AbortController();
  controller = currentController;

  const metricSnapshot = props.metric;
  const categoryIdSnapshot = props.categoryId;
  const rangeSnapshot = props.range;

  chart.value.showLoading({ text: '加载中...' });

  try {
    const data: SalesOverviewData | SalesDrilldownData =
      categoryIdSnapshot === null
        ? await request.get('/api/charts/sales-overview', {
            params: { range: rangeSnapshot, metric: metricSnapshot, delay: 350 },
            isData: isSalesOverviewData,
            signal: currentController.signal,
          })
        : await request.get(`/api/charts/sales-drilldown/${categoryIdSnapshot}`, {
            params: { delay: 350 },
            isData: isSalesDrilldownData,
            signal: currentController.signal,
          });

    if (!chart.value || chart.value.isDisposed() || currentController.signal.aborted) {
      return;
    }

    const normalized = normalizeData(data, metricSnapshot);
    categoriesCache = normalized.categories;

    chart.value.hideLoading();
    chart.value.setOption(createOption(normalized), { notMerge: true });
  } catch (error) {
    if (isAbortError(error)) return;
    if (chart.value && !chart.value.isDisposed()) {
      chart.value.showLoading({ text: '数据加载失败，请重试', showSpinner: false });
    }
  }
}

watch(() => [props.range, props.metric, props.categoryId], render);

onMounted(() => {
  const el = chartRef.value;
  if (!el) return;

  observer = new ResizeObserver(([entry]) => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const { width = 0, height = 0 } = entry?.contentRect ?? {};
      if (width > 0 && height > 0 && chart.value && !chart.value.isDisposed()) {
        chart.value.resize({ width, height });
      }
    });
  });
  observer.observe(el);

  const instance = init(el);
  chart.value = instance;

  instance.on('click', 'series', (p: ECElementEvent) => {
    if (p.componentType !== 'series' || props.categoryId !== null) return;
    const target = categoriesCache[p.dataIndex];
    if (target) {
      emit('selectCategory', target);
    }
  });

  void render();
});

onBeforeUnmount(() => {
  controller?.abort();
  controller = null;
  cancelAnimationFrame(rafId);
  observer?.disconnect();
  observer = null;

  if (chart.value && !chart.value.isDisposed()) {
    chart.value.dispose();
  }
  chart.value = null;
});
</script>
