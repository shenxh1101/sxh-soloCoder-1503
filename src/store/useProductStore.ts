import { create } from 'zustand';
import type { Product } from '@/types';
import { getProducts, saveProducts } from '@/utils/storage';
import { generateId } from '@/utils/id';

interface ProductStore {
  products: Product[];
  loadProducts: () => void;
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  updateStock: (id: string, quantity: number) => void;
  getProductById: (id: string) => Product | undefined;
}

export const useProductStore = create<ProductStore>((set, get) => ({
  products: [],

  loadProducts: () => {
    const saved = getProducts();
    set({ products: saved });
  },

  addProduct: (productData) => {
    const { products } = get();
    const now = new Date().toISOString();
    const newProduct: Product = {
      ...productData,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    const updated = [...products, newProduct];
    saveProducts(updated);
    set({ products: updated });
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

  updateStock: (id, quantity) => {
    const { products } = get();
    const updated = products.map((p) =>
      p.id === id
        ? { ...p, stock: Math.max(0, p.stock + quantity), updatedAt: new Date().toISOString() }
        : p
    );
    saveProducts(updated);
    set({ products: updated });
  },

  getProductById: (id) => {
    const { products } = get();
    return products.find((p) => p.id === id);
  },
}));
