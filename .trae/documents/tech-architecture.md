## 1. 架构设计

```mermaid
graph TD
    A["React 前端应用"] --> B["Zustand 状态管理"]
    B --> C["LocalStorage 数据持久化"]
    A --> D["React Router 路由"]
    A --> E["Tailwind CSS 样式"]
    A --> F["lucide-react 图标"]
    A --> G["Recharts 图表库"]
    
    subgraph "业务模块"
        H["进货管理"]
        I["销售管理"]
        J["库存管理"]
        K["过期提醒"]
        L["报表中心"]
        M["系统设置"]
    end
    
    A --> H
    A --> I
    A --> J
    A --> K
    A --> L
    A --> M
```

## 2. 技术描述

- **前端框架**：React@18 + TypeScript
- **构建工具**：Vite@5
- **状态管理**：Zustand@4
- **路由管理**：React Router DOM@6
- **样式方案**：Tailwind CSS@3
- **图标库**：lucide-react@0.294
- **图表库**：Recharts@2.10
- **数据存储**：浏览器 LocalStorage（纯前端，无需后端）
- **初始化工具**：vite-init

## 3. 路由定义

| 路由路径 | 页面名称 | 用途 |
|---------|---------|------|
| / | 首页仪表盘 | 数据概览、快捷操作入口 |
| /purchase | 进货管理 | 进货登记、进货记录 |
| /sales | 销售管理 | 快速销售、销售记录 |
| /inventory | 库存管理 | 库存列表、库存预警 |
| /expiry | 过期提醒 | 即将过期商品列表、促销管理 |
| /reports | 报表中心 | 周销售报表、利润分析 |
| /settings | 系统设置 | 预警阈值、数据管理 |

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    PRODUCT {
        string id PK "商品ID"
        string name "商品名称"
        string category "类别：饮料/零食/面包/文具"
        number purchasePrice "进价"
        number sellingPrice "售价"
        number stock "库存数量"
        string purchaseDate "进货日期"
        string expiryDate "保质期"
        number warningThreshold "预警阈值"
        boolean isOnPromotion "是否促销"
        string createdAt "创建时间"
        string updatedAt "更新时间"
    }
    
    PURCHASE_RECORD {
        string id PK "记录ID"
        string productId FK "商品ID"
        string productName "商品名称"
        string category "商品类别"
        number quantity "进货数量"
        number unitPrice "进价"
        number totalAmount "总金额"
        string purchaseDate "进货日期"
        string expiryDate "保质期"
        string createdAt "创建时间"
    }
    
    SALES_RECORD {
        string id PK "记录ID"
        string productId FK "商品ID"
        string productName "商品名称"
        string category "商品类别"
        number quantity "销售数量"
        number unitPrice "售价"
        number costPrice "进价"
        number totalAmount "销售金额"
        number profit "利润"
        boolean isPromotion "是否促销"
        string saleDate "销售日期"
        string createdAt "创建时间"
    }
    
    SYSTEM_SETTINGS {
        string id PK "设置ID"
        number stockWarningThreshold "库存预警阈值（默认10）"
        number expiryWarningDays "过期提醒天数（默认7）"
        string updatedAt "更新时间"
    }
    
    PRODUCT ||--o{ PURCHASE_RECORD : "has"
    PRODUCT ||--o{ SALES_RECORD : "has"
```

### 4.2 TypeScript 类型定义

```typescript
// 商品类别
export type ProductCategory = 'drink' | 'snack' | 'bread' | 'stationery';

// 商品信息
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

// 进货记录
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

// 销售记录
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

// 系统设置
export interface SystemSettings {
  id: string;
  stockWarningThreshold: number;
  expiryWarningDays: number;
  updatedAt: string;
}

// 周报表数据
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

// 仪表盘数据
export interface DashboardData {
  todaySales: number;
  todayItems: number;
  lowStockCount: number;
  expiringCount: number;
}
```

### 4.3 LocalStorage 键定义

| 键名 | 数据类型 | 说明 |
|------|---------|------|
| store_products | Product[] | 商品列表 |
| store_purchase_records | PurchaseRecord[] | 进货记录 |
| store_sales_records | SalesRecord[] | 销售记录 |
| store_settings | SystemSettings | 系统设置 |

## 5. 状态管理设计

### 5.1 Zustand Store 结构

```typescript
// 商品状态管理
interface ProductStore {
  products: Product[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  updateStock: (id: string, quantity: number) => void;
  loadProducts: () => void;
}

// 进货状态管理
interface PurchaseStore {
  purchaseRecords: PurchaseRecord[];
  addPurchaseRecord: (record: Omit<PurchaseRecord, 'id' | 'createdAt'>) => void;
  loadPurchaseRecords: () => void;
}

// 销售状态管理
interface SalesStore {
  salesRecords: SalesRecord[];
  addSalesRecord: (record: Omit<SalesRecord, 'id' | 'createdAt'>) => void;
  loadSalesRecords: () => void;
}

// 设置状态管理
interface SettingsStore {
  settings: SystemSettings;
  updateSettings: (updates: Partial<SystemSettings>) => void;
  loadSettings: () => void;
}
```

## 6. 项目目录结构

```
src/
├── components/          # 公共组件
│   ├── Layout.tsx       # 布局组件
│   ├── Sidebar.tsx      # 侧边栏
│   ├── Header.tsx       # 顶部导航
│   ├── StatCard.tsx     # 统计卡片
│   ├── ProductCard.tsx  # 商品卡片
│   ├── Modal.tsx        # 弹窗组件
│   └── Loading.tsx      # 加载组件
├── pages/               # 页面组件
│   ├── Dashboard.tsx    # 首页仪表盘
│   ├── Purchase.tsx     # 进货管理
│   ├── Sales.tsx        # 销售管理
│   ├── Inventory.tsx    # 库存管理
│   ├── Expiry.tsx       # 过期提醒
│   ├── Reports.tsx      # 报表中心
│   └── Settings.tsx     # 系统设置
├── store/               # 状态管理
│   ├── useProductStore.ts
│   ├── usePurchaseStore.ts
│   ├── useSalesStore.ts
│   └── useSettingsStore.ts
├── types/               # 类型定义
│   └── index.ts
├── utils/               # 工具函数
│   ├── storage.ts       # 本地存储
│   ├── date.ts          # 日期处理
│   └── id.ts            # ID生成
├── App.tsx              # 应用入口
├── main.tsx             # React入口
└── index.css            # 全局样式
```
