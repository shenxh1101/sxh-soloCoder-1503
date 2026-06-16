import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend, LineChart, Line, Area, ComposedChart
} from 'recharts';
import {
  BarChart3, TrendingUp, DollarSign, Package, Calendar, PieChart as PieChartIcon, TrendingDown
} from 'lucide-react';
import { useSalesStore } from '@/store/useSalesStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { WeeklyReportData, ReportRange } from '@/types';
import {
  getStartOfWeek, getEndOfWeek, getStartOfLastWeek, getEndOfLastWeek,
  getStartOfMonth, getEndOfMonth, formatDate
} from '@/utils/date';
import { cn } from '@/lib/utils';

const SALES_COLORS = ['#FF7A00', '#FF9A3D', '#FFB971', '#FFD19F', '#FFE4CC'];
const PROFIT_COLORS = ['#10B981', '#34D399', '#6EE7B7', '#A7F3D0', '#D1FAE5'];
const CATEGORY_COLORS = ['#3B82F6', '#FF7A00', '#F59E0B', '#8B5CF6'];

const RANGE_OPTIONS: { value: ReportRange; label: string }[] = [
  { value: 'thisWeek', label: '本周' },
  { value: 'lastWeek', label: '上周' },
  { value: 'thisMonth', label: '本月' },
];

