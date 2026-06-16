import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ShoppingCart, Minus, Plus, Check, DollarSign, Package, Tag, ChevronDown, ChevronRight, Layers, Download, Calendar } from 'lucide-react';
import Modal from '@/components/Modal';
import ProductCard from '@/components/ProductCard';
import { useProductStore } from '@/store/useProductStore';
import { useSalesStore } from '@/store/useSalesStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { Product, ProductCategory, SalesRecord } from '@/types';
import { categoryLabels } from '@/types';
import { formatDate, formatDateTime } from '@/utils/date';
import { cn } from '@/lib/utils';

export default function Sales() {
  const navigate = useNavigate();
  const { products, loadProducts, getProductStock, consumeStockFEFO } = useProductStore();
  const { salesRecords, loadSalesRecords, addSalesRecord, getTodaySales } = useSalesStore();
  const { settings, loadSettings } = useSettingsStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'all'>('all');
  const [activeTab, setActiveTab] = useState<'sell' | 'history'>('sell');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [saleQuantity, setSaleQuantity] = useState(1);
  const [showSuccess, setShowSuccess] = useState(false);
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    loadProducts();
    loadSalesRecords();
    loadSettings();
  }, [loadProducts, loadSalesRecords, loadSettings]);

  const todaySales = getTodaySales();

  const availableProducts = products.filter((p) => getProductStock(p.id) > 0);

  const filteredProducts = availableProducts.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const filteredRecords = salesRecords.filter((record) => {
    const matchesSearch = record.productName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || record.category === categoryFilter;
    const saleDate = record.saleDate.slice(0, 10);
    const matchesDateFrom = !dateFrom || saleDate >= dateFrom;
    const matchesDateTo = !dateTo || saleDate <= dateTo;
    return matchesSearch && matchesCategory && matchesDateFrom && matchesDateTo;
  });

  const handleProductClick = (product: Product) => {
    setSelectedProduct(product);
    setSaleQuantity(1);
  };

  const getEffectivePrice = (product: Product) =>
    product.isOnPromotion && product.promotionPrice ? product.promotionPrice : product.sellingPrice;

  const handleSale = () => {
    if (!selectedProduct) return;
    const stock = getProductStock(selectedProduct.id);
    if (saleQuantity > stock) {
      alert('库存不足！');
      return;
    }

    const op = consumeStockFEFO(selectedProduct.id, saleQuantity);
    if (!op.success) {
      alert('库存扣减失败，请检查库存！');
      return;
    }

    const unitPrice = getEffectivePrice(selectedProduct);
    const totalAmount = unitPrice * saleQuantity;
    const profit = totalAmount - op.totalCost;
    const mainBatch = op.batchesUsed[0];

    addSalesRecord({
      productId: selectedProduct.id,
      batchId: mainBatch?.batchId,
      batchesUsed: op.batchesUsed,
      productName: selectedProduct.name,
      category: selectedProduct.category,
      quantity: saleQuantity,
      unitPrice,
      costPrice: op.avgCostPrice,
      totalAmount,
      profit,
      isPromotion: selectedProduct.isOnPromotion,
      saleDate: formatDate(new Date()),
    });

    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      setSelectedProduct(null);
    }, 1000);
  };

  const quickSell = (product: Product) => {
    if (getProductStock(product.id) <= 0) return;

    const op = consumeStockFEFO(product.id, 1);
    if (!op.success) return;

    const unitPrice = getEffectivePrice(product);
    const totalAmount = unitPrice;
    const profit = totalAmount - op.totalCost;
    const mainBatch = op.batchesUsed[0];

    addSalesRecord({
      productId: product.id,
      batchId: mainBatch?.batchId,
      batchesUsed: op.batchesUsed,
      productName: product.name,
      category: product.category,
      quantity: 1,
      unitPrice,
      costPrice: op.avgCostPrice,
      totalAmount,
      profit,
      isPromotion: product.isOnPromotion,
      saleDate: formatDate(new Date()),
    });
  };

  const exportCSV = () => {
    const headers = ['销售时间', '商品名称', '分类', '数量', '售价', '成本单价', '金额', '利润', '是否促销', '批次明细'];
    const rows = filteredRecords.map((r) => {
      const batchDetail = r.batchesUsed && r.batchesUsed.length > 0
        ? r.batchesUsed.map((b) => `批次${b.batchId.slice(0, 8)}:扣${b.quantity}件@¥${b.purchasePrice.toFixed(2)}`).join('; ')
        : (r.batchId ? `批次${r.batchId.slice(0, 8)}` : '');
      return [
        formatDateTime(r.createdAt),
        r.productName,
        categoryLabels[r.category],
        r.quantity,
        r.unitPrice.toFixed(2),
        r.costPrice.toFixed(2),
        r.totalAmount.toFixed(2),
        r.profit.toFixed(2),
        r.isPromotion ? '是' : '否',
        batchDetail,
      ];
    });
    const bom = '\uFEFF';
    const csv = bom + [headers.join(','), ...rows.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `销售记录_${dateFrom || '全部'}_${dateTo || '全部'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">销售管理</h1>
          <p className="text-gray-500 mt-1">快速销售商品，查看销售记录</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-white rounded-xl px-6 py-3 shadow-sm">
            <p className="text-xs text-gray-500">今日销售额</p>
            <p className="text-2xl font-bold text-orange-600">¥{todaySales.totalSales.toFixed(2)}</p>
          </div>
          <div className="bg-white rounded-xl px-6 py-3 shadow-sm">
            <p className="text-xs text-gray-500">今日销量</p>
            <p className="text-2xl font-bold text-green-600">{todaySales.totalItems} 件</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <div className="flex bg-gray-100 rounded-lg p-1 mb-6 w-fit">
          <button
            onClick={() => setActiveTab('sell')}
            className={cn(
              'flex items-center gap-2 px-6 py-2 rounded-md text-sm font-medium transition-all',
              activeTab === 'sell' ? 'bg-white shadow text-orange-600' : 'text-gray-600 hover:text-gray-800'
            )}
          >
            <ShoppingCart className="w-4 h-4" />
            快速销售
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={cn(
              'flex items-center gap-2 px-6 py-2 rounded-md text-sm font-medium transition-all',
              activeTab === 'history' ? 'bg-white shadow text-orange-600' : 'text-gray-600 hover:text-gray-800'
            )}
          >
            <Package className="w-4 h-4" />
            销售记录
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder={activeTab === 'sell' ? '搜索商品名称...' : '搜索销售记录...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
            />
          </div>
          {activeTab === 'history' && (
            <>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="pl-9 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                  placeholder="起始日期"
                />
              </div>
              <span className="self-center text-gray-400 text-sm">至</span>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="pl-9 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                  placeholder="结束日期"
                />
              </div>
            </>
          )}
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

        {activeTab === 'sell' ? (
          <>
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredProducts.map((product) => (
                  <div key={product.id} className="relative">
                    <ProductCard
                      product={product}
                      onClick={() => handleProductClick(product)}
                      warningThreshold={settings.stockWarningThreshold}
                      expiryWarningDays={settings.expiryWarningDays}
                    />
                    <button
                      onClick={(e) => { e.stopPropagation(); quickSell(product); }}
                      className="absolute top-4 right-4 w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-green-600 transition-colors active:scale-95"
                      title="快速售出1件"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <ShoppingCart className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">暂无可销售的商品</p>
                <p className="text-sm mt-1">
                  <button onClick={() => navigate('/purchase')} className="text-orange-500 hover:underline">
                    请先去进货吧！
                  </button>
                </p>
              </div>
            )}
          </>
        ) : (
          <>
            {filteredRecords.length > 0 && (
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-500">共 {filteredRecords.length} 条记录</p>
                <button
                  onClick={exportCSV}
                  className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm font-medium"
                >
                  <Download className="w-4 h-4" />
                  导出 CSV
                </button>
              </div>
            )}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">商品名称</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">分类</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">数量</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">售价</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">金额</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">利润</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-600">销售时间</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length > 0 ? (
                  filteredRecords.map((record: SalesRecord, index: number) => {
                    const isExpanded = expandedRecordId === record.id;
                    const hasBatches = record.batchesUsed && record.batchesUsed.length > 0;
                    return (
                      <>
                        <tr
                          key={record.id}
                          onClick={() => hasBatches && setExpandedRecordId(isExpanded ? null : record.id)}
                          className={cn(
                            'border-b border-gray-50 transition-colors cursor-pointer',
                            index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30',
                            isExpanded ? 'bg-orange-50/50' : 'hover:bg-gray-50'
                          )}
                        >
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              {hasBatches ? (
                                isExpanded ? (
                                  <ChevronDown className="w-4 h-4 text-orange-500 flex-shrink-0" />
                                ) : (
                                  <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                )
                              ) : (
                                <span className="w-4 flex-shrink-0" />
                              )}
                              <span className="font-medium text-gray-800">{record.productName}</span>
                              {record.isPromotion && (
                                <span className="ml-2 px-2 py-0.5 bg-red-100 text-red-600 rounded-full text-xs inline-flex items-center gap-1">
                                  <Tag className="w-3 h-3" />促销
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                              {categoryLabels[record.category]}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-gray-700">
                            <span className="flex items-center gap-1">
                              {record.quantity} 件
                              {hasBatches && (
                                <span className="text-xs text-gray-400">({record.batchesUsed.length} 批次)</span>
                              )}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-gray-700">¥{record.unitPrice.toFixed(2)}</td>
                          <td className="py-4 px-4">
                            <span className="font-semibold text-orange-600">¥{record.totalAmount.toFixed(2)}</span>
                          </td>
                          <td className="py-4 px-4">
                            <span className="font-semibold text-green-600">¥{record.profit.toFixed(2)}</span>
                          </td>
                          <td className="py-4 px-4 text-gray-500 text-sm">{formatDateTime(record.createdAt)}</td>
                        </tr>
                        {isExpanded && hasBatches && (
                          <tr key={`${record.id}-detail`} className="bg-orange-50/30">
                            <td colSpan={7} className="py-0">
                              <div className="px-6 py-4">
                                <p className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                                  <Layers className="w-4 h-4 text-orange-500" />
                                  批次扣减明细（按 FEFO 优先扣最早到期）
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {record.batchesUsed!.map((bu, i) => (
                                    <div key={bu.batchId} className="bg-white rounded-lg p-3 border border-orange-100 shadow-sm">
                                      <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs text-gray-500">批次 {bu.batchId.slice(0, 8)}</span>
                                        <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full font-medium">
                                          第 {i + 1} 扣
                                        </span>
                                      </div>
                                      <div className="grid grid-cols-2 gap-1 text-sm">
                                        <div><span className="text-gray-500">数量：</span><span className="font-medium">{bu.quantity} 件</span></div>
                                        <div><span className="text-gray-500">进价：</span><span>¥{bu.purchasePrice.toFixed(2)}</span></div>
                                        <div className="col-span-2"><span className="text-gray-500">成本：</span><span className="text-green-600 font-medium">¥{(bu.quantity * bu.purchasePrice).toFixed(2)}</span></div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                <div className="mt-3 text-xs text-gray-500 flex flex-wrap gap-4">
                                  <span>总成本：<strong className="text-gray-700">¥{(record.costPrice * record.quantity).toFixed(2)}</strong></span>
                                  <span>总利润：<strong className="text-green-600">¥{record.profit.toFixed(2)}</strong></span>
                                  <span>利润率：<strong className="text-orange-600">{record.totalAmount > 0 ? ((record.profit / record.totalAmount) * 100).toFixed(1) : '0'}%</strong></span>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-gray-400">
                      <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>暂无销售记录</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <Modal
        isOpen={!!selectedProduct && !showSuccess}
        onClose={() => setSelectedProduct(null)}
        title="确认销售"
        size="sm"
      >
        {selectedProduct && (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-xl font-bold text-gray-800 mb-1">{selectedProduct.name}</h3>
              <p className="text-gray-500">{categoryLabels[selectedProduct.category]}</p>
              <div className="mt-4">
                <p className="text-4xl font-bold text-orange-600">
                  ¥{getEffectivePrice(selectedProduct).toFixed(2)}
                </p>
                {selectedProduct.isOnPromotion && selectedProduct.promotionPrice && (
                  <p className="text-sm text-gray-400 line-through">
                    原价 ¥{selectedProduct.sellingPrice.toFixed(2)}
                  </p>
                )}
                <p className="text-sm text-gray-500 mt-1">库存: {getProductStock(selectedProduct.id)} 件</p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-6">
              <button
                onClick={() => setSaleQuantity(Math.max(1, saleQuantity - 1))}
                className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors active:scale-95"
              >
                <Minus className="w-5 h-5 text-gray-600" />
              </button>
              <span className="text-3xl font-bold text-gray-800 w-16 text-center">{saleQuantity}</span>
              <button
                onClick={() => setSaleQuantity(Math.min(getProductStock(selectedProduct.id), saleQuantity + 1))}
                className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center hover:bg-orange-200 transition-colors active:scale-95"
              >
                <Plus className="w-5 h-5 text-orange-600" />
              </button>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 text-center">
              <p className="text-sm text-gray-500">应收金额</p>
              <p className="text-3xl font-bold text-orange-600 mt-1">
                ¥{(getEffectivePrice(selectedProduct) * saleQuantity).toFixed(2)}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setSelectedProduct(null)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSale}
                className="flex-1 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-green-200 transition-all flex items-center justify-center gap-2"
              >
                <Check className="w-5 h-5" />
                确认收款
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={showSuccess} onClose={() => {}} size="sm">
        <div className="text-center py-8">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
            <Check className="w-10 h-10 text-green-500" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-1">销售成功！</h3>
          <p className="text-gray-500">已按最早到期批次自动扣减库存</p>
        </div>
      </Modal>
    </div>
  );
}
