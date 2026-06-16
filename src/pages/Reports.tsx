import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { BarChart3, TrendingUp, DollarSign, Package, Calendar } from 'lucide-react';
import { useSalesStore } from '@/store/useSalesStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { WeeklyReportData } from '@/types';
import { getStartOfWeek, getEndOfWeek, formatDate } from '@/utils/date';
import { cn } from '@/lib/utils';

const SALES_COLORS = ['#FF7A00', '#FF9A3D', '#FFB971', '#FFD19F', '#FFE4CC'];
const PROFIT_COLORS = ['#10B981', '#34D399', '#6EE7B7', '#A7F3D0', '#D1FAE5'];

export default function Reports() {
  const { salesRecords, loadSalesRecords, getWeeklyReport } = useSalesStore();
  const { loadSettings } = useSettingsStore();
  const [reportData, setReportData] = useState<WeeklyReportData | null>(null);

  useEffect(() => {
    loadSalesRecords();
    loadSettings();
  }, [loadSalesRecords, loadSettings]);

  useEffect(() => {
    const data = getWeeklyReport();
    setReportData(data);
  }, [salesRecords, getWeeklyReport]);

  const startOfWeek = formatDate(getStartOfWeek());
  const endOfWeek = formatDate(getEndOfWeek());

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-100">
          <p className="font-medium text-gray-800">{label}</p>
          <p className="text-orange-600">
            {payload[0].name === 'quantity' ? `${payload[0].value} 件` : `¥${payload[0].value.toFixed(2)}`}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">报表中心</h1>
          <p className="text-gray-500 mt-1">查看周销售数据和利润分析</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm">
          <Calendar className="w-4 h-4 text-gray-400" />
          <span className="text-sm text-gray-600">{startOfWeek} ~ {endOfWeek}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">本周销售额</p>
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
              <p className="text-white/80 text-sm">本周利润</p>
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
              <p className="text-white/80 text-sm">本周销量</p>
              <p className="text-3xl font-bold mt-1">
                {reportData?.totalItems || 0} 件
              </p>
            </div>
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
              <Package className="w-7 h-7" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-orange-500" />
              本周销量 TOP 5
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
              本周利润 TOP 5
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

      {reportData && (reportData.totalSales > 0 || reportData.totalItems > 0) && (
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">本周数据汇总</h2>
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
