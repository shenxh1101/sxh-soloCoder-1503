import { useEffect, useState } from 'react';
import { Plus, Search, Filter, Calendar, Tag, DollarSign, Package, Truck, CreditCard, Users } from 'lucide-react';
import Modal from '@/components/Modal';
import { useProductStore } from '@/store/useProductStore';
import { usePurchaseStore } from '@/store/usePurchaseStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { ProductCategory, PurchaseRecord, PaymentStatus } from '@/types';
import { categoryLabels } from '@/types';
import { formatDate, formatDateTime } from '@/utils/date';
import { cn } from '@/lib/utils';

export default function Purchase() {
  const { products, loadProducts, addProduct, addBatch, getProductById, getProductStock } = useProductStore();
  const { purchaseRecords, loadPurchaseRecords, addPurchaseRecord, getSupplierSummaries, updatePaymentStatus } = usePurchaseStore();
  const { settings, loadSettings } = useSettingsStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'new' | 'existing'>('new');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'all'>('all');
  const [editingProduct, setEditingProduct] = useState<string | null>(null);
  const [showSupplierPanel, setShowSupplierPanel] = useState(false);
  const [paymentEditId, setPaymentEditId] = useState<string | null>(null);
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>('paid');
  const [editAmountPaid, setEditAmountPaid] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    category: 'drink' as ProductCategory,
    purchasePrice: '',
    sellingPrice: '',
    quantity: '',
    purchaseDate: formatDate(new Date()),
    expiryDate: formatDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
    warningThreshold: '10',
    supplier: '',
    paymentStatus: 'paid' as PaymentStatus,
    amountPaid: '',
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
      supplier: '',
      paymentStatus: 'paid',
      amountPaid: '',
    });
    setEditingProduct(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const purchasePrice = parseFloat(formData.purchasePrice);
    const sellingPrice = parseFloat(formData.sellingPrice);
    const quantity = parseInt(formData.quantity);
    const warningThreshold = parseInt(formData.warningThreshold) || settings.stockWarningThreshold;
    const totalAmount = purchasePrice * quantity;
    const amountPaidNum = formData.paymentStatus === 'paid' ? totalAmount :
      formData.paymentStatus === 'unpaid' ? 0 :
        parseFloat(formData.amountPaid) || 0;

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
        totalAmount,
        supplier: formData.supplier,
        paymentStatus: formData.paymentStatus,
        amountPaid: amountPaidNum,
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
        totalAmount,
        supplier: formData.supplier,
        paymentStatus: formData.paymentStatus,
        amountPaid: amountPaidNum,
        purchaseDate: formData.purchaseDate,
        expiryDate: formData.expiryDate,
      });
    }

    resetForm();
    setIsModalOpen(false);
  };

  const openPaymentEdit = (record: PurchaseRecord) => {
    setPaymentEditId(record.id);
    setEditPaymentStatus(record.paymentStatus);
    setEditAmountPaid(record.amountPaid.toString());
  };

  const savePaymentEdit = () => {
    if (!paymentEditId) return;
    const amt = parseFloat(editAmountPaid) || 0;
    updatePaymentStatus(paymentEditId, editPaymentStatus, amt);
    setPaymentEditId(null);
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
        supplier: '',
        paymentStatus: 'paid',
        amountPaid: '',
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
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Users className="w-5 h-5 text-orange-500" />
            供应商欠款汇总
          </h2>
          <button
            onClick={() => setShowSupplierPanel(!showSupplierPanel)}
            className="text-sm text-orange-600 hover:text-orange-700 font-medium"
          >
            {showSupplierPanel ? '收起' : '展开'}
          </button>
        </div>

        {showSupplierPanel && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {getSupplierSummaries().map((s) => (
              <div key={s.supplier} className="bg-orange-50 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-semibold text-gray-800">{s.supplier}</p>
                  <span className="text-xs text-gray-500">{s.recordCount} 笔</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-500">采购总额</span>
                    <p className="font-medium text-orange-600">¥{s.totalAmount.toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">已付</span>
                    <p className="font-medium text-green-600">¥{s.totalPaid.toFixed(2)}</p>
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-orange-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">未付</span>
                    <span className={cn('font-bold text-sm', s.totalUnpaid > 0 ? 'text-red-600' : 'text-green-600')}>
                      ¥{s.totalUnpaid.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {getSupplierSummaries().length === 0 && (
              <p className="text-sm text-gray-400 col-span-full text-center py-4">暂无供应商数据</p>
            )}
          </div>
        )}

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
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">供应商</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">分类</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">数量</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">进价</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">总金额</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">付款状态</th>
                <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">未付</th>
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
                      <span className="text-gray-700 text-sm flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-gray-400" />
                        {record.supplier || '未指定'}
                      </span>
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
                    <td className="py-4 px-4">
                      {paymentEditId === record.id ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={editPaymentStatus}
                            onChange={(e) => setEditPaymentStatus(e.target.value as PaymentStatus)}
                            className="px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-orange-500"
                          >
                            <option value="paid">已付清</option>
                            <option value="partial">部分付款</option>
                            <option value="unpaid">未付款</option>
                          </select>
                          {editPaymentStatus === 'partial' && (
                            <input
                              type="number"
                              value={editAmountPaid}
                              onChange={(e) => setEditAmountPaid(e.target.value)}
                              className="w-20 px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-orange-500"
                              placeholder="已付金额"
                            />
                          )}
                          <button
                            onClick={savePaymentEdit}
                            className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
                          >
                            保存
                          </button>
                          <button
                            onClick={() => setPaymentEditId(null)}
                            className="px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => openPaymentEdit(record)}
                          className={cn(
                            'px-3 py-1 rounded-full text-xs font-medium',
                            record.paymentStatus === 'paid' ? 'bg-green-100 text-green-700 hover:bg-green-200' :
                              record.paymentStatus === 'partial' ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' :
                                'bg-red-100 text-red-700 hover:bg-red-200'
                          )}
                        >
                          {record.paymentStatus === 'paid' ? '已付清' :
                            record.paymentStatus === 'partial' ? '部分付款' : '未付款'}
                        </button>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <span className={cn(
                        'font-semibold text-sm',
                        record.totalAmount - record.amountPaid > 0 ? 'text-red-600' : 'text-green-600'
                      )}>
                        ¥{(record.totalAmount - record.amountPaid).toFixed(2)}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-gray-700">{record.purchaseDate}</td>
                    <td className="py-4 px-4 text-gray-700">{record.expiryDate}</td>
                    <td className="py-4 px-4 text-gray-500 text-sm">{formatDateTime(record.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-gray-400">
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

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">供应商</label>
                <div className="relative">
                  <Truck className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={formData.supplier}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                    placeholder="选填，如：XX食品批发"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">付款状态</label>
                <select
                  value={formData.paymentStatus}
                  onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value as PaymentStatus })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="paid">已付清</option>
                  <option value="partial">部分付款</option>
                  <option value="unpaid">未付款</option>
                </select>
              </div>
              {formData.paymentStatus === 'partial' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">已付金额 (元)</label>
                  <div className="relative">
                    <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.amountPaid}
                      onChange={(e) => setFormData({ ...formData, amountPaid: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                      placeholder="0.00"
                    />
                  </div>
                </div>
              )}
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