export default function Reports() {
  const { salesRecords, loadSalesRecords, getReportByRange } = useSalesStore();
  const { loadSettings } = useSettingsStore();
  const [reportData, setReportData] = useState<WeeklyReportData | null>(null);
  const [range, setRange] = useState<ReportRange>('thisWeek');

  useEffect(() => {
    loadSalesRecords();
    loadSettings();
  }, [loadSalesRecords, loadSettings]);

  useEffect(() => {
    const data = getReportByRange(range);
    setReportData(data);
  }, [salesRecords, range, getReportByRange]);

  const getRangeLabel = () => {
    let start: Date, end: Date;
    switch (range) {
      case 'lastWeek':
        start = getStartOfLastWeek();
        end = getEndOfLastWeek();
        break;
      case 'thisMonth':
        start = getStartOfMonth();
        end = getEndOfMonth();
        break;
      case 'thisWeek':
      default:
        start = getStartOfWeek();
        end = getEndOfWeek();
    }
    return `${formatDate(start)} ~ ${formatDate(end)}`;
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-100">
          <p className="font-medium text-gray-800">{label}</p>
          <p className="text-orange-600">
            {payload[0].name === 'quantity' ? `${payload[0].value} 件` :
              payload[0].name === 'profit' ? `¥${payload[0].value.toFixed(2)}` :
                payload[0].name === 'sales' ? `¥${payload[0].value.toFixed(2)}` :
                  `${payload[0].value}`}
          </p>
        </div>
      );
    }
    return null;
  };

  const PieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const d = payload[0].payload;
      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-100">
          <p className="font-medium text-gray-800">{d.categoryName}</p>
          <p className="text-sm text-gray-600">销量：{d.quantity} 件</p>
          <p className="text-sm text-orange-600">销售额：¥{d.sales.toFixed(2)}</p>
          <p className="text-sm text-green-600">利润：¥{d.profit.toFixed(2)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">报表中心</h1>
          <p className="text-gray-500 mt-1">查看销售数据、利润分析和分类汇总</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-gray-100 rounded-lg p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setRange(opt.value)}
                className={cn(
                  'px-4 py-2 rounded-md text-sm font-medium transition-all',
                  range === opt.value ? 'bg-white shadow text-orange-600' : 'text-gray-600 hover:text-gray-800'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm">
            <Calendar className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-600">{getRangeLabel()}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">总销售额</p>
              <p className="text-3xl font-bold mt-1">
                ¥{reportData?.totalSales.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
              <DollarSign className="w-7 h-7" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">总利润</p>
              <p className="text-3xl font-bold mt-1">
                ¥{reportData?.totalProfit.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
              <TrendingUp className="w-7 h-7" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">总销量</p>
              <p className="text-3xl font-bold mt-1">
                {reportData?.totalItems || 0} 件
              </p>
            </div>
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
              <Package className="w-7 h-7" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-violet-500 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">利润率</p>
              <p className="text-3xl font-bold mt-1">
                {reportData && reportData.totalSales > 0
                  ? ((reportData.totalProfit / reportData.totalSales) * 100).toFixed(1)
                  : '0'}%
              </p>
            </div>
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
              <TrendingUp className="w-7 h-7" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-800 mb-6 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-blue-500" />
          每日销售 & 利润趋势
        </h2>

        {reportData?.dailyTrend && reportData.dailyTrend.length > 0 ? (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={reportData.dailyTrend}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => value.slice(5)}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: number, name: string) => {
                    const labels: Record<string, string> = {
                      sales: '销售额',
                      cost: '成本',
                      profit: '利润',
                    };
                    return [`¥${value.toFixed(2)}`, labels[name] || name];
                  }}
                  labelFormatter={(label) => `日期：${label}`}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#FF7A00"
                  fill="#FF7A00"
                  fillOpacity={0.15}
                  strokeWidth={2}
                  name="销售额"
                  animationDuration={1000}
                />
                <Area
                  type="monotone"
                  dataKey="cost"
                  stroke="#6B7280"
                  fill="#9CA3AF"
                  fillOpacity={0.1}
                  strokeWidth={1.5}
                  strokeDasharray="5 5"
                  name="成本"
                  animationDuration={1000}
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#10B981' }}
                  activeDot={{ r: 6 }}
                  name="利润"
                  animationDuration={1000}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>暂无每日数据</p>
            </div>
          </div>
        )}

        {reportData?.dailyTrend && reportData.dailyTrend.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-100">
            <div className="text-center">
              <p className="text-xs text-gray-500 mb-1">最高销售额</p>
              <p className="text-xl font-bold text-orange-600">
                ¥{Math.max(...reportData.dailyTrend.map((d) => d.sales)).toFixed(2)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {reportData.dailyTrend.find(
                  (d) => d.sales === Math.max(...reportData.dailyTrend.map((d) => d.sales))
                )?.date}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-500 mb-1">最高利润</p>
              <p className="text-xl font-bold text-green-600">
                ¥{Math.max(...reportData.dailyTrend.map((d) => d.profit)).toFixed(2)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {reportData.dailyTrend.find(
                  (d) => d.profit === Math.max(...reportData.dailyTrend.map((d) => d.profit))
                )?.date}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-500 mb-1">平均利润率</p>
              <p className="text-xl font-bold text-purple-600">
                {reportData.dailyTrend.reduce((s, d) => s + (d.sales > 0 ? d.profit / d.sales : 0), 0) / reportData.dailyTrend.length * 100 < 0
                  ? '-'
                  : ((reportData.dailyTrend.reduce((s, d) => s + (d.sales > 0 ? d.profit / d.sales : 0), 0) / reportData.dailyTrend.length) * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-orange-500" />
              销量 TOP 5
            </h2>
          </div>

          {reportData?.topSales && reportData.topSales.length > 0 ? (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={reportData.topSales}
                  layout="vertical"
                  margin={{ left: 60, right: 30, top: 10, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                  <XAxis type="number" />
                  <YAxis
                    type="category"
                    dataKey="productName"
                    width={50}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="quantity" radius={[0, 8, 8, 0]} animationDuration={1000}>
                    {reportData.topSales.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={SALES_COLORS[index % SALES_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-80 flex items-center justify-center text-gray-400">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>暂无销售数据</p>
              </div>
            </div>
          )}

          {reportData?.topSales && reportData.topSales.length > 0 && (
            <div className="mt-4 space-y-2">
              {reportData.topSales.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm',
                      index === 0 ? 'bg-orange-500' :
                      index === 1 ? 'bg-orange-400' :
                      index === 2 ? 'bg-orange-300' :
                      index === 3 ? 'bg-orange-200' : 'bg-orange-100 text-orange-600'
                    )}>
                      {index + 1}
                    </span>
                    <span className="font-medium text-gray-800">{item.productName}</span>
                  </div>
                  <span className="font-bold text-orange-600">{item.quantity} 件</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-green-500" />
              利润 TOP 5
            </h2>
          </div>

          {reportData?.topProfit && reportData.topProfit.length > 0 ? (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={reportData.topProfit}
                  layout="vertical"
                  margin={{ left: 60, right: 30, top: 10, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                  <XAxis type="number" />
                  <YAxis
                    type="category"
                    dataKey="productName"
                    width={50}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="profit" radius={[0, 8, 8, 0]} animationDuration={1000}>
                    {reportData.topProfit.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PROFIT_COLORS[index % PROFIT_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-80 flex items-center justify-center text-gray-400">
              <div className="text-center">
                <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>暂无利润数据</p>
              </div>
            </div>
          )}

          {reportData?.topProfit && reportData.topProfit.length > 0 && (
            <div className="mt-4 space-y-2">
              {reportData.topProfit.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm',
                      index === 0 ? 'bg-green-500' :
                      index === 1 ? 'bg-green-400' :
                      index === 2 ? 'bg-green-300' :
                      index === 3 ? 'bg-green-200' : 'bg-green-100 text-green-600'
                    )}>
                      {index + 1}
                    </span>
                    <span className="font-medium text-gray-800">{item.productName}</span>
                  </div>
                  <span className="font-bold text-green-600">¥{item.profit.toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-800 mb-6 flex items-center gap-2">
          <PieChartIcon className="w-5 h-5 text-purple-500" />
          分类汇总
        </h2>

        {reportData?.categoryStats && reportData.categoryStats.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={reportData.categoryStats}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ categoryName, percent }) => `${categoryName} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    dataKey="sales"
                  >
                    {reportData.categoryStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3 flex flex-col justify-center">
              {reportData.categoryStats.map((cat, index) => (
                <div key={cat.category} className="bg-gray-50 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }}
                      />
                      <span className="font-semibold text-gray-800">{cat.categoryName}</span>
                    </div>
                    <span className="text-sm text-gray-500">{cat.quantity} 件</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-gray-500">销售额 </span>
                      <span className="font-semibold text-orange-600">¥{cat.sales.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">利润 </span>
                      <span className="font-semibold text-green-600">¥{cat.profit.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-gray-400">
                    利润率：{cat.sales > 0 ? ((cat.profit / cat.sales) * 100).toFixed(1) : '0'}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <PieChartIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>暂无分类数据</p>
            </div>
          </div>
        )}
      </div>

      {reportData && (reportData.totalSales > 0 || reportData.totalItems > 0) && (
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">数据汇总</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-orange-50 rounded-xl p-4 text-center">
              <p className="text-sm text-orange-600">总销售额</p>
              <p className="text-2xl font-bold text-orange-700 mt-1">
                ¥{reportData.totalSales.toFixed(2)}
              </p>
            </div>
            <div className="bg-green-50 rounded-xl p-4 text-center">
              <p className="text-sm text-green-600">总利润</p>
              <p className="text-2xl font-bold text-green-700 mt-1">
                ¥{reportData.totalProfit.toFixed(2)}
              </p>
            </div>
            <div className="bg-blue-50 rounded-xl p-4 text-center">
              <p className="text-sm text-blue-600">总销量</p>
              <p className="text-2xl font-bold text-blue-700 mt-1">
                {reportData.totalItems} 件
              </p>
            </div>
            <div className="bg-purple-50 rounded-xl p-4 text-center">
              <p className="text-sm text-purple-600">利润率</p>
              <p className="text-2xl font-bold text-purple-700 mt-1">
                {reportData.totalSales > 0
                  ? ((reportData.totalProfit / reportData.totalSales) * 100).toFixed(1)
                  : '0'}%
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
