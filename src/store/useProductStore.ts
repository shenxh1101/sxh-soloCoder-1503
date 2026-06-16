import { create } from 'zustand';
import type { Product, ProductBatch, AdjustmentType } from '@/types';
import { getProducts, saveProducts } from '@/utils/storage';
import { generateId } from '@/utils/id';
import { useAdjustmentStore } from '@/store/useAdjustmentStore';

interface StockOperationResult {
  success: boolean;
  batchesUsed: { batchId: string; quantity: number; purchasePrice: number }[];
  totalCost: number;
  avgCostPrice: number;
}

interface BatchAdjustResult {
  success: boolean;
  message?: string;
  newQuantity?: number;
}

interface ProductStore {
  products: Product[];
  loadProducts: () => void;
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'batches'> & {
    initialBatch: Omit<ProductBatch, 'id' | 'productId' | 'createdAt'>;
  }) => Product;
  addBatch: (productId: string, batch: Omit<ProductBatch, 'id' | 'productId' | 'createdAt'>) => ProductBatch | null;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  getProductStock: (productId: string) => number;
  consumeStockFEFO: (productId: string, quantity: number) => StockOperationResult;
  adjustBatchQuantity: (productId: string, batchId: string, newQuantity: number, reason?: string) => BatchAdjustResult;
  getProductById: (id: string) => Product | undefined;
  getProductEarliestExpiry: (productId: string) => string | null;
}

