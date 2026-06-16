import { useEffect, useState } from 'react';
import { AlertTriangle, Tag, Clock, Check, X } from 'lucide-react';
import Modal from '@/components/Modal';
import { useProductStore } from '@/store/useProductStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { Product } from '@/types';
import { categoryLabels } from '@/types';
import { getDaysRemaining, isExpired, isExpiringSoon } from '@/utils/date';
import { cn } from '@/lib/utils';

export default function Expiry() {
  const { products, loadProducts, updateProduct } = useProductStore();
  const { settings, loadSettings } = useSettingsStore();
  const [expiringProducts, setExpiringProducts] = useState<Product[]>([]);
  const [expiredProducts, setExpiredProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [promotionPrice, setPromotionPrice] = useState('');

  useEffect(() => {
    loadProducts();
    loadSettings();
  }, [loadProducts, loadSettings]);

  useEffect(() => {
    const expiring = products.filter(
      (p) => isExpiringSoon(p.expiryDate, settings.expiryWarningDays) && !isExpired(p.expiryDate)
    );
    const expired = products.filter((p) => isExpired(p.expiryDate));
    setExpiringProducts(expiring);
    setExpiredProducts(expired);
  }, [products, settings.expiryWarningDays]);

  const togglePromotion = (product: Product) => {
    if (!product.isOnPromotion) {
      setSelectedProduct(product);
      setPromotionPrice((product.sellingPrice * 0.8).toFixed(2));
      setShowPromotionModal(true);
    } else {
      updateProduct(product.id, { isOnPromotion: false });
    }
  };

  const confirmPromotion = () => {
    if (!selectedProduct) return;
    const price = parseFloat(promotionPrice);
    if (isNaN(price) || price <= 0) {
      alert('请输入有效的促销价格');
      return;
    }
    updateProduct(selectedProduct.id, {
      isOnPromotion: true,
      sellingPrice: price,
    });
    setShowPromotionModal(false);
    setSelectedProduct(null);
  };

  const getDaysColor = (days: number) => {
    if (days <= 1) return 'text-red-600 bg-red-100';
    if (days <= 3) return 'text-orange-600 bg-orange-100';
    return 'text-yellow-600 bg-yellow-100';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">过期提醒</h1>
        <p className="text-gray-500 mt-1">管理即将过期的商品，及时促销减少损失</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-yellow-500 to-amber-500 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">即将过期</p>
              <p className="text-4xl font-bold mt-1">{expiringProducts.length}</p>
              <p className="text-white/60 text-xs mt-2">≤ {settings.expiryWarningDays} 天</p>
            </div>
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
              <Clock className="w-8 h-8" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-rose-500 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">已过期</p>
              <p className="text-4xl font-bold mt-1">{expiredProducts.length}</p>
              <p className="text-white/60 text-xs mt-2">请及时下架</p>
            </div>
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
              <AlertTriangle className="w-8 h-8" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">促销中</p>
              <p className="text-4xl font-bold mt-1">
                {products.filter((p) => p.isOnPromotion).length}
              </p>
              <p className="text-white/60 text-xs mt-2">进行中的促销</p>
            </div>
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
              <Tag className="w-8 h-8" />
            </div>
          </div>
        </div>
      </div>

      {expiringProducts.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Clock className="w-5 h-5 text-yellow-500" />
              即将过期商品
            </h2>
            <span className="text-sm text-gray-500">还剩 {settings.expiryWarningDays} 天以内</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {expiringProducts.map((product) => {
              const daysRemaining = getDaysRemaining(product.expiryDate);
              return (
                <div
                  key={product.id}
                  className={cn(
                    'border-2 rounded-xl p-5 transition-all duration-300',
                    daysRemaining <= 1
                      ? 'border-red-300 bg-red-50'
                      : daysRemaining <= 3
                      ? 'border-orange-300 bg-orange-50'
                      : 'border-yellow-300 bg-yellow-50'
                  )}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-gray-800 text-lg">{product.name}</h3>
                      <span className="inline-block mt-1 px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">
                        {categoryLabels[product.category]}
                      </span>
                    </div>
                    <span className={cn('px-3 py-1 rounded-full text-sm font-bold', getDaysColor(daysRemaining))}>
                      {daysRemaining} 天
                    </span>
                  </div>

                  <div className="space-y-2 text-sm mb-4">
                    <div className="flex justify-between">
                      <span className="text-gray-500">保质期</span>
                      <span className="text-gray-800">{product.expiryDate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">库存</span>
                      <span className="text-gray-800 font-medium">{product.stock} 件</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">当前售价</span>
                      <span className="text-orange-600 font-bold">¥{product.sellingPrice.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">预计损失</span>
                      <span className="text-red-600 font-medium">
                        ¥{(product.purchasePrice * product.stock).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => togglePromotion(product)}
                    className={cn(
                      'w-full py-3 rounded-xl font-medium transition-all duration-200 flex items-center justify-center gap-2',
                      product.isOnPromotion
                        ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        : 'bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:shadow-lg hover:shadow-orange-200'
                    )}
                  >
                    {product.isOnPromotion ? (
                      <>
                        <X className="w-4 h-4" />
                        取消促销
                      </>
                    ) : (
                      <>
                        <Tag className="w-4 h-4" />
                        设为促销
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {expiredProducts.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              已过期商品
            </h2>
            <span className="text-sm text-red-500">请及时下架处理</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {expiredProducts.map((product) => (
              <div
                key={product.id}
                className="border-2 border-red-300 bg-red-50 rounded-xl p-5 opacity-75"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-800 text-lg line-through">{product.name}</h3>
                    <span className="inline-block mt-1 px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">
                      {categoryLabels[product.category]}
                    </span>
                  </div>
                  <span className="px-3 py-1 bg-red-100 text-red-600 rounded-full text-sm font-bold">
                    已过期
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">过期时间</span>
                    <span className="text-red-600">{product.expiryDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">库存</span>
                    <span className="text-gray-800 font-medium">{product.stock} 件</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">损失金额</span>
                    <span className="text-red-600 font-bold">
                      ¥{(product.purchasePrice * product.stock).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {expiringProducts.length === 0 && expiredProducts.length === 0 && (
        <div className="bg-white rounded-2xl p-12 shadow-sm text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-10 h-10 text-green-500" />
          </div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">太棒了！</h3>
          <p className="text-gray-500">目前没有即将过期或已过期的商品</p>
        </div>
      )}

      <Modal
        isOpen={showPromotionModal}
        onClose={() => setShowPromotionModal(false)}
        title="设置促销价格"
        size="sm"
      >
        {selectedProduct && (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-800">{selectedProduct.name}</h3>
              <p className="text-sm text-gray-500 mt-1">原价：¥{selectedProduct.sellingPrice.toFixed(2)}</p>
              <p className="text-sm text-gray-500">进价：¥{selectedProduct.purchasePrice.toFixed(2)}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">促销价格 (元)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={promotionPrice}
                onChange={(e) => setPromotionPrice(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-center text-2xl font-bold"
                required
              />
              <p className="text-xs text-gray-500 mt-2 text-center">
                建议 8 折：¥{(selectedProduct.sellingPrice * 0.8).toFixed(2)}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowPromotionModal(false)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={confirmPromotion}
                className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-orange-200 transition-all flex items-center justify-center gap-2"
              >
                <Tag className="w-4 h-4" />
                确认促销
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
