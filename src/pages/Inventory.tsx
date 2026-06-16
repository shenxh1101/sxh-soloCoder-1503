import { useEffect, useState } from 'react';
import { Search, Filter, Warehouse, AlertTriangle, Edit2, Trash2, ChevronDown, ChevronUp, Settings, TrendingDown } from 'lucide-react';
import Modal from '@/components/Modal';
import { useProductStore } from '@/store/useProductStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { Product, ProductCategory, ProductBatch } from '@/types';
import { categoryLabels } from '@/types';
import { getDaysRemaining, isExpired } from '@/utils/date';
import { cn } from '@/lib/utils';

export default function Inventory() {
  const { products, loadProducts, updateProduct, deleteProduct, getProductStock, adjustBatchQuantity } = useProductStore();
  const { settings, loadSettings } = useSettingsStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'all'>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'normal'>('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null);
  const [adjustingBatch, setAdjustingBatch] = useState<{ product: Product; batch: ProductBatch } | null>(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [editForm, setEditForm] = useState({
    name: '',
    sellingPrice: '',
    warningThreshold: '',
  });

  useEffect(() => {
    loadProducts();
    loadSettings();
  }, [loadProducts, loadSettings]);

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
    const stock = getProductStock(product.id);
    const matchesStock = stockFilter === 'all'
      ? true
      : stockFilter === 'low'
      ? stock <= settings.stockWarningThreshold
      : stock > settings.stockWarningThreshold;
    return matchesSearch && matchesCategory && matchesStock;
  });

  const lowStockCount = products.filter(
    (p) => {
      const stock = getProductStock(p.id);
      return stock <= settings.stockWarningThreshold && stock > 0;
    }
  ).length;

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setEditForm({
      name: product.name,
      sellingPrice: product.sellingPrice.toString(),
      warningThreshold: product.warningThreshold.toString(),
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const sellingPrice = parseFloat(editForm.sellingPrice);
    const warningThreshold = parseInt(editForm.warningThreshold);

    if (isNaN(sellingPrice) || isNaN(warningThreshold)) {
      alert('请填写有效的数字');
      return;
    }

    updateProduct(editingProduct.id, {
      name: editForm.name,
      sellingPrice,
      warningThreshold,
    });

    setEditingProduct(null);
  };

  const handleDelete = (id: string) => {
    deleteProduct(id);
    setShowDeleteConfirm(null);
  };

  const openAdjustModal = (product: Product, batch: ProductBatch, e: React.MouseEvent) => {
    e.stopPropagation();
    setAdjustingBatch({ product, batch });
    setAdjustQty(batch.quantity.toString());
  };

  const handleAdjustSubmit = () => {
    if (!adjustingBatch) return;
    const qty = parseInt(adjustQty);
    if (isNaN(qty) || qty < 0) {
      alert('请输入有效的数量（不能为负）');
      return;
    }
    const result = adjustBatchQuantity(adjustingBatch.product.id, adjustingBatch.batch.id, qty);
    if (!result.success) {
      alert(result.message || '调整失败');
      return;
    }
    setAdjustingBatch(null);
  };

  const handleLoss = () => {
    if (!adjustingBatch) return;
    if (!confirm('确定要将此批次全部报损吗？报损后数量归零，不可恢复。')) return;
    const result = adjustBatchQuantity(adjustingBatch.product.id, adjustingBatch.batch.id, 0);
    if (!result.success) {
      alert(result.message || '报损失败');
      return;
    }
    setAdjustingBatch(null);
  };

  const getBatchStatus = (batch: ProductBatch) => {
    if (isExpired(batch.expiryDate)) return { label: '已过期', class: 'bg-red-100 text-red-700' };
    const daysRemaining = getDaysRemaining(batch.expiryDate);
    if (daysRemaining <= settings.expiryWarningDays) return { label: `剩 ${daysRemaining} 天`, class: 'bg-yellow-100 text-yellow-700' };
    return { label: '正常', class: 'bg-green-100 text-green-700' };
  };

  const getProductStatus = (product: Product) => {
    const stock = getProductStock(product.id);
    const sorted = [...product.batches].sort(
      (a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
    );
    const earliest = sorted[0];

    if (earliest && isExpired(earliest.expiryDate)) return { label: '已过期', class: 'bg-red-100 text-red-700' };
    if (earliest) {
      const daysRemaining = getDaysRemaining(earliest.expiryDate);
      if (daysRemaining <= settings.expiryWarningDays) return { label: '即将过期', class: 'bg-yellow-100 text-yellow-700' };
    }
    if (stock === 0) return { label: '已售罄', class: 'bg-gray-100 text-gray-700' };
    if (stock <= settings.stockWarningThreshold) return { label: '库存不足', class: 'bg-orange-100 text-orange-700' };
    return { label: '正常', class: 'bg-green-100 text-green-700' };
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">库存管理</h1>
          <p className="text-gray-500 mt-1">查看库存状态，管理商品信息和批次</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-white rounded-xl px-6 py-3 shadow-sm">
            <p className="text-xs text-gray-500">商品种类</p>
            <p className="text-2xl font-bold text-blue-600">{products.length}</p>
          </div>
          <div className="bg-white rounded-xl px-6 py-3 shadow-sm">
            <p className="text-xs text-gray-500">库存预警</p>
            <p className="text-2xl font-bold text-orange-600">{lowStockCount}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="搜索商品名称..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as ProductCategory | 'all')}
              className="pl-12 pr-8 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none cursor-pointer"
            >
              <option value="all">全部分类</option>
              {Object.entries(categoryLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as 'all' | 'low' | 'normal')}
            className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer"
          >
            <option value="all">全部状态</option>
            <option value="low">库存不足</option>
            <option value="normal">库存正常</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="w-10"></th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">商品名称</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">分类</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">总库存</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">售价</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">批次</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">状态</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product: Product, index: number) => {
                  const status = getProductStatus(product);
                  const expanded = expandedProduct === product.id;
                  const sortedBatches = [...product.batches].sort(
                    (a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
                  );
                  return (
                    <>
                      <tr
                        key={product.id}
                        className={cn(
                          'border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer',
                          index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                        )}
                        onClick={() => setExpandedProduct(expanded ? null : product.id)}
                      >
                        <td className="py-4 px-2">
                          {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                        </td>
                        <td className="py-4 px-4">
                          <span className="font-medium text-gray-800">{product.name}</span>
                          {product.isOnPromotion && (
                            <span className="ml-2 px-2 py-0.5 bg-red-100 text-red-600 rounded-full text-xs">促销中</span>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                            {categoryLabels[product.category]}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className={cn(
                            'font-semibold',
                            getProductStock(product.id) <= settings.stockWarningThreshold ? 'text-orange-600' : 'text-gray-800'
                          )}>
                            {getProductStock(product.id)} 件
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="font-semibold text-orange-600">
                            ¥{(product.isOnPromotion && product.promotionPrice ? product.promotionPrice : product.sellingPrice).toFixed(2)}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-gray-700">{product.batches.length} 个</td>
                        <td className="py-4 px-4">
                          <span className={cn('px-3 py-1 rounded-full text-sm font-medium', status.class)}>
                            {status.label}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => openEditModal(product)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="编辑"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setShowDeleteConfirm(product.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="删除"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {expanded && sortedBatches.length > 0 && (
                        <tr key={`${product.id}-batches`} className="bg-gray-50/60">
                          <td colSpan={8} className="py-4 px-8">
                            <div className="text-xs text-gray-500 mb-3">批次明细（按到期时间排序）：</div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                              {sortedBatches.map((batch) => {
                                const bs = getBatchStatus(batch);
                                return (
                                  <div key={batch.id} className="bg-white rounded-lg p-3 border border-gray-200 relative">
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="text-xs text-gray-500">批次号 {batch.id.slice(0, 8)}</span>
                                      <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', bs.class)}>{bs.label}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                                      <div><span className="text-gray-500">数量：</span><span className="font-medium text-gray-800">{batch.quantity} 件</span></div>
                                      <div><span className="text-gray-500">进价：</span><span className="font-medium text-gray-800">¥{batch.purchasePrice.toFixed(2)}</span></div>
                                      <div><span className="text-gray-500">进货：</span><span className="text-gray-700">{batch.purchaseDate}</span></div>
                                      <div><span className="text-gray-500">到期：</span><span className="text-gray-700">{batch.expiryDate}</span></div>
                                    </div>
                                    <div className="flex gap-2 pt-2 border-t border-gray-100">
                                      <button
                                        onClick={(e) => openAdjustModal(product, batch, e)}
                                        className="flex-1 py-1.5 text-xs bg-gray-50 text-gray-600 rounded-md hover:bg-gray-100 transition-colors flex items-center justify-center gap-1"
                                      >
                                        <Settings className="w-3 h-3" />盘点调整
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (confirm('确定报损此批次？数量将归零')) {
                                            adjustBatchQuantity(product.id, batch.id, 0);
                                          }
                                        }}
                                        className="flex-1 py-1.5 text-xs bg-red-50 text-red-600 rounded-md hover:bg-red-100 transition-colors flex items-center justify-center gap-1"
                                      >
                                        <TrendingDown className="w-3 h-3" />报损
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    <Warehouse className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>暂无商品库存</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        title="编辑商品"
        size="md"
      >
        {editingProduct && (
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">商品名称</label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">售价 (元)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={editForm.sellingPrice}
                  onChange={(e) => setEditForm({ ...editForm, sellingPrice: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">预警阈值</label>
                <input
                  type="number"
                  min="1"
                  value={editForm.warningThreshold}
                  onChange={(e) => setEditForm({ ...editForm, warningThreshold: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                  required
                />
              </div>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-500 mb-2">当前批次信息</p>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {[...editingProduct.batches].sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()).map((b) => (
                  <div key={b.id} className="flex justify-between text-xs py-1 border-b border-gray-100 last:border-0">
                    <span className="text-gray-600">{b.purchaseDate} 进 {b.quantity} 件</span>
                    <span className="text-gray-600">到期 {b.expiryDate}</span>
                  </div>
                ))}
                {editingProduct.batches.length === 0 && <p className="text-xs text-gray-400">暂无批次</p>}
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-orange-200 transition-all"
              >
                保存修改
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        isOpen={!!adjustingBatch}
        onClose={() => setAdjustingBatch(null)}
        title="调整批次数量"
        size="sm"
      >
        {adjustingBatch && (
          <div className="space-y-5">
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="font-medium text-gray-800">{adjustingBatch.product.name}</p>
              <p className="text-xs text-gray-500 mt-1">批次 {adjustingBatch.batch.id.slice(0, 8)} · {adjustingBatch.batch.expiryDate} 到期</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-gray-500">当前数量：</span><span className="font-medium">{adjustingBatch.batch.quantity} 件</span></div>
                <div><span className="text-gray-500">进价：</span><span>¥{adjustingBatch.batch.purchasePrice.toFixed(2)}</span></div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">调整后数量</label>
              <input
                type="number"
                min="0"
                value={adjustQty}
                onChange={(e) => setAdjustQty(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-center text-xl font-bold"
                required
              />
              <p className="text-xs text-gray-500 mt-2 text-center">
                差额：
                {parseInt(adjustQty) - adjustingBatch.batch.quantity > 0 ? '+' : ''}
                {parseInt(adjustQty) - adjustingBatch.batch.quantity} 件
                {!isNaN(parseInt(adjustQty)) && (
                  <span className="text-gray-400 ml-1">
                    ({parseInt(adjustQty) - adjustingBatch.batch.quantity > 0 ? '盘盈' : parseInt(adjustQty) - adjustingBatch.batch.quantity < 0 ? '盘亏' : '无变化'})
                  </span>
                )}
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={handleLoss}
                className="py-3 px-4 border border-red-200 text-red-600 rounded-xl font-medium hover:bg-red-50 transition-colors text-sm"
              >
                全部报损
              </button>
              <button
                onClick={() => setAdjustingBatch(null)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleAdjustSubmit}
                className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-orange-200 transition-all"
              >
                确认调整
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="确认删除"
        size="sm"
      >
        <div className="text-center py-4">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <p className="text-gray-800 font-medium mb-2">确定要删除这个商品吗？</p>
          <p className="text-gray-500 text-sm">删除后无法恢复，销售记录和进货记录会保留</p>
        </div>
        <div className="flex gap-3 pt-4">
          <button
            onClick={() => setShowDeleteConfirm(null)}
            className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
          >
            取消
          </button>
          <button
            onClick={() => showDeleteConfirm && handleDelete(showDeleteConfirm)}
            className="flex-1 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-red-200 transition-all"
          >
            确认删除
          </button>
        </div>
      </Modal>
    </div>
  );
}
