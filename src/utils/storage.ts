import type { Product, PurchaseRecord, SalesRecord, SystemSettings } from '@/types';

const STORAGE_KEYS = {
  PRODUCTS: 'store_products',
  PURCHASE_RECORDS: 'store_purchase_records',
  SALES_RECORDS: 'store_sales_records',
  SETTINGS: 'store_settings',
  EXPIRY_ALERT_DATE: 'store_expiry_alert_date',
};

export function getProducts(): Product[] {
  const data = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
  return data ? JSON.parse(data) : [];
}

export function saveProducts(products: Product[]): void {
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
}

export function getPurchaseRecords(): PurchaseRecord[] {
  const data = localStorage.getItem(STORAGE_KEYS.PURCHASE_RECORDS);
  return data ? JSON.parse(data) : [];
}

export function savePurchaseRecords(records: PurchaseRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.PURCHASE_RECORDS, JSON.stringify(records));
}

export function getSalesRecords(): SalesRecord[] {
  const data = localStorage.getItem(STORAGE_KEYS.SALES_RECORDS);
  return data ? JSON.parse(data) : [];
}

export function saveSalesRecords(records: SalesRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.SALES_RECORDS, JSON.stringify(records));
}

export function getSettings(): SystemSettings | null {
  const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  return data ? JSON.parse(data) : null;
}

export function saveSettings(settings: SystemSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function exportData(): string {
  const data = {
    products: getProducts(),
    purchaseRecords: getPurchaseRecords(),
    salesRecords: getSalesRecords(),
    settings: getSettings(),
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
}

export function importData(jsonString: string): boolean {
  try {
    const data = JSON.parse(jsonString);
    if (data.products) saveProducts(data.products);
    if (data.purchaseRecords) savePurchaseRecords(data.purchaseRecords);
    if (data.salesRecords) saveSalesRecords(data.salesRecords);
    if (data.settings) saveSettings(data.settings);
    return true;
  } catch {
    return false;
  }
}

export function clearAllData(): void {
  Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
}

export function getExpiryAlertLastDate(): string | null {
  return localStorage.getItem(STORAGE_KEYS.EXPIRY_ALERT_DATE);
}

export function setExpiryAlertLastDate(dateStr: string): void {
  localStorage.setItem(STORAGE_KEYS.EXPIRY_ALERT_DATE, dateStr);
}
