import { create } from 'zustand';
import type { SalesRecord, WeeklyReportData } from '@/types';
import { getSalesRecords, saveSalesRecords } from '@/utils/storage';
import { generateId } from '@/utils/id';
import { getStartOfWeek, getEndOfWeek, isDateInRange, isToday } from '@/utils/date';

interface SalesStore {
  salesRecords: SalesRecord[];
  loadSalesRecords: () => void;
  addSalesRecord: (record: Omit<SalesRecord, 'id' | 'createdAt'>) => void;
  getTodaySales: () => { totalSales: number; totalItems: number };
  getWeeklyReport: () => WeeklyReportData;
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

    const weekRecords = salesRecords.filter((r) =>
      isDateInRange(r.saleDate, startOfWeek, endOfWeek)
    );

    const salesByProduct = new Map<string, number>();
    const profitByProduct = new Map<string, number>();
    let totalSales = 0;
    let totalProfit = 0;
    let totalItems = 0;

    weekRecords.forEach((r) => {
      salesByProduct.set(
        r.productName,
        (salesByProduct.get(r.productName) || 0) + r.quantity
      );
      profitByProduct.set(
        r.productName,
        (profitByProduct.get(r.productName) || 0) + r.profit
      );
      totalSales += r.totalAmount;
      totalProfit += r.profit;
      totalItems += r.quantity;
    });

    const topSales = Array.from(salesByProduct.entries())
      .map(([productName, quantity]) => ({ productName, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    const topProfit = Array.from(profitByProduct.entries())
      .map(([productName, profit]) => ({ productName, profit }))
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 5);

    return { topSales, topProfit, totalSales, totalProfit, totalItems };
  },
}));
