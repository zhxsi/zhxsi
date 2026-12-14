import type { ApiResponse } from '@/types/api';
import type {
  ChannelShareItem,
  DashboardSummaryData,
  MetricPoint,
  MonthlyPerformanceData,
  MonthlyPerformanceRecord,
  RealtimeMetricsData,
  SalesCategoryMeta,
  SalesDrilldownData,
  SalesMetric,
  SalesOverviewData,
  SalesRange,
  SalesSeriesItem,
  StudyHoursData,
  WeeklyTrendPoint,
} from '@/types/charts';

const STUDY_HOURS: StudyHoursData = {
  title: '本周学习时长统计',
  unit: '小时',
  records: [
    { topic: 'HTML/CSS', hours: 3 },
    { topic: 'TypeScript', hours: 8 },
    { topic: 'Vue 3', hours: 6 },
    { topic: 'Vite', hours: 4 },
    { topic: 'ECharts', hours: 5 },
  ],
};

const MONTHLY_PERFORMANCE: Record<number, MonthlyPerformanceRecord[]> = {
  2025: [
    { month: '1月', plannedHours: 40, actualHours: 36, completionRate: 90, highlight: '完成 TS 类型体操基础' },
    { month: '2月', plannedHours: 38, actualHours: 35, completionRate: 92.1, highlight: '梳理 Vue 3 响应式源码' },
    { month: '3月', plannedHours: 45, actualHours: 48, completionRate: 106.7, highlight: '完成首个组件库脚手架' },
    { month: '4月', plannedHours: 42, actualHours: 39, completionRate: 92.9, highlight: '接入 Vite 构建优化' },
    { month: '5月', plannedHours: 46, actualHours: 44, completionRate: 95.7, highlight: '落地前端单测体系' },
    { month: '6月', plannedHours: 50, actualHours: 52, completionRate: 104, highlight: '完成上半年复盘项目' },
  ],
  2026: [
    { month: '1月', plannedHours: 45, actualHours: 42, completionRate: 93.3, highlight: '升级 TypeScript 严格模式' },
    { month: '2月', plannedHours: 40, actualHours: 44, completionRate: 110, highlight: '攻克 ECharts 配置与类型收窄' },
    { month: '3月', plannedHours: 48, actualHours: 46, completionRate: 95.8, highlight: '实现响应式大屏与内存治理' },
    { month: '4月', plannedHours: 50, actualHours: 54, completionRate: 108, highlight: '打通图表点击下钻与动态更新' },
    { month: '5月', plannedHours: 52, actualHours: 49, completionRate: 94.2, highlight: '完成按需引入与泛型图表封装' },
    { month: '6月', plannedHours: 55, actualHours: 58, completionRate: 105.5, highlight: '上线全栈可视化监控看板' },
  ],
};

const REALTIME_METRICS: MetricPoint[] = [
  { timestamp: '09:00', cpuUsage: 28, memoryUsage: 52, qps: 420 },
  { timestamp: '09:30', cpuUsage: 34, memoryUsage: 54, qps: 510 },
  { timestamp: '10:00', cpuUsage: 49, memoryUsage: 58, qps: 760 },
  { timestamp: '10:30', cpuUsage: 62, memoryUsage: 63, qps: 980 },
  { timestamp: '11:00', cpuUsage: 57, memoryUsage: 61, qps: 890 },
  { timestamp: '11:30', cpuUsage: 44, memoryUsage: 59, qps: 670 },
  { timestamp: '12:00', cpuUsage: 36, memoryUsage: 56, qps: 530 },
  { timestamp: '12:30', cpuUsage: 31, memoryUsage: 55, qps: 460 },
  { timestamp: '13:00', cpuUsage: 42, memoryUsage: 58, qps: 640 },
  { timestamp: '13:30', cpuUsage: 58, memoryUsage: 64, qps: 910 },
  { timestamp: '14:00', cpuUsage: 71, memoryUsage: 69, qps: 1180 },
  { timestamp: '14:30', cpuUsage: 65, memoryUsage: 67, qps: 1040 },
  { timestamp: '15:00', cpuUsage: 53, memoryUsage: 63, qps: 850 },
  { timestamp: '15:30', cpuUsage: 48, memoryUsage: 61, qps: 780 },
  { timestamp: '16:00', cpuUsage: 60, memoryUsage: 65, qps: 960 },
  { timestamp: '16:30', cpuUsage: 52, memoryUsage: 62, qps: 810 },
];

