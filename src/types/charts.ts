import { isObject } from './api';

// Stage 1: 本周学习时长
export interface StudyHourRecord {
  topic: string;
  hours: number;
}

export interface StudyHoursData {
  title: string;
  unit: string;
  records: StudyHourRecord[];
}

// Stage 2: 月度学习计划与实际完成对比
export interface MonthlyPerformanceRecord {
  month: string;
  plannedHours: number;
  actualHours: number;
  completionRate: number;
  highlight: string;
}

export interface MonthlyPerformanceData {
  year: number;
  title: string;
  records: MonthlyPerformanceRecord[];
}

// Stage 3: 系统实时负载趋势
export interface MetricPoint {
  timestamp: string;
  cpuUsage: number;
  memoryUsage: number;
  qps: number;
}

export interface RealtimeMetricsData {
  title: string;
  points: MetricPoint[];
}

// Stage 4: 多维销售总览与下钻明细
export type SalesRange = 'quarter' | 'month';
export type SalesMetric = 'revenue' | 'orders';

export interface SalesCategoryMeta {
  categoryId: string;
  categoryName: string;
}

export interface SalesSeriesItem {
  id: string;
  name: string;
  unit: string;
  values: number[];
}

export interface SalesOverviewData {
  range: SalesRange;
  metric: SalesMetric;
  title: string;
  categories: SalesCategoryMeta[];
  series: SalesSeriesItem[];
}

export interface SalesDrilldownItem {
  subCategory: string;
  revenue: number;
  orders: number;
  growthRate: number;
}

export interface SalesDrilldownData {
  categoryId: string;
  categoryName: string;
  unit: string;
  items: SalesDrilldownItem[];
}

// Stage 5: 综合数据看板
export interface ChannelShareItem {
  channel: string;
  value: number;
}

export interface WeeklyTrendPoint {
  week: string;
  activeUsers: number;
  conversionRate: number;
}

export interface DashboardSummaryData {
  updatedAt: string;
  studyHours: StudyHoursData;
  channelShare: ChannelShareItem[];
  weeklyTrend: WeeklyTrendPoint[];
}

// ---------- 运行时类型守卫（零 any / 零 as） ----------

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'number');
}

export function isStudyHourRecord(value: unknown): value is StudyHourRecord {
  return (
    isObject(value) &&
    'topic' in value &&
    typeof value.topic === 'string' &&
    'hours' in value &&
    typeof value.hours === 'number'
  );
}

export function isStudyHoursData(value: unknown): value is StudyHoursData {
  return (
    isObject(value) &&
    'title' in value &&
    typeof value.title === 'string' &&
    'unit' in value &&
    typeof value.unit === 'string' &&
    'records' in value &&
    Array.isArray(value.records) &&
    value.records.every(isStudyHourRecord)
  );
}

export function isMonthlyPerformanceRecord(
  value: unknown
): value is MonthlyPerformanceRecord {
  return (
    isObject(value) &&
    'month' in value &&
    typeof value.month === 'string' &&
    'plannedHours' in value &&
    typeof value.plannedHours === 'number' &&
    'actualHours' in value &&
    typeof value.actualHours === 'number' &&
    'completionRate' in value &&
    typeof value.completionRate === 'number' &&
    'highlight' in value &&
    typeof value.highlight === 'string'
  );
}

export function isMonthlyPerformanceData(
  value: unknown
): value is MonthlyPerformanceData {
  return (
    isObject(value) &&
    'year' in value &&
    typeof value.year === 'number' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'records' in value &&
    Array.isArray(value.records) &&
    value.records.every(isMonthlyPerformanceRecord)
  );
}

export function isMetricPoint(value: unknown): value is MetricPoint {
  return (
    isObject(value) &&
    'timestamp' in value &&
    typeof value.timestamp === 'string' &&
    'cpuUsage' in value &&
    typeof value.cpuUsage === 'number' &&
    'memoryUsage' in value &&
    typeof value.memoryUsage === 'number' &&
    'qps' in value &&
    typeof value.qps === 'number'
  );
}

export function isRealtimeMetricsData(
  value: unknown
): value is RealtimeMetricsData {
  return (
    isObject(value) &&
    'title' in value &&
    typeof value.title === 'string' &&
    'points' in value &&
    Array.isArray(value.points) &&
    value.points.every(isMetricPoint)
  );
}

export function isSalesCategoryMeta(value: unknown): value is SalesCategoryMeta {
  return (
    isObject(value) &&
    'categoryId' in value &&
    typeof value.categoryId === 'string' &&
    'categoryName' in value &&
    typeof value.categoryName === 'string'
  );
}

export function isSalesSeriesItem(value: unknown): value is SalesSeriesItem {
  return (
    isObject(value) &&
    'id' in value &&
    typeof value.id === 'string' &&
    'name' in value &&
    typeof value.name === 'string' &&
    'unit' in value &&
    typeof value.unit === 'string' &&
    'values' in value &&
    isNumberArray(value.values)
  );
}

export function isSalesOverviewData(value: unknown): value is SalesOverviewData {
  return (
    isObject(value) &&
    'range' in value &&
    (value.range === 'quarter' || value.range === 'month') &&
    'metric' in value &&
    (value.metric === 'revenue' || value.metric === 'orders') &&
    'title' in value &&
    typeof value.title === 'string' &&
    'categories' in value &&
    Array.isArray(value.categories) &&
    value.categories.every(isSalesCategoryMeta) &&
    'series' in value &&
    Array.isArray(value.series) &&
    value.series.every(isSalesSeriesItem)
  );
}

export function isSalesDrilldownItem(value: unknown): value is SalesDrilldownItem {
  return (
    isObject(value) &&
    'subCategory' in value &&
    typeof value.subCategory === 'string' &&
    'revenue' in value &&
    typeof value.revenue === 'number' &&
    'orders' in value &&
    typeof value.orders === 'number' &&
    'growthRate' in value &&
    typeof value.growthRate === 'number'
  );
}

export function isSalesDrilldownData(value: unknown): value is SalesDrilldownData {
  return (
    isObject(value) &&
    'categoryId' in value &&
    typeof value.categoryId === 'string' &&
    'categoryName' in value &&
    typeof value.categoryName === 'string' &&
    'unit' in value &&
    typeof value.unit === 'string' &&
    'items' in value &&
    Array.isArray(value.items) &&
    value.items.every(isSalesDrilldownItem)
  );
}

export function isChannelShareItem(value: unknown): value is ChannelShareItem {
  return (
    isObject(value) &&
    'channel' in value &&
    typeof value.channel === 'string' &&
    'value' in value &&
    typeof value.value === 'number'
  );
}

export function isWeeklyTrendPoint(value: unknown): value is WeeklyTrendPoint {
  return (
    isObject(value) &&
    'week' in value &&
    typeof value.week === 'string' &&
    'activeUsers' in value &&
    typeof value.activeUsers === 'number' &&
    'conversionRate' in value &&
    typeof value.conversionRate === 'number'
  );
}

export function isDashboardSummaryData(
  value: unknown
): value is DashboardSummaryData {
  return (
    isObject(value) &&
    'updatedAt' in value &&
    typeof value.updatedAt === 'string' &&
    'studyHours' in value &&
    isStudyHoursData(value.studyHours) &&
    'channelShare' in value &&
    Array.isArray(value.channelShare) &&
    value.channelShare.every(isChannelShareItem) &&
    'weeklyTrend' in value &&
    Array.isArray(value.weeklyTrend) &&
    value.weeklyTrend.every(isWeeklyTrendPoint)
  );
}
