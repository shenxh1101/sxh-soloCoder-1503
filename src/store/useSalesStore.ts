import { create } from 'zustand';
import type { SalesRecord, WeeklyReportData, ReportRange, DailyTrendItem } from '@/types';
import { categoryLabels } from '@/types';
import { getSalesRecords, saveSalesRecords } from '@/utils/storage';
import { generateId } from '@/utils/id';
import {
  getStartOfWeek,
  getEndOfWeek,
  getStartOfLastWeek,
  getEndOfLastWeek,
  getStartOfMonth,
  getEndOfMonth,
  isDateInRange,
  isToday,
  formatDate,
} from '@/utils/date';

interface SalesStore {
  salesRecords: SalesRecord[];
  loadSalesRecords: () => void;
  addSalesRecord: (record: Omit<SalesRecord, 'id' | 'createdAt'>) => void;
  getTodaySales: () => { totalSales: number; totalItems: number };
  getWeeklyReport: () => WeeklyReportData;
  getReportByRange: (range: ReportRange) => WeeklyReportData;
}

function computeReport(records: SalesRecord[], startDate: Date, endDate: Date): WeeklyReportData {
  const salesByProduct = new Map<string, number>();
  const profitByProduct = new Map<string, number>();
  const categoryMap = new Map<
    string,
    { category: any; categoryName: string; quantity: number; profit: number; sales: number }
  >();
  const dailyMap = new Map<string, { date: string; sales: number; cost: number; profit: number }>();
  let totalSales = 0;
  let totalProfit = 0;
  let totalItems = 0;
  let totalCost = 0;

  records.forEach((r) => {
    salesByProduct.set(r.productName, (salesByProduct.get(r.productName) || 0) + r.quantity);
    profitByProduct.set(r.productName, (profitByProduct.get(r.productName) || 0) + r.profit);

    if (!categoryMap.has(r.category)) {
      categoryMap.set(r.category, {
        category: r.category,
        categoryName: categoryLabels[r.category],
        quantity: 0,
        profit: 0,
        sales: 0,
      });
    }
    const cat = categoryMap.get(r.category)!;
    cat.quantity += r.quantity;
    cat.profit += r.profit;
    cat.sales += r.totalAmount;

    const dateKey = r.saleDate.slice(0, 10);
    if (!dailyMap.has(dateKey)) {
      dailyMap.set(dateKey, { date: dateKey, sales: 0, cost: 0, profit: 0 });
    }
    const day = dailyMap.get(dateKey)!;
    day.sales += r.totalAmount;
    day.cost += r.costPrice * r.quantity;
    day.profit += r.profit;

    totalSales += r.totalAmount;
    totalProfit += r.profit;
    totalItems += r.quantity;
    totalCost += r.costPrice * r.quantity;
  });

  const topSales = Array.from(salesByProduct.entries())
    .map(([productName, quantity]) => ({ productName, quantity }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  const topProfit = Array.from(profitByProduct.entries())
    .map(([productName, profit]) => ({ productName, profit }))
    .sort((a, b) => b.profit - a.profit)
    .slice(0, 5);

  const categoryStats = Array.from(categoryMap.values()).sort((a, b) => b.sales - a.sales);

  const cur = new Date(startDate);
  cur.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);
  const fullDaily: DailyTrendItem[] = [];
  while (cur <= end) {
    const dateStr = formatDate(cur);
    const existing = dailyMap.get(dateStr);
    fullDaily.push(existing || { date: dateStr, sales: 0, cost: 0, profit: 0 });
    cur.setDate(cur.getDate() + 1);
  }

  return { topSales, topProfit, categoryStats, dailyTrend: fullDaily, totalSales, totalProfit, totalItems, totalCost };
}

export const useSalesStore = create<SalesStore>((set, get) => ({
  salesRecords: [],

  loadSalesRecords: () => {
    const saved = getSalesRecords();
    set({ salesRecords: saved });
  },

  addSalesRecord: (recordData) => {
    const { salesRecords } = get();
    const newRecord: SalesRecord = {
      ...recordData,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    const updated = [newRecord, ...salesRecords];
    saveSalesRecords(updated);
    set({ salesRecords: updated });
  },

  getTodaySales: () => {
    const { salesRecords } = get();
    const todayRecords = salesRecords.filter((r) => isToday(r.saleDate));
    return {
      totalSales: todayRecords.reduce((sum, r) => sum + r.totalAmount, 0),
      totalItems: todayRecords.reduce((sum, r) => sum + r.quantity, 0),
    };
  },

  getWeeklyReport: () => {
    const { salesRecords } = get();
    const startOfWeek = getStartOfWeek();
    const endOfWeek = getEndOfWeek();
    const weekRecords = salesRecords.filter((r) => isDateInRange(r.saleDate, startOfWeek, endOfWeek));
    return computeReport(weekRecords, startOfWeek, endOfWeek);
  },

  getReportByRange: (range) => {
    const { salesRecords } = get();
    let start: Date;
    let end: Date;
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
    const filtered = salesRecords.filter((r) => isDateInRange(r.saleDate, start, end));
    return computeReport(filtered, start, end);
  },
}));