const SALES_CATEGORIES: SalesCategoryMeta[] = [
  { categoryId: 'frontend', categoryName: '前端工程' },
  { categoryId: 'backend', categoryName: '后端架构' },
  { categoryId: 'dataviz', categoryName: '数据可视化' },
  { categoryId: 'devops', categoryName: '云原生部署' },
];

const SALES_SERIES: Record<SalesRange, Record<SalesMetric, SalesSeriesItem[]>> = {
  quarter: {
    revenue: [
      { id: 'online-revenue', name: '线上课程营收', unit: '万元', values: [128, 156, 112, 94] },
      { id: 'enterprise-revenue', name: '企业内训营收', unit: '万元', values: [86, 104, 74, 68] },
    ],
    orders: [
      { id: 'online-orders', name: '线上课程订单', unit: '单', values: [640, 720, 510, 430] },
      { id: 'enterprise-orders', name: '企业内训订单', unit: '单', values: [38, 45, 31, 27] },
    ],
  },
  month: {
    revenue: [
      { id: 'monthly-revenue', name: '本月总营收', unit: '万元', values: [72, 88, 63, 55] },
    ],
    orders: [
      { id: 'monthly-orders', name: '本月总订单', unit: '单', values: [230, 265, 185, 152] },
    ],
  },
};

const SALES_DRILLDOWN: Record<string, SalesDrilldownData> = {
  frontend: {
    categoryId: 'frontend',
    categoryName: '前端工程',
    unit: '万元',
    items: [
      { subCategory: 'Vue 3 实战', revenue: 82, orders: 310, growthRate: 18.4 },
      { subCategory: 'TypeScript 类型架构', revenue: 74, orders: 265, growthRate: 24.2 },
      { subCategory: 'Vite 工程化', revenue: 58, orders: 190, growthRate: 12.6 },
    ],
  },
  backend: {
    categoryId: 'backend',
    categoryName: '后端架构',
    unit: '万元',
    items: [
      { subCategory: 'NestJS 企业开发', revenue: 108, orders: 340, growthRate: 21.5 },
      { subCategory: 'PostgreSQL 调优', revenue: 86, orders: 245, growthRate: 15.8 },
      { subCategory: '分布式缓存设计', revenue: 66, orders: 180, growthRate: 9.4 },
    ],
  },
  dataviz: {
    categoryId: 'dataviz',
    categoryName: '数据可视化',
    unit: '万元',
    items: [
      { subCategory: 'ECharts 交互大屏', revenue: 78, orders: 260, growthRate: 29.1 },
      { subCategory: 'Canvas 渲染原理', revenue: 61, orders: 175, growthRate: 16.3 },
      { subCategory: '地理信息可视化', revenue: 47, orders: 106, growthRate: 14.0 },
    ],
  },
  devops: {
    categoryId: 'devops',
    categoryName: '云原生部署',
    unit: '万元',
    items: [
      { subCategory: 'Docker 容器化', revenue: 68, orders: 215, growthRate: 11.2 },
      { subCategory: 'CI/CD 自动化流水线', revenue: 54, orders: 152, growthRate: 17.6 },
      { subCategory: '可观测性与监控', revenue: 40, orders: 90, growthRate: 22.8 },
    ],
  },
};

const CHANNEL_SHARE: ChannelShareItem[] = [
  { channel: '技术社区', value: 420 },
  { channel: '搜索引擎', value: 310 },
  { channel: '开源仓库', value: 245 },
  { channel: '口碑推荐', value: 185 },
];

const WEEKLY_TREND: WeeklyTrendPoint[] = [
  { week: 'W1', activeUsers: 1240, conversionRate: 4.2 },
  { week: 'W2', activeUsers: 1380, conversionRate: 4.6 },
  { week: 'W3', activeUsers: 1510, conversionRate: 5.1 },
  { week: 'W4', activeUsers: 1470, conversionRate: 4.9 },
  { week: 'W5', activeUsers: 1690, conversionRate: 5.7 },
  { week: 'W6', activeUsers: 1840, conversionRate: 6.1 },
];

