import { create } from 'zustand';
import type { AdjustmentRecord, AdjustmentSummary, ReportRange } from '@/types';
import { getAdjustmentRecords, saveAdjustmentRecords } from '@/utils/storage';
import { generateId } from '@/utils/id';
import {
  getStartOfWeek, getEndOfWeek, getStartOfLastWeek, getEndOfLastWeek,
  getStartOfMonth, getEndOfMonth, isDateInRange,
} from '@/utils/date';

interface AdjustmentStore {
  records: AdjustmentRecord[];
  loadRecords: () => void;
  addRecord: (record: Omit<AdjustmentRecord, 'id' | 'createdAt'>) => void;
  getSummaryByRange: (range: ReportRange) => AdjustmentSummary;
  getSummaryByMonth: (year: number, month: number) => AdjustmentSummary;
}

function summarize(records: AdjustmentRecord[]): AdjustmentSummary {
  let totalLossQty = 0;
  let totalLossCost = 0;
  let totalSurplusQty = 0;
  let totalSurplusCost = 0;
  let totalDamageQty = 0;
  let totalDamageCost = 0;

  records.forEach((r) => {
    if (r.type === 'damage') {
      totalDamageQty += Math.abs(r.diff);
      totalDamageCost += Math.abs(r.costImpact);
    } else if (r.type === 'loss') {
      totalLossQty += Math.abs(r.diff);
      totalLossCost += Math.abs(r.costImpact);
    } else if (r.type === 'surplus') {
      totalSurplusQty += Math.abs(r.diff);
      totalSurplusCost += Math.abs(r.costImpact);
    }
  });

  return {
    totalLossQty,
    totalLossCost,
    totalSurplusQty,
    totalSurplusCost,
    totalDamageQty,
    totalDamageCost,
    netImpact: totalSurplusCost - totalLossCost - totalDamageCost,
    records,
  };
}

export const useAdjustmentStore = create<AdjustmentStore>((set, get) => ({
  records: [],

  loadRecords: () => {
    set({ records: getAdjustmentRecords() });
  },

  addRecord: (recordData) => {
    const { records } = get();
    const newRecord: AdjustmentRecord = {
      ...recordData,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    const updated = [newRecord, ...records];
    saveAdjustmentRecords(updated);
    set({ records: updated });
  },

  getSummaryByRange: (range) => {
    const { records } = get();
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
    const filtered = records.filter((r) => isDateInRange(r.createdAt, start, end));
    return summarize(filtered);
  },

  getSummaryByMonth: (year, month) => {
    const { records } = get();
    const start = getStartOfMonth(new Date(year, month - 1));
    const end = getEndOfMonth(new Date(year, month - 1));
    const filtered = records.filter((r) => isDateInRange(r.createdAt, start, end));
    return summarize(filtered);
  },
}));
