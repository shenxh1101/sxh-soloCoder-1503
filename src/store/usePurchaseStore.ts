import { create } from 'zustand';
import type { PurchaseRecord, PaymentStatus } from '@/types';
import { getPurchaseRecords, savePurchaseRecords } from '@/utils/storage';
import { generateId } from '@/utils/id';
import { getStartOfMonth, getEndOfMonth, isDateInRange } from '@/utils/date';

interface SupplierSummary {
  supplier: string;
  totalAmount: number;
  totalPaid: number;
  totalUnpaid: number;
  recordCount: number;
}

interface PurchaseStore {
  purchaseRecords: PurchaseRecord[];
  loadPurchaseRecords: () => void;
  addPurchaseRecord: (record: Omit<PurchaseRecord, 'id' | 'createdAt'>) => void;
  updatePaymentStatus: (recordId: string, status: PaymentStatus, amountPaid: number) => void;
  getSupplierSummaries: (month?: string) => SupplierSummary[];
  getMonthlySummary: (year: number, month: number) => {
    totalPurchase: number;
    totalPaid: number;
    totalUnpaid: number;
  };
}

function migrateRecord(r: any): PurchaseRecord {
  return {
    ...r,
    supplier: r.supplier || '',
    paymentStatus: r.paymentStatus || 'paid',
    amountPaid: r.amountPaid ?? (r.paymentStatus === 'paid' ? r.totalAmount : 0),
  };
}

export const usePurchaseStore = create<PurchaseStore>((set, get) => ({
  purchaseRecords: [],

  loadPurchaseRecords: () => {
    const saved = getPurchaseRecords();
    const migrated = saved.map(migrateRecord);
    set({ purchaseRecords: migrated });
    if (JSON.stringify(saved) !== JSON.stringify(migrated)) {
      savePurchaseRecords(migrated);
    }
  },

  addPurchaseRecord: (recordData) => {
    const { purchaseRecords } = get();
    const newRecord: PurchaseRecord = {
      ...recordData,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    const updated = [newRecord, ...purchaseRecords];
    savePurchaseRecords(updated);
    set({ purchaseRecords: updated });
  },

  updatePaymentStatus: (recordId, status, amountPaid) => {
    const { purchaseRecords } = get();
    const updated = purchaseRecords.map((r) =>
      r.id === recordId ? { ...r, paymentStatus: status, amountPaid } : r
    );
    savePurchaseRecords(updated);
    set({ purchaseRecords: updated });
  },

  getSupplierSummaries: (month) => {
    const { purchaseRecords } = get();
    let records = purchaseRecords;
    if (month) {
      const [yearStr, monthStr] = month.split('-');
      const start = getStartOfMonth(new Date(parseInt(yearStr), parseInt(monthStr) - 1));
      const end = getEndOfMonth(new Date(parseInt(yearStr), parseInt(monthStr) - 1));
      records = purchaseRecords.filter((r) => isDateInRange(r.purchaseDate, start, end));
    }
    const map = new Map<string, SupplierSummary>();
    records.forEach((r) => {
      const sup = r.supplier || '未指定';
      if (!map.has(sup)) {
        map.set(sup, {
          supplier: sup,
          totalAmount: 0,
          totalPaid: 0,
          totalUnpaid: 0,
          recordCount: 0,
        });
      }
      const s = map.get(sup)!;
      s.totalAmount += r.totalAmount;
      s.totalPaid += r.amountPaid;
      s.totalUnpaid += r.totalAmount - r.amountPaid;
      s.recordCount += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.totalAmount - a.totalAmount);
  },

  getMonthlySummary: (year, month) => {
    const { purchaseRecords } = get();
    const start = getStartOfMonth(new Date(year, month - 1));
    const end = getEndOfMonth(new Date(year, month - 1));
    const filtered = purchaseRecords.filter((r) => isDateInRange(r.purchaseDate, start, end));
    const totalPurchase = filtered.reduce((s, r) => s + r.totalAmount, 0);
    const totalPaid = filtered.reduce((s, r) => s + r.amountPaid, 0);
    return {
      totalPurchase,
      totalPaid,
      totalUnpaid: totalPurchase - totalPaid,
    };
  },
}));
