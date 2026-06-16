import { create } from 'zustand';
import type { PurchaseRecord } from '@/types';
import { getPurchaseRecords, savePurchaseRecords } from '@/utils/storage';
import { generateId } from '@/utils/id';

interface PurchaseStore {
  purchaseRecords: PurchaseRecord[];
  loadPurchaseRecords: () => void;
  addPurchaseRecord: (record: Omit<PurchaseRecord, 'id' | 'createdAt'>) => void;
}

export const usePurchaseStore = create<PurchaseStore>((set, get) => ({
  purchaseRecords: [],

  loadPurchaseRecords: () => {
    const saved = getPurchaseRecords();
    set({ purchaseRecords: saved });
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
}));