function ok<T>(data: T): ApiResponse<T> {
  return { code: 0, message: 'ok', data };
}

function isSalesRange(value: string): value is SalesRange {
  return value === 'quarter' || value === 'month';
}

function isSalesMetric(value: string): value is SalesMetric {
  return value === 'revenue' || value === 'orders';
}

function waitWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }
  if (ms <= 0) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    }

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function resolveMockChartApi(
  fullUrl: string,
  signal?: AbortSignal
): Promise<unknown | undefined> {
  const parsed = new URL(fullUrl, 'http://mock.local');
  const pathname = parsed.pathname;

  if (!pathname.startsWith('/api/charts/')) {
    return undefined;
  }

  const delayParam = Number(parsed.searchParams.get('delay') ?? '0');
  const delayMs = Number.isInteger(delayParam) && delayParam > 0 ? Math.min(delayParam, 1500) : 0;
  await waitWithSignal(delayMs, signal);

  if (pathname === '/api/charts/study-hours') {
    return ok<StudyHoursData>({
      ...STUDY_HOURS,
      records: STUDY_HOURS.records.map((item) => ({ ...item })),
    });
  }

  if (pathname === '/api/charts/monthly-performance') {
    const year = Number(parsed.searchParams.get('year') ?? '2026');
    const records = MONTHLY_PERFORMANCE[year] ?? MONTHLY_PERFORMANCE[2026] ?? [];
    const data: MonthlyPerformanceData = {
      year: MONTHLY_PERFORMANCE[year] ? year : 2026,
      title: `${MONTHLY_PERFORMANCE[year] ? year : 2026} 年月度学习计划与实际完成对比`,
      records: records.map((item) => ({ ...item })),
    };
    return ok(data);
  }

  if (pathname === '/api/charts/realtime-metrics') {
    const countParam = Number(parsed.searchParams.get('points') ?? '12');
    const count =
      Number.isInteger(countParam) && countParam >= 1
        ? Math.min(countParam, REALTIME_METRICS.length)
        : 12;
    const data: RealtimeMetricsData = {
      title: '系统实时负载趋势监控',
      points: REALTIME_METRICS.slice(0, count).map((item) => ({ ...item })),
    };
    return ok(data);
  }

  if (pathname === '/api/charts/sales-overview') {
    const rawRange = parsed.searchParams.get('range') ?? 'quarter';
    const rawMetric = parsed.searchParams.get('metric') ?? 'revenue';
    const range: SalesRange = isSalesRange(rawRange) ? rawRange : 'quarter';
    const metric: SalesMetric = isSalesMetric(rawMetric) ? rawMetric : 'revenue';
    const rangeLabel = range === 'quarter' ? '本季度' : '本月';
    const metricLabel = metric === 'revenue' ? '营收分布' : '订单量分布';

    const data: SalesOverviewData = {
      range,
      metric,
      title: `${rangeLabel}各业务线${metricLabel}`,
      categories: SALES_CATEGORIES.map((item) => ({ ...item })),
      series: SALES_SERIES[range][metric].map((series) => ({
        ...series,
        values: [...series.values],
      })),
    };
    return ok(data);
  }

  const drilldownPrefix = '/api/charts/sales-drilldown/';
  if (pathname.startsWith(drilldownPrefix)) {
    const categoryId = decodeURIComponent(pathname.slice(drilldownPrefix.length));
    const detail = SALES_DRILLDOWN[categoryId];
    if (!detail) {
      return undefined;
    }
    return ok<SalesDrilldownData>({
      ...detail,
      items: detail.items.map((item) => ({ ...item })),
    });
  }

  if (pathname === '/api/charts/dashboard-summary') {
    const data: DashboardSummaryData = {
      updatedAt: new Date().toISOString(),
      studyHours: {
        ...STUDY_HOURS,
        records: STUDY_HOURS.records.map((item) => ({ ...item })),
      },
      channelShare: CHANNEL_SHARE.map((item) => ({ ...item })),
      weeklyTrend: WEEKLY_TREND.map((item) => ({ ...item })),
    };
    return ok(data);
  }

  return undefined;
}
