export type ProductCategory = 'drink' | 'snack' | 'bread' | 'stationery';

export const categoryLabels: Record<ProductCategory, string> = {
  drink: '饮料',
  snack: '零食',
  bread: '面包',
  stationery: '文具',
};

export const categoryColors: Record<ProductCategory, string> = {
  drink: 'bg-blue-500',
  snack: 'bg-orange-500',
  bread: 'bg-yellow-500',
  stationery: 'bg-purple-500',
};

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  purchaseDate: string;
  expiryDate: string;
  warningThreshold: number;
  isOnPromotion: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseRecord {
  id: string;
  productId: string;
  productName: string;
  category: ProductCategory;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  purchaseDate: string;
  expiryDate: string;
  createdAt: string;
}

export interface SalesRecord {
  id: string;
  productId: string;
  productName: string;
  category: ProductCategory;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  totalAmount: number;
  profit: number;
  isPromotion: boolean;
  saleDate: string;
  createdAt: string;
}

export interface SystemSettings {
  id: string;
  stockWarningThreshold: number;
  expiryWarningDays: number;
  updatedAt: string;
}

export interface WeeklyReportData {
  topSales: {
    productName: string;
    quantity: number;
  }[];
  topProfit: {
    productName: string;
    profit: number;
  }[];
  totalSales: number;
  totalProfit: number;
  totalItems: number;
}

export interface DashboardData {
  todaySales: number;
  todayItems: number;
  lowStockCount: number;
  expiringCount: number;
}
