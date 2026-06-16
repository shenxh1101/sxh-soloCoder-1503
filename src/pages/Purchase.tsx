import { useEffect, useState } from 'react';
import { Plus, Search, Filter, Calendar, Tag, DollarSign, Package } from 'lucide-react';
import Modal from '@/components/Modal';
import { useProductStore } from '@/store/useProductStore';
import { usePurchaseStore } from '@/store/usePurchaseStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { ProductCategory, PurchaseRecord } from '@/types';
import { categoryLabels } from '@/types';
import { formatDate, formatDateTime } from '@/utils/date';
import { cn } from '@/lib/utils';

export default function Purchase() {
  const { products, loadProducts, addProduct, addBatch, getProductById, getProductStock } = useProductStore();
  const { purchaseRecords, loadPurchaseRecords, addPurchaseRecord } = usePurchaseStore();
  const { settings, loadSettings } = useSettingsStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'new' | 'existing'>('new');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'all'>('all');
  const [editingProduct, setEditingProduct] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    category: 'drink' as ProductCategory,
    purchasePrice: '',
    sellingPrice: '',
    quantity: '',
    purchaseDate: formatDate(new Date()),
    expiryDate: formatDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
    warningThreshold: '10',
  });

  useEffect(() => {
    loadProducts();
    loadPurchaseRecords();
    loadSettings();
  }, [loadProducts, loadPurchaseRecords, loadSettings]);

  const resetForm = () => {
    setFormData({
      name: '',
      category: 'drink',
      purchasePrice: '',
      sellingPrice: '',
      quantity: '',
      purchaseDate: formatDate(new Date()),
      expiryDate: formatDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
      warningThreshold: settings.stockWarningThreshold.toString(),
    });
    setEditingProduct(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const purchasePrice = parseFloat(formData.purchasePrice);
    const sellingPrice = parseFloat(formData.sellingPrice);
    const quantity = parseInt(formData.quantity);
    const warningThreshold = parseInt(formData.warningThreshold) || settings.stockWarningThreshold;

    if (isNaN(purchasePrice) || isNaN(sellingPrice) || isNaN(quantity)) {
      alert('请填写有效的数字');
      return;
    }

    if (activeTab === 'new') {
      const created = addProduct({
        name: formData.name,
        category: formData.category,
        sellingPrice,
        warningThreshold,
        isOnPromotion: false,
        initialBatch: {
          quantity,
          purchasePrice,
          purchaseDate: formData.purchaseDate,
          expiryDate: formData.expiryDate,
        },
      });

      const batch = created.batches[0];
      addPurchaseRecord({
        productId: created.id,
        batchId: batch.id,
        productName: created.name,
        category: created.category,
        quantity,
        unitPrice: purchasePrice,
        totalAmount: purchasePrice * quantity,
        purchaseDate: formData.purchaseDate,
        expiryDate: formData.expiryDate,
      });
    } else if (editingProduct) {
      const existingProduct = getProductById(editingProduct);
      if (!existingProduct) return;

      const batch = addBatch(editingProduct, {
        quantity,
        purchasePrice,
        purchaseDate: formData.purchaseDate,
        expiryDate: formData.expiryDate,
      });

      addPurchaseRecord({
        productId: editingProduct,
        batchId: batch ? batch.id : '',
        productName: existingProduct.name,
        category: existingProduct.category,
        quantity,
        unitPrice: purchasePrice,
        totalAmount: purchasePrice * quantity,
        purchaseDate: formData.purchaseDate,
        expiryDate: formData.expiryDate,
      });
    }

    resetForm();
    setIsModalOpen(false);
  };

  const selectExistingProduct = (productId: string) => {
    const product = getProductById(productId);
    if (product) {
      setEditingProduct(productId);
      setFormData({
        name: product.name,
        category: product.category,
        purchasePrice: (product.batches[product.batches.length - 1]?.purchasePrice || 0).toString(),
        sellingPrice: product.sellingPrice.toString(),
        quantity: '',
        purchaseDate: formatDate(new Date()),
        expiryDate: product.batches[product.batches.length - 1]?.expiryDate || formatDate(new Date(Date.now() + 30 * 86400000)),
        warningThreshold: product.warningThreshold.toString(),
      });
    }
  };

  const filteredRecords = purchaseRecords.filter((record) => {
    const matchesSearch = record.productName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || record.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const existingProducts = products.filter((p) => getProductStock(p.id) >= 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">进货管理</h1>
          <p className="text-gray-500 mt-1">登记商品进货，查看历史进货记录</p>
        </div>
        <button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-orange-200 transition-all duration-300 active:scale-95"
        >
          <Plus className="w-5 h-5" />
          新增进货
        </button>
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
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">商品名称</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">分类</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">数量</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">进价</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">总金额</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">进货日期</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">保质期</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">登记时间</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length > 0 ? (
                filteredRecords.map((record: PurchaseRecord, index: number) => (
                  <tr
                    key={record.id}
                    className={cn(
                      'border-b border-gray-50 hover:bg-gray-50 transition-colors',
                      index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                    )}
                  >
                    <td className="py-4 px-4">
                      <span className="font-medium text-gray-800">{record.productName}</span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm font-medium">
                        {categoryLabels[record.category]}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-gray-700">{record.quantity} 件</td>
                    <td className="py-4 px-4 text-gray-700">¥{record.unitPrice.toFixed(2)}</td>
                    <td className="py-4 px-4">
                      <span className="font-semibold text-orange-600">¥{record.totalAmount.toFixed(2)}</span>
                    </td>
                    <td className="py-4 px-4 text-gray-700">{record.purchaseDate}</td>
                    <td className="py-4 px-4 text-gray-700">{record.expiryDate}</td>
                    <td className="py-4 px-4 text-gray-500 text-sm">{formatDateTime(record.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>暂无进货记录</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="新增进货"
        size="lg"
      >
        <div className="mb-6">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => { setActiveTab('new'); setEditingProduct(null); }}
              className={cn(
                'flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all',
                activeTab === 'new' ? 'bg-white shadow text-orange-600' : 'text-gray-600 hover:text-gray-800'
              )}
            >
              新商品
            </button>
            <button
              onClick={() => setActiveTab('existing')}
              className={cn(
                'flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all',
                activeTab === 'existing' ? 'bg-white shadow text-orange-600' : 'text-gray-600 hover:text-gray-800'
              )}
            >
              已有商品
            </button>
          </div>
        </div>

        {activeTab === 'existing' && !editingProduct && (
          <div className="mb-6">
            <p className="text-sm text-gray-600 mb-3">选择要补货的商品：</p>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
              {existingProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => selectExistingProduct(product.id)}
                  className="p-3 text-left bg-gray-50 hover:bg-orange-50 rounded-lg transition-colors"
                >
                  <p className="font-medium text-gray-800">{product.name}</p>
                  <p className="text-xs text-gray-500">当前库存: {getProductStock(product.id)} 件</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {(activeTab === 'new' || editingProduct) && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {activeTab === 'new' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">商品名称</label>
                  <div className="relative">
                    <Tag className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                      placeholder="输入商品名称"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">商品分类</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as ProductCategory })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    {Object.entries(categoryLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">进价 (元)</label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.purchasePrice}
                    onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">售价 (元)</label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.sellingPrice}
                    onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">进货数量</label>
                <div className="relative">
                  <Package className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                    placeholder="0"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">预警阈值</label>
                <input
                  type="number"
                  min="1"
                  value={formData.warningThreshold}
                  onChange={(e) => setFormData({ ...formData, warningThreshold: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="10"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">进货日期</label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">保质期</label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-orange-200 transition-all"
              >
                确认进货
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
