import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DollarSign, Package, AlertTriangle, Clock, PackagePlus, ShoppingCart,
  ChevronRight, Tag, X, ArrowRight
} from 'lucide-react';
import StatCard from '@/components/StatCard';
import Modal from '@/components/Modal';
import { useSalesStore } from '@/store/useSalesStore';
import { useProductStore } from '@/store/useProductStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { isExpiringSoon, isExpired, getDaysRemaining, formatDate } from '@/utils/date';
import { getExpiryAlertLastDate, setExpiryAlertLastDate } from '@/utils/storage';
import type { DashboardData, ProductBatch } from '@/types';
import { categoryLabels } from '@/types';
import { cn } from '@/lib/utils';

interface ExpiringItem {
  productId: string;
  productName: string;
  category: any;
  batch: ProductBatch;
  daysRemaining: number;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { salesRecords, loadSalesRecords, getTodaySales } = useSalesStore();
  const { products, loadProducts, getProductStock } = useProductStore();
  const { settings, loadSettings } = useSettingsStore();
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    todaySales: 0,
    todayItems: 0,
    lowStockCount: 0,
    expiringCount: 0,
  });
  const [expiringAlertItems, setExpiringAlertItems] = useState<ExpiringItem[]>([]);
  const [showExpiryModal, setShowExpiryModal] = useState(false);

  useEffect(() => {
    loadSalesRecords();
    loadProducts();
    loadSettings();
  }, [loadSalesRecords, loadProducts, loadSettings]);

  useEffect(() => {
    const todayData = getTodaySales();

    const lowStockCount = products.filter(
      (p) => {
        const stock = getProductStock(p.id);
        return stock <= settings.stockWarningThreshold && stock > 0;
      }
    ).length;

    const expiringBatches: ExpiringItem[] = [];
    products.forEach((p) => {
      p.batches.forEach((batch) => {
        if (batch.quantity > 0 && isExpiringSoon(batch.expiryDate, settings.expiryWarningDays) && !isExpired(batch.expiryDate)) {
          expiringBatches.push({
            productId: p.id,
            productName: p.name,
            category: p.category,
            batch,
            daysRemaining: getDaysRemaining(batch.expiryDate),
          });
        }
      });
    });
    expiringBatches.sort((a, b) => a.daysRemaining - b.daysRemaining);

    setDashboardData({
      todaySales: todayData.totalSales,
      todayItems: todayData.totalItems,
      lowStockCount,
      expiringCount: expiringBatches.length,
    });
    setExpiringAlertItems(expiringBatches);

    const today = formatDate(new Date());
    if (expiringBatches.length > 0 && getExpiryAlertLastDate() !== today) {
      setShowExpiryModal(true);
    }
  }, [products, salesRecords, settings, getTodaySales, getProductStock]);

  const dismissExpiryAlert = () => {
    setExpiryAlertLastDate(formatDate(new Date()));
    setShowExpiryModal(false);
  };

  const goToPromotion = () => {
    setExpiryAlertLastDate(formatDate(new Date()));
    setShowExpiryModal(false);
    navigate('/expiry');
  };

  const statCards = [
    {
      title: '今日销售额',
      value: `¥${dashboardData.todaySales.toFixed(2)}`,
      icon: DollarSign,
      gradient: 'bg-gradient-to-br from-orange-500 to-orange-600',
      onClick: () => navigate('/sales'),
    },
    {
      title: '今日销量',
      value: `${dashboardData.todayItems} 件`,
      icon: Package,
      gradient: 'bg-gradient-to-br from-blue-500 to-blue-600',
      onClick: () => navigate('/sales'),
    },
    {
      title: '库存预警',
      value: `${dashboardData.lowStockCount} 种`,
      icon: AlertTriangle,
      gradient: 'bg-gradient-to-br from-amber-500 to-amber-600',
      onClick: () => navigate('/inventory'),
    },
    {
      title: '即将过期',
      value: `${dashboardData.expiringCount} 批次`,
      icon: Clock,
      gradient: 'bg-gradient-to-br from-red-500 to-red-600',
      onClick: () => navigate('/expiry'),
    },
  ];

  const recentProducts = products.slice(0, 6);

  const getDaysColor = (days: number) => {
    if (days <= 1) return 'text-red-600 bg-red-100';
    if (days <= 3) return 'text-orange-600 bg-orange-100';
    return 'text-yellow-600 bg-yellow-100';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">首页概览</h1>
        <p className="text-gray-500 mt-1">欢迎回来，这是您的小卖部今日经营数据</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => (
          <StatCard key={index} {...card} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-800">快捷操作</h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => navigate('/purchase')}
              className="flex flex-col items-center gap-3 p-6 bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl hover:shadow-md transition-all duration-300 group"
            >
              <div className="w-14 h-14 bg-orange-500 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <PackagePlus className="w-7 h-7 text-white" />
              </div>
              <div className="text-center">
                <p className="font-semibold text-gray-800">商品进货</p>
                <p className="text-xs text-gray-500 mt-1">登记新进货商品</p>
              </div>
            </button>
            <button
              onClick={() => navigate('/sales')}
              className="flex flex-col items-center gap-3 p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl hover:shadow-md transition-all duration-300 group"
            >
              <div className="w-14 h-14 bg-green-500 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <ShoppingCart className="w-7 h-7 text-white" />
              </div>
              <div className="text-center">
                <p className="font-semibold text-gray-800">快速销售</p>
                <p className="text-xs text-gray-500 mt-1">点击商品进行销售</p>
              </div>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-800">最近商品</h2>
            <button
              onClick={() => navigate('/inventory')}
              className="text-sm text-orange-600 hover:text-orange-700 flex items-center gap-1"
            >
              查看全部 <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-3">
            {recentProducts.length > 0 ? (
              recentProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div>
                    <p className="font-medium text-gray-800">{product.name}</p>
                    <p className="text-xs text-gray-500">
                      库存: {getProductStock(product.id)} 件
                      {product.batches.length > 1 && ` · ${product.batches.length} 个批次`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-orange-600">
                      ¥{(product.isOnPromotion && product.promotionPrice ? product.promotionPrice : product.sellingPrice).toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-500">售价</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-400">
                <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>暂无商品，快去进货吧！</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal isOpen={showExpiryModal} onClose={dismissExpiryAlert} title="临期商品提醒" size="lg">
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-yellow-50 rounded-xl">
            <AlertTriangle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-gray-800">发现 {expiringAlertItems.length} 个批次即将过期</p>
              <p className="text-sm text-gray-600 mt-1">
                请及时处理这些商品，建议设置促销减少损失。点击下方按钮直接跳转处理。
              </p>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto space-y-2">
            {expiringAlertItems.map((item, idx) => (
              <div
                key={`${item.productId}-${item.batch.id}-${idx}`}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-800">{item.productName}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {categoryLabels[item.category]} · 剩 {item.batch.quantity} 件 · 到期 {item.batch.expiryDate}
                  </p>
                </div>
                <span className={cn('px-3 py-1 rounded-full text-sm font-bold', getDaysColor(item.daysRemaining))}>
                  剩 {item.daysRemaining} 天
                </span>
              </div>
            ))}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={dismissExpiryAlert}
              className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
            >
              <X className="w-4 h-4" />
              稍后处理（今日不再提醒）
            </button>
            <button
              onClick={goToPromotion}
              className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-orange-200 transition-all flex items-center justify-center gap-2"
            >
              <Tag className="w-4 h-4" />
              去处理促销
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
