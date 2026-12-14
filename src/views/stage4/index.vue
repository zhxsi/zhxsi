<template>
  <section class="mx-auto max-w-6xl space-y-4 px-6 pb-12">
    <div
      class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-sm"
    >
      <div>
        <h1 class="text-lg font-bold text-stone-900">第四阶段：动态数据更新与点击下钻交互</h1>
        <p class="mt-0.5 text-xs text-stone-500">
          切换「本季度（2 系列）/ 本月（1 系列）」验证全量替换重绘；点击总览柱条可下钻查看子品类明细
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <div class="inline-flex rounded-lg border border-stone-200 bg-stone-100 p-1 text-sm">
          <button
            type="button"
            class="cursor-pointer rounded-md px-3 py-1.5 font-medium transition"
            :class="
              range === 'quarter'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            "
            :disabled="selectedCategory !== null"
            @click="range = 'quarter'"
          >
            本季度（2 系列）
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-md px-3 py-1.5 font-medium transition"
            :class="
              range === 'month'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            "
            :disabled="selectedCategory !== null"
            @click="range = 'month'"
          >
            本月（1 系列）
          </button>
        </div>

        <div class="inline-flex rounded-lg border border-stone-200 bg-stone-100 p-1 text-sm">
          <button
            type="button"
            class="cursor-pointer rounded-md px-3 py-1.5 font-medium transition"
            :class="
              metric === 'revenue'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            "
            :disabled="selectedCategory !== null"
            @click="metric = 'revenue'"
          >
            营收（万元）
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-md px-3 py-1.5 font-medium transition"
            :class="
              metric === 'orders'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            "
            :disabled="selectedCategory !== null"
            @click="metric = 'orders'"
          >
            订单量（单）
          </button>
        </div>
      </div>
    </div>

    <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <div class="flex items-center gap-2 text-stone-600">
          <span class="font-medium text-stone-900">当前视图：</span>
          <span v-if="selectedCategory === null">
            业务线总览（点击任意柱条可下钻查看子品类明细）
          </span>
          <span v-else class="font-semibold text-amber-700">
            业务线总览 / {{ selectedCategory.categoryName }}（下钻明细）
          </span>
        </div>

        <button
          v-if="selectedCategory !== null"
          type="button"
          class="cursor-pointer rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
          @click="selectedCategory = null"
        >
          ← 返回总览
        </button>
      </div>

      <SalesDrilldownChart
        :range="range"
        :metric="metric"
        :category-id="selectedCategory?.categoryId ?? null"
        @select-category="handleSelectCategory"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { SalesCategoryMeta, SalesMetric, SalesRange } from '@/types/charts';
import SalesDrilldownChart from './components/SalesDrilldownChart.vue';

const range = ref<SalesRange>('quarter');
const metric = ref<SalesMetric>('revenue');
const selectedCategory = ref<SalesCategoryMeta | null>(null);

function handleSelectCategory(payload: SalesCategoryMeta) {
  selectedCategory.value = payload;
}
</script>
