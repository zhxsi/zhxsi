<template>
  <div
    class="vp-raw vp-demo-root my-6 overflow-hidden rounded-xl border border-stone-300/80 bg-white shadow-sm"
  >
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-100/90 px-4 py-2.5 text-xs text-stone-700"
    >
      <div class="flex flex-wrap items-center gap-2">
        <span class="font-semibold text-stone-900">{{ title }}</span>
        <code
          v-if="api"
          class="rounded bg-stone-200/80 px-2 py-0.5 font-mono text-[11px] text-stone-700"
        >
          {{ api }}
        </code>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="cursor-pointer rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
          @click="reloadKey += 1"
        >
          重新挂载演示
        </button>
        <button
          type="button"
          class="cursor-pointer rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
          @click="isExpanded = !isExpanded"
        >
          {{ isExpanded ? '收起画布' : '展开画布' }}
        </button>
      </div>
    </div>

    <div
      v-if="isExpanded"
      class="vp-demo-stage overflow-x-auto bg-[#f8f2e8] p-4 text-stone-950"
    >
      <ClientOnly>
        <component :is="activeDemoComponent" :key="reloadKey" />
        <template #fallback>
          <div class="flex h-64 items-center justify-center text-sm text-stone-500">
            正在浏览器端初始化 ECharts 实时演示...
          </div>
        </template>
      </ClientOnly>
    </div>

    <div
      class="border-t border-stone-200 bg-stone-50 px-4 py-2 text-[11px] text-stone-500"
    >
      提示：实时图表通过 <code class="font-mono">/api</code> 代理访问配套 NestJS 后端（<code class="font-mono">127.0.0.1:3000</code>），请先在
      <code class="font-mono">E:\workspaces\study\nest</code> 运行
      <code class="font-mono">pnpm run start:dev</code>。
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { defineClientComponent } from 'vitepress';

type StageKey = 'stage1' | 'stage2' | 'stage3' | 'stage4' | 'stage5';

const { stage, title, api } = defineProps<{
  stage: StageKey;
  title: string;
  api?: string;
}>();

const demoRegistry = {
  stage1: defineClientComponent(() => import('@/views/stage1/index.vue')),
  stage2: defineClientComponent(() => import('@/views/stage2/index.vue')),
  stage3: defineClientComponent(() => import('@/views/stage3/index.vue')),
  stage4: defineClientComponent(() => import('@/views/stage4/index.vue')),
  stage5: defineClientComponent(() => import('@/views/stage5/index.vue')),
};

const reloadKey = ref(0);
const isExpanded = ref(true);

const activeDemoComponent = computed(() => demoRegistry[stage]);
</script>
