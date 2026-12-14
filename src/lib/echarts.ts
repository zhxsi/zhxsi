import { init, use } from 'echarts/core';
import type {
  ComposeOption,
  ECElementEvent,
  ECharts,
  EChartsCoreOption,
  EChartsInitOpts,
  ResizeOpts,
  SetOptionOpts,
} from 'echarts/core';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import type {
  BarSeriesOption,
  LineSeriesOption,
  PieSeriesOption,
} from 'echarts/charts';
import {
  GridComponent,
  LegendComponent,
  TitleComponent,
  TooltipComponent,
} from 'echarts/components';
import type {
  GridComponentOption,
  LegendComponentOption,
  TitleComponentOption,
  TooltipComponentOption,
} from 'echarts/components';
import { LabelLayout, UniversalTransition } from 'echarts/features';
import { CanvasRenderer } from 'echarts/renderers';

use([
  BarChart,
  LineChart,
  PieChart,
  GridComponent,
  LegendComponent,
  TitleComponent,
  TooltipComponent,
  LabelLayout,
  UniversalTransition,
  CanvasRenderer,
]);

type BaseComponentOption =
  | TitleComponentOption
  | TooltipComponentOption
  | LegendComponentOption;

export type BarChartOption = ComposeOption<
  BaseComponentOption | GridComponentOption | BarSeriesOption
>;

export type LineChartOption = ComposeOption<
  BaseComponentOption | GridComponentOption | LineSeriesOption
>;

export type PieChartOption = ComposeOption<
  BaseComponentOption | PieSeriesOption
>;

export type AppChartOption = ComposeOption<
  | BaseComponentOption
  | GridComponentOption
  | BarSeriesOption
  | LineSeriesOption
  | PieSeriesOption
>;

export { init, use };
export type {
  ComposeOption,
  ECElementEvent,
  ECharts,
  EChartsCoreOption,
  EChartsInitOpts,
  ResizeOpts,
  SetOptionOpts,
};
