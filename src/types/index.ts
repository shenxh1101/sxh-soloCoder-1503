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

export interface ProductBatch {
  id: string;
  productId: string;
  quantity: number;
  purchasePrice: number;
  purchaseDate: string;
  expiryDate: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  sellingPrice: number;
  warningThreshold: number;
  isOnPromotion: boolean;
  promotionPrice?: number;
  batches: ProductBatch[];
  createdAt: string;
  updatedAt: string;
}

export type PaymentStatus = 'paid' | 'partial' | 'unpaid';

export interface PurchaseRecord {
  id: string;
  productId: string;
  batchId: string;
  productName: string;
  category: ProductCategory;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  supplier: string;
  paymentStatus: PaymentStatus;
  amountPaid: number;
  purchaseDate: string;
  expiryDate: string;
  createdAt: string;
}

export interface BatchUsedItem {
  batchId: string;
  quantity: number;
  purchasePrice: number;
}

export interface SalesRecord {
  id: string;
  productId: string;
  batchId?: string;
  batchesUsed?: BatchUsedItem[];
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

export interface DailyTrendItem {
  date: string;
  sales: number;
  cost: number;
  profit: number;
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
  categoryStats: {
    category: ProductCategory;
    categoryName: string;
    quantity: number;
    profit: number;
    sales: number;
  }[];
  dailyTrend: DailyTrendItem[];
  totalSales: number;
  totalProfit: number;
  totalItems: number;
  totalCost: number;
}

export interface DashboardData {
  todaySales: number;
  todayItems: number;
  lowStockCount: number;
  expiringCount: number;
}

export type ReportRange = 'thisWeek' | 'lastWeek' | 'thisMonth';

export type AdjustmentType = 'loss' | 'surplus' | 'damage';

export interface AdjustmentRecord {
  id: string;
  productId: string;
  productName: string;
  batchId: string;
  oldQuantity: number;
  newQuantity: number;
  diff: number;
  costImpact: number;
  type: AdjustmentType;
  reason: string;
  createdAt: string;
}

export interface AdjustmentSummary {
  totalLossQty: number;
  totalLossCost: number;
  totalSurplusQty: number;
  totalSurplusCost: number;
  totalDamageQty: number;
  totalDamageCost: number;
  netImpact: number;
  records: AdjustmentRecord[];
}
