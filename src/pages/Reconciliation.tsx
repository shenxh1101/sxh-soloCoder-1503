import { useEffect, useState } from 'react';
import {
  DollarSign, TrendingUp, TrendingDown, Calculator, Package, Users,
  Download, ChevronLeft, ChevronRight, FileText
} from 'lucide-react';
import { useSalesStore } from '@/store/useSalesStore';
import { usePurchaseStore } from '@/store/usePurchaseStore';
import { useAdjustmentStore } from '@/store/useAdjustmentStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { AdjustmentSummary } from '@/types';
import { formatDate, formatDateTime, getStartOfMonth, getEndOfMonth, isDateInRange } from '@/utils/date';
import { cn } from '@/lib/utils';

interface MonthlyData {
  totalSales: number;
  totalSalesItems: number;
  totalCost: number;
  grossProfit: number;
  totalPurchase: number;
  totalPaid: number;
  totalUnpaid: number;
  adjustments: AdjustmentSummary;
  netProfit: number;
}

function getMonthLabel(year: number, month: number) {
  return `${year}年${month}月`;
}

function getPrevMonth(year: number, month: number) {
  const d = new Date(year, month - 2, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

function getNextMonth(year: number, month: number) {
  const d = new Date(year, month, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

export default function Reconciliation() {
  const { salesRecords, loadSalesRecords } = useSalesStore();
  const { purchaseRecords, loadPurchaseRecords, getSupplierSummaries } = usePurchaseStore();
  const { records: adjustmentRecords, loadRecords: loadAdjustmentRecords, getSummaryByMonth } = useAdjustmentStore();
  const { loadSettings } = useSettingsStore();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const [currentData, setCurrentData] = useState<MonthlyData | null>(null);
  const [prevData, setPrevData] = useState<MonthlyData | null>(null);

  useEffect(() => {
    loadSalesRecords();
    loadPurchaseRecords();
    loadAdjustmentRecords();
    loadSettings();
  }, [loadSalesRecords, loadPurchaseRecords, loadAdjustmentRecords, loadSettings]);

  const computeMonthly = (y: number, m: number): MonthlyData => {
    const start = getStartOfMonth(new Date(y, m - 1));
    const end = getEndOfMonth(new Date(y, m - 1));

    const monthSales = salesRecords.filter((r) => isDateInRange(r.saleDate, start, end));
    const totalSales = monthSales.reduce((s, r) => s + r.totalAmount, 0);
    const totalSalesItems = monthSales.reduce((s, r) => s + r.quantity, 0);
    const totalCost = monthSales.reduce((s, r) => s + r.costPrice * r.quantity, 0);
    const grossProfit = totalSales - totalCost;

    const monthPurchases = purchaseRecords.filter((r) => isDateInRange(r.purchaseDate, start, end));
    const totalPurchase = monthPurchases.reduce((s, r) => s + r.totalAmount, 0);
    const totalPaid = monthPurchases.reduce((s, r) => s + r.amountPaid, 0);
    const totalUnpaid = totalPurchase - totalPaid;

    const adjustments = getSummaryByMonth(y, m);

    const totalLossCost = adjustments.totalLossCost + adjustments.totalDamageCost;
    const netProfit = grossProfit - totalLossCost + adjustments.totalSurplusCost;

    return {
      totalSales,
      totalSalesItems,
      totalCost,
      grossProfit,
      totalPurchase,
      totalPaid,
      totalUnpaid,
      adjustments,
      netProfit,
    };
  };

  useEffect(() => {
    if (salesRecords.length === 0 && purchaseRecords.length === 0 && adjustmentRecords.length === 0) return;
    setCurrentData(computeMonthly(year, month));
    const prev = getPrevMonth(year, month);
    setPrevData(computeMonthly(prev.year, prev.month));
  }, [salesRecords, purchaseRecords, adjustmentRecords, year, month]);

  const diffPercent = (curr: number, prev: number) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return ((curr - prev) / Math.abs(prev)) * 100;
  };

  const diffBadge = (curr: number, prev: number, isGoodUp = true) => {
    const pct = diffPercent(curr, prev);
    const up = curr >= prev;
    const good = isGoodUp ? up : !up;
    return (
      <span className={cn(
        'inline-flex items-center gap-0.5 text-xs font-medium px-2 py-0.5 rounded-full',
        good ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
      )}>
        {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        {up ? '+' : ''}{pct.toFixed(1)}%
      </span>
    );
  };

  const supplierSummaries = getSupplierSummaries(`${year}-${String(month).padStart(2, '0')}`);

  const exportReconciliation = () => {
    const bom = '\uFEFF';
    const lines: string[] = [];
    lines.push(`小卖部对账单 - ${getMonthLabel(year, month)}`);
    lines.push('');
    lines.push('一、经营汇总');
    lines.push('项目,金额,同比上月');
    lines.push(`销售收入,¥${currentData?.totalSales.toFixed(2) || '0.00'},${prevData ? `${diffPercent(currentData?.totalSales || 0, prevData.totalSales).toFixed(1)}%` : '-'}`);
    lines.push(`销售成本,¥${currentData?.totalCost.toFixed(2) || '0.00'},${prevData ? `${diffPercent(currentData?.totalCost || 0, prevData.totalCost).toFixed(1)}%` : '-'}`);
    lines.push(`毛利,¥${currentData?.grossProfit.toFixed(2) || '0.00'},${prevData ? `${diffPercent(currentData?.grossProfit || 0, prevData.grossProfit).toFixed(1)}%` : '-'}`);
    lines.push('');
    lines.push('二、进货支出');
    lines.push(`采购总额,¥${currentData?.totalPurchase.toFixed(2) || '0.00'},${prevData ? `${diffPercent(currentData?.totalPurchase || 0, prevData.totalPurchase).toFixed(1)}%` : '-'}`);
    lines.push(`已付金额,¥${currentData?.totalPaid.toFixed(2) || '0.00'},`);
    lines.push(`未付金额,¥${currentData?.totalUnpaid.toFixed(2) || '0.00'},`);
    lines.push('');
    lines.push('三、库存损耗 & 盘点');
    lines.push(`报损数量,${currentData?.adjustments.totalDamageQty || 0} 件,`);
    lines.push(`报损成本,¥${currentData?.adjustments.totalDamageCost.toFixed(2) || '0.00'},`);
    lines.push(`盘亏数量,${currentData?.adjustments.totalLossQty || 0} 件,`);
    lines.push(`盘亏成本,¥${currentData?.adjustments.totalLossCost.toFixed(2) || '0.00'},`);
    lines.push(`盘盈数量,${currentData?.adjustments.totalSurplusQty || 0} 件,`);
    lines.push(`盘盈价值,¥${currentData?.adjustments.totalSurplusCost.toFixed(2) || '0.00'},`);
    lines.push(`净影响,¥${currentData?.adjustments.netImpact.toFixed(2) || '0.00'},`);
    lines.push('');
    lines.push('四、供应商欠款汇总（本月）');
    lines.push('供应商,采购总额,已付,未付,笔数');
    supplierSummaries.forEach((s) => {
      lines.push(`"${s.supplier}",¥${s.totalAmount.toFixed(2)},¥${s.totalPaid.toFixed(2)},¥${s.totalUnpaid.toFixed(2)},${s.recordCount}`);
    });
    lines.push('');
    lines.push('五、本月销售明细（含批次扣减）');
    lines.push('销售时间,商品名称,分类,数量,售价,成本单价,金额,利润,是否促销,批次明细');

    const start = getStartOfMonth(new Date(year, month - 1));
    const end = getEndOfMonth(new Date(year, month - 1));
    const monthSales = salesRecords.filter((r) => isDateInRange(r.saleDate, start, end));

    monthSales.forEach((r) => {
      const batchDetail = r.batchesUsed && r.batchesUsed.length > 0
        ? r.batchesUsed.map((b) => `批次${b.batchId.slice(0, 8)}:扣${b.quantity}件@¥${b.purchasePrice.toFixed(2)}`).join('; ')
        : (r.batchId ? `批次${r.batchId.slice(0, 8)}` : '');
      lines.push(
        `"${formatDateTime(r.createdAt)}","${r.productName}","${r.category}",${r.quantity},${r.unitPrice.toFixed(2)},${r.costPrice.toFixed(2)},${r.totalAmount.toFixed(2)},${r.profit.toFixed(2)},${r.isPromotion ? '是' : '否'},"${batchDetail}"`
      );
    });

    lines.push('');
    lines.push(`导出时间：${formatDateTime(new Date())}`);

    const csv = bom + lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `对账单_${year}年${month}月.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canGoNext = () => {
    const next = getNextMonth(year, month);
    const today = new Date();
    return !(next.year === today.getFullYear() && next.month === today.getMonth() + 2);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Calculator className="w-6 h-6 text-orange-500" />
            月底对账
          </h1>
          <p className="text-gray-500 mt-1">查看月度经营数据，方便对账和财务核对</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => {
                const prev = getPrevMonth(year, month);
                setYear(prev.year);
                setMonth(prev.month);
              }}
              className="p-2 rounded-md hover:bg-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600" />
            </button>
            <span className="px-4 font-semibold text-gray-800 min-w-[120px] text-center">
              {getMonthLabel(year, month)}
            </span>
            <button
              onClick={() => {
                if (!canGoNext()) return;
                const next = getNextMonth(year, month);
                setYear(next.year);
                setMonth(next.month);
              }}
              className={cn(
                'p-2 rounded-md transition-colors',
                canGoNext() ? 'hover:bg-white' : 'opacity-30 cursor-not-allowed'
              )}
              disabled={!canGoNext()}
            >
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>
          </div>
          <button
            onClick={exportReconciliation}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-orange-200 transition-all"
          >
            <Download className="w-4 h-4" />
            导出对账单
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-white/80 text-sm">销售收入</p>
              <p className="text-3xl font-bold mt-2">
                ¥{currentData?.totalSales.toFixed(2) || '0.00'}
              </p>
              <p className="text-white/60 text-xs mt-1">
                {currentData?.totalSalesItems || 0} 件商品
              </p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
          {prevData && (
            <div className="mt-3 pt-3 border-t border-white/20">
              {diffBadge(currentData?.totalSales || 0, prevData.totalSales, true)}
              <span className="text-white/60 text-xs ml-2">较上月</span>
            </div>
          )}
        </div>

        <div className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl p-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-white/80 text-sm">毛利</p>
              <p className="text-3xl font-bold mt-2">
                ¥{currentData?.grossProfit.toFixed(2) || '0.00'}
              </p>
              <p className="text-white/60 text-xs mt-1">
                毛利率 {currentData && currentData.totalSales > 0
                  ? ((currentData.grossProfit / currentData.totalSales) * 100).toFixed(1)
                  : '0'}%
              </p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
          {prevData && (
            <div className="mt-3 pt-3 border-t border-white/20">
              {diffBadge(currentData?.grossProfit || 0, prevData.grossProfit, true)}
              <span className="text-white/60 text-xs ml-2">较上月</span>
            </div>
          )}
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl p-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-white/80 text-sm">进货支出</p>
              <p className="text-3xl font-bold mt-2">
                ¥{currentData?.totalPurchase.toFixed(2) || '0.00'}
              </p>
              <p className="text-white/60 text-xs mt-1">
                未付 ¥{currentData?.totalUnpaid.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
          </div>
          {prevData && (
            <div className="mt-3 pt-3 border-t border-white/20">
              {diffBadge(currentData?.totalPurchase || 0, prevData.totalPurchase, false)}
              <span className="text-white/60 text-xs ml-2">较上月</span>
            </div>
          )}
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-violet-500 rounded-2xl p-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-white/80 text-sm">净利润（含盘点）</p>
              <p className="text-3xl font-bold mt-2">
                ¥{currentData?.netProfit.toFixed(2) || '0.00'}
              </p>
              <p className="text-white/60 text-xs mt-1">
                毛利 - 损耗 + 盘盈
              </p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <Calculator className="w-6 h-6" />
            </div>
          </div>
          {prevData && (
            <div className="mt-3 pt-3 border-t border-white/20">
              {diffBadge(currentData?.netProfit || 0, prevData.netProfit, true)}
              <span className="text-white/60 text-xs ml-2">较上月</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5 text-orange-500" />
            收支明细
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-orange-50 rounded-xl">
              <span className="text-gray-700">销售收入</span>
              <span className="font-bold text-orange-600">
                +¥{currentData?.totalSales.toFixed(2) || '0.00'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <span className="text-gray-700">销售成本</span>
              <span className="font-medium text-gray-600">
                -¥{currentData?.totalCost.toFixed(2) || '0.00'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-xl">
              <span className="text-gray-700">毛利润</span>
              <span className="font-bold text-green-600">
                ¥{currentData?.grossProfit.toFixed(2) || '0.00'}
              </span>
            </div>
            <div className="border-t border-gray-100 my-2" />
            <div className="flex items-center justify-between p-3 bg-red-50 rounded-xl">
              <span className="text-gray-700">报损成本</span>
              <span className="font-medium text-red-600">
                -¥{currentData?.adjustments.totalDamageCost.toFixed(2) || '0.00'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-orange-50 rounded-xl">
              <span className="text-gray-700">盘亏成本</span>
              <span className="font-medium text-orange-600">
                -¥{currentData?.adjustments.totalLossCost.toFixed(2) || '0.00'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl">
              <span className="text-gray-700">盘盈价值</span>
              <span className="font-medium text-emerald-600">
                +¥{currentData?.adjustments.totalSurplusCost.toFixed(2) || '0.00'}
              </span>
            </div>
            <div className="border-t-2 border-orange-100 mt-2" />
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl">
              <span className="font-semibold text-gray-800">净利润</span>
              <span className="text-2xl font-bold text-orange-600">
                ¥{currentData?.netProfit.toFixed(2) || '0.00'}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-500" />
            供应商欠款汇总
          </h2>
          {supplierSummaries.length > 0 ? (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {supplierSummaries.map((s) => (
                <div key={s.supplier} className="p-4 bg-gray-50 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-gray-800">{s.supplier}</span>
                    <span className="text-xs text-gray-500">{s.recordCount} 笔</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <p className="text-gray-500 text-xs">采购额</p>
                      <p className="font-medium text-gray-800">¥{s.totalAmount.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">已付</p>
                      <p className="font-medium text-green-600">¥{s.totalPaid.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">未付</p>
                      <p className={cn('font-bold', s.totalUnpaid > 0 ? 'text-red-600' : 'text-green-600')}>
                        ¥{s.totalUnpaid.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400">
              <div className="text-center">
                <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>本月暂无供应商数据</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Calculator className="w-5 h-5 text-red-500" />
          盘点调整明细
        </h2>
        {currentData?.adjustments.records && currentData.adjustments.records.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">时间</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">商品</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">批次号</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">类型</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">原数量</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">新数量</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">差额</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">成本影响</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">原因</th>
                </tr>
              </thead>
              <tbody>
                {currentData.adjustments.records.map((r) => (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4 text-xs text-gray-500">{formatDateTime(r.createdAt)}</td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-800">{r.productName}</td>
                    <td className="py-3 px-4 text-xs text-gray-500 font-mono">{r.batchId.slice(0, 8)}</td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        'px-2 py-0.5 rounded-full text-xs font-medium',
                        r.type === 'damage' ? 'bg-red-100 text-red-700' :
                        r.type === 'loss' ? 'bg-orange-100 text-orange-700' :
                        'bg-green-100 text-green-700'
                      )}>
                        {r.type === 'damage' ? '报损' : r.type === 'loss' ? '盘亏' : '盘盈'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-700">{r.oldQuantity}</td>
                    <td className="py-3 px-4 text-sm text-gray-700">{r.newQuantity}</td>
                    <td className={cn(
                      'py-3 px-4 text-sm font-medium',
                      r.diff > 0 ? 'text-green-600' : r.diff < 0 ? 'text-red-600' : 'text-gray-500'
                    )}>
                      {r.diff > 0 ? '+' : ''}{r.diff}
                    </td>
                    <td className={cn(
                      'py-3 px-4 text-sm font-medium',
                      r.costImpact > 0 ? 'text-green-600' : r.costImpact < 0 ? 'text-red-600' : 'text-gray-500'
                    )}>
                      {r.costImpact > 0 ? '+' : ''}¥{r.costImpact.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-500">{r.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="h-32 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <Calculator className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm">本月暂无盘点调整记录</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
