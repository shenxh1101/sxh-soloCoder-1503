import { create } from 'zustand';
import type { Product, ProductBatch } from '@/types';
import { getProducts, saveProducts } from '@/utils/storage';
import { generateId } from '@/utils/id';

interface StockOperationResult {
  success: boolean;
  batchesUsed: { batchId: string; quantity: number; purchasePrice: number }[];
  totalCost: number;
  avgCostPrice: number;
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
      return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
    });

    const batchesUsed: { batchId: string; quantity: number; purchasePrice: number }[] = [];
    let remaining = quantity;
    let totalCost = 0;

    const updatedBatches = product.batches.map((batch) => {
      if (remaining <= 0) return batch;
      const sorted = sortedBatches.find((sb) => sb.id === batch.id);
      if (!sorted) return batch;
      if (sorted.quantity <= 0) return batch;

      const take = Math.min(remaining, sorted.quantity);
      if (take > 0) {
        batchesUsed.push({
          batchId: batch.id,
          quantity: take,
          purchasePrice: batch.purchasePrice,
        });
        totalCost += take * batch.purchasePrice;
        remaining -= take;
        return { ...batch, quantity: batch.quantity - take };
      }
      return batch;
    }).filter((b) => b.quantity > 0);

    const updated = products.map((p) =>
      p.id === productId
        ? { ...p, batches: updatedBatches, updatedAt: new Date().toISOString() }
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
