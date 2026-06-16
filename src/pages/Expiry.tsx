import { useEffect, useState } from 'react';
import { AlertTriangle, Tag, Clock, Check, X, Layers } from 'lucide-react';
import Modal from '@/components/Modal';
import { useProductStore } from '@/store/useProductStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { Product, ProductBatch } from '@/types';
import { categoryLabels } from '@/types';
import { getDaysRemaining, isExpired, isExpiringSoon } from '@/utils/date';
import { cn } from '@/lib/utils';

interface BatchItem {
  product: Product;
  batch: ProductBatch;
  daysRemaining: number;
}

export default function Expiry() {
  const { products, loadProducts, updateProduct } = useProductStore();
  const { settings, loadSettings } = useSettingsStore();
  const [expiringItems, setExpiringItems] = useState<BatchItem[]>([]);
  const [expiredItems, setExpiredItems] = useState<BatchItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<BatchItem | null>(null);
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [promotionPrice, setPromotionPrice] = useState('');

  useEffect(() => {
    loadProducts();
    loadSettings();
  }, [loadProducts, loadSettings]);

  useEffect(() => {
    const expiring: BatchItem[] = [];
    const expired: BatchItem[] = [];
    products.forEach((product) => {
      product.batches.forEach((batch) => {
        if (batch.quantity <= 0) return;
        if (isExpired(batch.expiryDate)) {
          expired.push({ product, batch, daysRemaining: getDaysRemaining(batch.expiryDate) });
        } else if (isExpiringSoon(batch.expiryDate, settings.expiryWarningDays)) {
          expiring.push({ product, batch, daysRemaining: getDaysRemaining(batch.expiryDate) });
        }
      });
    });
    expiring.sort((a, b) => a.daysRemaining - b.daysRemaining);
    expired.sort((a, b) => a.daysRemaining - b.daysRemaining);
    setExpiringItems(expiring);
    setExpiredItems(expired);
  }, [products, settings.expiryWarningDays]);

  const togglePromotion = (item: BatchItem) => {
    if (!item.product.isOnPromotion) {
      setSelectedItem(item);
      setPromotionPrice((item.product.sellingPrice * 0.8).toFixed(2));
      setShowPromotionModal(true);
    } else {
      updateProduct(item.product.id, { isOnPromotion: false, promotionPrice: undefined });
    }
  };

  const confirmPromotion = () => {
    if (!selectedItem) return;
    const price = parseFloat(promotionPrice);
    if (isNaN(price) || price <= 0) {
      alert('请输入有效的促销价格');
      return;
    }
    updateProduct(selectedItem.product.id, {
      isOnPromotion: true,
      promotionPrice: price,
    });
    setShowPromotionModal(false);
    setSelectedItem(null);
  };

  const getDaysColor = (days: number) => {
    if (days <= 1) return 'text-red-600 bg-red-100';
    if (days <= 3) return 'text-orange-600 bg-orange-100';
    return 'text-yellow-600 bg-yellow-100';
  };

  const promotionCount = products.filter((p) => p.isOnPromotion).length;

  const expiringGroupedByProduct = new Map<string, BatchItem[]>();
  expiringItems.forEach((item) => {
    if (!expiringGroupedByProduct.has(item.product.id)) {
      expiringGroupedByProduct.set(item.product.id, []);
    }
    expiringGroupedByProduct.get(item.product.id)!.push(item);
  });

  const expiredGroupedByProduct = new Map<string, BatchItem[]>();
  expiredItems.forEach((item) => {
    if (!expiredGroupedByProduct.has(item.product.id)) {
      expiredGroupedByProduct.set(item.product.id, []);
    }
    expiredGroupedByProduct.get(item.product.id)!.push(item);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">过期提醒</h1>
        <p className="text-gray-500 mt-1">按批次查看临期商品，及时促销减少损失</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-yellow-500 to-amber-500 rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">即将过期</p>
              <p className="text-4xl font-bold mt-1">{expiringItems.length}</p>
              <p className="text-white/60 text-xs mt-2">≤ {settings.expiryWarningDays} 天 · 按批次</p>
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
              <p className="text-4xl font-bold mt-1">{expiredItems.length}</p>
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
              <p className="text-4xl font-bold mt-1">{promotionCount}</p>
              <p className="text-white/60 text-xs mt-2">进行中的促销</p>
            </div>
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
              <Tag className="w-8 h-8" />
            </div>
          </div>
        </div>
      </div>

      {expiringGroupedByProduct.size > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Clock className="w-5 h-5 text-yellow-500" />
              即将过期商品（按批次）
            </h2>
            <span className="text-sm text-gray-500">还剩 {settings.expiryWarningDays} 天以内</span>
          </div>

          <div className="space-y-4">
            {Array.from(expiringGroupedByProduct.entries()).map(([productId, items]) => {
              const product = items[0].product;
              const totalQty = items.reduce((s, it) => s + it.batch.quantity, 0);
              return (
                <div
                  key={productId}
                  className={cn(
                    'border-2 rounded-xl p-5 transition-all duration-300',
                    items[0].daysRemaining <= 1
                      ? 'border-red-300 bg-red-50'
                      : items[0].daysRemaining <= 3
                      ? 'border-orange-300 bg-orange-50'
                      : 'border-yellow-300 bg-yellow-50'
                  )}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-800 text-lg">{product.name}</h3>
                        <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">
                          {categoryLabels[product.category]}
                        </span>
                        {product.isOnPromotion && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-500 text-white rounded-full text-xs">
                            <Tag className="w-3 h-3" />促销中
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                        <Layers className="w-3 h-3" />
                        共 {items.length} 个临期批次，合计 {totalQty} 件
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                    {items.map((it) => (
                      <div key={it.batch.id} className="bg-white/80 rounded-lg p-3 border border-white">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs text-gray-500">批次 {it.batch.id.slice(0, 8)}</span>
                          <span className={cn('px-3 py-1 rounded-full text-sm font-bold', getDaysColor(it.daysRemaining))}>
                            剩 {it.daysRemaining} 天
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1 text-sm">
                          <div><span className="text-gray-500">数量：</span><span className="font-medium">{it.batch.quantity} 件</span></div>
                          <div><span className="text-gray-500">进价：</span><span>¥{it.batch.purchasePrice.toFixed(2)}</span></div>
                          <div className="col-span-2"><span className="text-gray-500">到期：</span><span>{it.batch.expiryDate}</span></div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/60">
                    <div className="text-sm">
                      <span className="text-gray-500">当前售价：</span>
                      <span className="font-bold text-orange-600">
                        ¥{(product.isOnPromotion && product.promotionPrice ? product.promotionPrice : product.sellingPrice).toFixed(2)}
                      </span>
                      {product.isOnPromotion && product.promotionPrice && (
                        <span className="ml-2 text-xs text-gray-400 line-through">¥{product.sellingPrice.toFixed(2)}</span>
                      )}
                      <span className="mx-2 text-gray-300">|</span>
                      <span className="text-gray-500">潜在损失：</span>
                      <span className="font-medium text-red-600">
                        ¥{items.reduce((s, it) => s + it.batch.purchasePrice * it.batch.quantity, 0).toFixed(2)}
                      </span>
                    </div>
                    <button
                      onClick={() => togglePromotion(items[0])}
                      className={cn(
                        'py-2 px-5 rounded-xl font-medium transition-all duration-200 flex items-center gap-2',
                        product.isOnPromotion
                          ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          : 'bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:shadow-lg hover:shadow-orange-200'
                      )}
                    >
                      {product.isOnPromotion ? (
                        <><X className="w-4 h-4" />取消促销</>
                      ) : (
                        <><Tag className="w-4 h-4" />设为促销</>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {expiredGroupedByProduct.size > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              已过期商品（按批次）
            </h2>
            <span className="text-sm text-red-500">请及时下架处理</span>
          </div>

          <div className="space-y-4">
            {Array.from(expiredGroupedByProduct.entries()).map(([productId, items]) => {
              const product = items[0].product;
              const totalQty = items.reduce((s, it) => s + it.batch.quantity, 0);
              return (
                <div
                  key={productId}
                  className="border-2 border-red-300 bg-red-50 rounded-xl p-5 opacity-90"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-800 text-lg line-through">{product.name}</h3>
                        <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">
                          {categoryLabels[product.category]}
                        </span>
                        <span className="px-3 py-1 bg-red-100 text-red-600 rounded-full text-sm font-bold">
                          已过期
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        共 {items.length} 个批次，合计 {totalQty} 件
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-3">
                    {items.map((it) => (
                      <div key={it.batch.id} className="bg-white/60 rounded-lg p-3 border border-red-200">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs text-gray-500">批次 {it.batch.id.slice(0, 8)}</span>
                          <span className="px-3 py-1 rounded-full text-sm font-bold text-red-600 bg-red-100">
                            过期 {Math.abs(it.daysRemaining)} 天
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1 text-sm">
                          <div><span className="text-gray-500">数量：</span><span className="font-medium">{it.batch.quantity} 件</span></div>
                          <div><span className="text-gray-500">进价：</span><span>¥{it.batch.purchasePrice.toFixed(2)}</span></div>
                          <div className="col-span-2"><span className="text-gray-500">到期：</span><span>{it.batch.expiryDate}</span></div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="text-sm pt-2">
                    <span className="text-gray-500">损失金额：</span>
                    <span className="font-bold text-red-600">
                      ¥{items.reduce((s, it) => s + it.batch.purchasePrice * it.batch.quantity, 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {expiringItems.length === 0 && expiredItems.length === 0 && (
        <div className="bg-white rounded-2xl p-12 shadow-sm text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-10 h-10 text-green-500" />
          </div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">太棒了！</h3>
          <p className="text-gray-500">目前没有即将过期或已过期的批次</p>
        </div>
      )}

      <Modal
        isOpen={showPromotionModal}
        onClose={() => setShowPromotionModal(false)}
        title="设置促销价格"
        size="sm"
      >
        {selectedItem && (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-800">{selectedItem.product.name}</h3>
              <p className="text-xs text-gray-500 mt-1">
                批次 {selectedItem.batch.id.slice(0, 8)} · 剩 {selectedItem.daysRemaining} 天 · {selectedItem.batch.quantity} 件
              </p>
              <p className="text-sm text-gray-500 mt-2">原价：¥{selectedItem.product.sellingPrice.toFixed(2)}</p>
              <p className="text-sm text-gray-500">批次进价：¥{selectedItem.batch.purchasePrice.toFixed(2)}</p>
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
                建议 8 折：¥{(selectedItem.product.sellingPrice * 0.8).toFixed(2)}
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
