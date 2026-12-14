<template>
  <div ref="containerRef" class="h-full w-full"></div>
</template>

<script setup lang="ts" generic="TOption extends EChartsCoreOption = AppChartOption">
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue';
import { init } from '@/lib/echarts';
import type {
  AppChartOption,
  ECElementEvent,
  ECharts,
  EChartsCoreOption,
  EChartsInitOpts,
  ResizeOpts,
} from '@/lib/echarts';

const {
  option,
  loading = false,
  errorText = null,
  notMerge = true,
  autoresize = true,
  initOpts,
} = defineProps<{
  option: TOption | null;
  loading?: boolean;
  errorText?: string | null;
  notMerge?: boolean;
  autoresize?: boolean;
  initOpts?: EChartsInitOpts;
}>();

const emit = defineEmits<{
  chartClick: [event: ECElementEvent];
  ready: [instance: ECharts];
}>();

const containerRef = useTemplateRef<HTMLDivElement>('containerRef');
const chart = shallowRef<ECharts | null>(null);

let observer: ResizeObserver | null = null;
let rafId = 0;

function syncChartState() {
  const instance = chart.value;
  if (!instance || instance.isDisposed()) return;

  if (errorText) {
    instance.showLoading({ text: errorText, showSpinner: false });
    return;
  }

  if (loading) {
    instance.showLoading({ text: '数据加载中...' });
    return;
  }

  instance.hideLoading();

  if (option !== null) {
    instance.setOption(option, { notMerge });
  }
}

function handleSeriesClick(event: ECElementEvent) {
  if (event.componentType !== 'series') return;
  emit('chartClick', event);
}

function resize(opts?: ResizeOpts) {
  const instance = chart.value;
  if (!instance || instance.isDisposed()) return;
  instance.resize(opts);
}

function getInstance(): ECharts | null {
  const instance = chart.value;
  if (!instance || instance.isDisposed()) return null;
  return instance;
}

function setupResizeObserver(el: HTMLDivElement) {
  observer?.disconnect();
  observer = new ResizeObserver(([entry]) => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const { width = 0, height = 0 } = entry?.contentRect ?? {};
      if (width > 0 && height > 0) {
        resize({ width, height });
      }
    });
  });
  observer.observe(el);
}

watch(
  () => [option, loading, errorText, notMerge],
  () => {
    syncChartState();
  }
);

watch(
  () => autoresize,
  (enabled) => {
    const el = containerRef.value;
    if (!el) return;

    if (enabled) {
      setupResizeObserver(el);
    } else {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      observer = null;
    }
  }
);

onMounted(() => {
  const el = containerRef.value;
  if (!el) return;

  const instance = initOpts ? init(el, undefined, initOpts) : init(el);
  chart.value = instance;
  instance.on('click', 'series', handleSeriesClick);

  if (autoresize) {
    setupResizeObserver(el);
  }

  syncChartState();
  emit('ready', instance);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId);
  observer?.disconnect();
  observer = null;

  const instance = chart.value;
  if (instance && !instance.isDisposed()) {
    instance.dispose();
  }
  chart.value = null;
});

defineExpose({
  getInstance,
  resize,
});
</script>
