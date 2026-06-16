import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DollarSign, Package, AlertTriangle, Clock, PackagePlus, ShoppingCart, ChevronRight } from 'lucide-react';
import StatCard from '@/components/StatCard';
import { useSalesStore } from '@/store/useSalesStore';
import { useProductStore } from '@/store/useProductStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { isExpiringSoon, isExpired } from '@/utils/date';
import type { DashboardData } from '@/types';

export default function Dashboard() {
  const navigate = useNavigate();
  const { salesRecords, loadSalesRecords, getTodaySales } = useSalesStore();
  const { products, loadProducts } = useProductStore();
  const { settings, loadSettings } = useSettingsStore();
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    todaySales: 0,
    todayItems: 0,
    lowStockCount: 0,
    expiringCount: 0,
  });

  useEffect(() => {
    loadSalesRecords();
    loadProducts();
    loadSettings();
  }, [loadSalesRecords, loadProducts, loadSettings]);

  useEffect(() => {
    const todayData = getTodaySales();
    const lowStockCount = products.filter(
      (p) => p.stock <= settings.stockWarningThreshold && p.stock > 0
    ).length;
    const expiringCount = products.filter(
      (p) => isExpiringSoon(p.expiryDate, settings.expiryWarningDays) && !isExpired(p.expiryDate)
    ).length;

    setDashboardData({
      todaySales: todayData.totalSales,
      todayItems: todayData.totalItems,
      lowStockCount,
      expiringCount,
    });
  }, [products, salesRecords, settings, getTodaySales]);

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
      value: `${dashboardData.expiringCount} 种`,
      icon: Clock,
      gradient: 'bg-gradient-to-br from-red-500 to-red-600',
      onClick: () => navigate('/expiry'),
    },
  ];

  const recentProducts = products.slice(0, 6);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">首页概览</h1>
        <p className="text-gray-500 mt-1">欢迎回来，这是您的小卖部今日经营数据</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => (
          <StatCard
            key={index}
            {...card}
          />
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
                    <p className="text-xs text-gray-500">库存: {product.stock} 件</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-orange-600">¥{product.sellingPrice.toFixed(2)}</p>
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
    </div>
  );
}