export const useProductStore = create<ProductStore>((set, get) => ({
  products: [],

  loadProducts: () => {
    const saved = getProducts();
    const migrated = saved.map((p) => {
      if (!p.batches || !Array.isArray(p.batches)) {
        const legacy = p as any;
        const batches: ProductBatch[] = [];
        if (legacy.stock && legacy.stock > 0) {
          batches.push({
            id: generateId(),
            productId: p.id,
            quantity: legacy.stock,
            purchasePrice: legacy.purchasePrice || 0,
            purchaseDate: legacy.purchaseDate || new Date().toISOString().slice(0, 10),
            expiryDate: legacy.expiryDate || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
            createdAt: p.createdAt || new Date().toISOString(),
          });
        }
        return {
          ...p,
          batches,
          promotionPrice: p.isOnPromotion ? p.sellingPrice : undefined,
        } as Product;
      }
      return p;
    });
    set({ products: migrated });
    if (JSON.stringify(saved) !== JSON.stringify(migrated)) {
      saveProducts(migrated);
    }
  },

  addProduct: (productData) => {
    const { products } = get();
    const now = new Date().toISOString();
    const productId = generateId();
    const newBatch: ProductBatch = {
      id: generateId(),
      productId,
      quantity: productData.initialBatch.quantity,
      purchasePrice: productData.initialBatch.purchasePrice,
      purchaseDate: productData.initialBatch.purchaseDate,
      expiryDate: productData.initialBatch.expiryDate,
      createdAt: now,
    };

    const newProduct: Product = {
      id: productId,
      name: productData.name,
      category: productData.category,
      sellingPrice: productData.sellingPrice,
      warningThreshold: productData.warningThreshold,
      isOnPromotion: productData.isOnPromotion,
      promotionPrice: productData.promotionPrice,
      batches: [newBatch],
      createdAt: now,
      updatedAt: now,
    };

    const updated = [...products, newProduct];
    saveProducts(updated);
    set({ products: updated });
    return newProduct;
  },

  addBatch: (productId, batchData) => {
    const { products } = get();
    const now = new Date().toISOString();
    const newBatch: ProductBatch = {
      id: generateId(),
      productId,
      quantity: batchData.quantity,
      purchasePrice: batchData.purchasePrice,
      purchaseDate: batchData.purchaseDate,
      expiryDate: batchData.expiryDate,
      createdAt: now,
    };

    let created: ProductBatch | null = null;
    const updated = products.map((p) => {
      if (p.id === productId) {
        created = newBatch;
        return {
          ...p,
          batches: [...p.batches, newBatch],
          updatedAt: now,
        };
      }
      return p;
    });

    saveProducts(updated);
    set({ products: updated });
    return created;
  },

  updateProduct: (id, updates) => {
    const { products } = get();
    const updated = products.map((p) =>
      p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
    );
    saveProducts(updated);
    set({ products: updated });
  },

  deleteProduct: (id) => {
    const { products } = get();
    const updated = products.filter((p) => p.id !== id);
    saveProducts(updated);
    set({ products: updated });
  },

  getProductStock: (productId) => {
    const { products } = get();
    const product = products.find((p) => p.id === productId);
    if (!product) return 0;
    return product.batches.reduce((sum, b) => sum + b.quantity, 0);
  },

  consumeStockFEFO: (productId, quantity) => {
    const { products } = get();
    const product = products.find((p) => p.id === productId);
    if (!product) {
      return { success: false, batchesUsed: [], totalCost: 0, avgCostPrice: 0 };
    }

    const totalStock = product.batches.reduce((sum, b) => sum + b.quantity, 0);
    if (quantity > totalStock) {
      return { success: false, batchesUsed: [], totalCost: 0, avgCostPrice: 0 };
    }

    const sortedBatches = [...product.batches].sort((a, b) => {
      const dA = new Date(a.expiryDate).getTime();
      const dB = new Date(b.expiryDate).getTime();
      if (dA !== dB) return dA - dB;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    const batchesUsed: { batchId: string; quantity: number; purchasePrice: number }[] = [];
    let remaining = quantity;
    let totalCost = 0;
    const remainingBatches: ProductBatch[] = [];

    for (const batch of sortedBatches) {
      if (remaining <= 0) {
        remainingBatches.push(batch);
        continue;
      }
      if (batch.quantity <= 0) {
        continue;
      }

      const take = Math.min(remaining, batch.quantity);
      if (take > 0) {
        batchesUsed.push({
          batchId: batch.id,
          quantity: take,
          purchasePrice: batch.purchasePrice,
        });
        totalCost += take * batch.purchasePrice;
        remaining -= take;

        const left = batch.quantity - take;
        if (left > 0) {
          remainingBatches.push({ ...batch, quantity: left });
        }
      } else {
        remainingBatches.push(batch);
      }
    }

    const finalBatches = remainingBatches.sort((a, b) => {
      const dA = new Date(a.expiryDate).getTime();
      const dB = new Date(b.expiryDate).getTime();
      if (dA !== dB) return dA - dB;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    const updated = products.map((p) =>
      p.id === productId
        ? { ...p, batches: finalBatches, updatedAt: new Date().toISOString() }
        : p
    );
    saveProducts(updated);
    set({ products: updated });

    return {
      success: true,
      batchesUsed,
      totalCost,
      avgCostPrice: quantity > 0 ? totalCost / quantity : 0,
    };
  },

  adjustBatchQuantity: (productId, batchId, newQuantity, reason) => {
    if (newQuantity < 0) {
      return { success: false, message: '数量不能为负数' };
    }
    const { products } = get();
    let found = false;
    let finalQty = 0;
    let oldQty = 0;
    let batchPurchasePrice = 0;
    let productName = '';

    const updated = products.map((p) => {
      if (p.id !== productId) return p;
      productName = p.name;
      const newBatches = p.batches
        .map((b) => {
          if (b.id === batchId) {
            found = true;
            oldQty = b.quantity;
            finalQty = newQuantity;
            batchPurchasePrice = b.purchasePrice;
            return { ...b, quantity: newQuantity };
          }
          return b;
        })
        .filter((b) => b.quantity > 0);
      return { ...p, batches: newBatches, updatedAt: new Date().toISOString() };
    });

    if (!found) {
      return { success: false, message: '未找到该批次' };
    }

    saveProducts(updated);
    set({ products: updated });

    const diff = newQuantity - oldQty;
    const costImpact = diff * batchPurchasePrice;
    let adjType: AdjustmentType;
    if (newQuantity === 0 && oldQty > 0) {
      adjType = 'damage';
    } else if (diff < 0) {
      adjType = 'loss';
    } else if (diff > 0) {
      adjType = 'surplus';
    } else {
      return { success: true, newQuantity: finalQty };
    }

    useAdjustmentStore.getState().addRecord({
      productId,
      productName,
      batchId,
      oldQuantity: oldQty,
      newQuantity,
      diff,
      costImpact,
      type: adjType,
      reason: reason || (adjType === 'damage' ? '报损' : adjType === 'loss' ? '盘亏' : '盘盈'),
    });

    return { success: true, newQuantity: finalQty };
  },

  getProductById: (id) => {
    const { products } = get();
    return products.find((p) => p.id === id);
  },

  getProductEarliestExpiry: (productId) => {
    const { products } = get();
    const product = products.find((p) => p.id === productId);
    if (!product || product.batches.length === 0) return null;
    const sorted = [...product.batches].sort(
      (a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
    );
    return sorted[0].expiryDate;
  },
}));
