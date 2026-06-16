import { useEffect, useState } from 'react';
import { Settings as SettingsIcon, AlertTriangle, Clock, Download, Upload, Trash2, Save } from 'lucide-react';
import Modal from '@/components/Modal';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useProductStore } from '@/store/useProductStore';
import { useSalesStore } from '@/store/useSalesStore';
import { usePurchaseStore } from '@/store/usePurchaseStore';
import { exportData, importData, clearAllData } from '@/utils/storage';

export default function Settings() {
  const { settings, loadSettings, updateSettings } = useSettingsStore();
  const { loadProducts } = useProductStore();
  const { loadSalesRecords } = useSalesStore();
  const { loadPurchaseRecords } = usePurchaseStore();
  const [stockThreshold, setStockThreshold] = useState('');
  const [expiryDays, setExpiryDays] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    setStockThreshold(settings.stockWarningThreshold.toString());
    setExpiryDays(settings.expiryWarningDays.toString());
  }, [settings]);

  const handleSave = () => {
    const stock = parseInt(stockThreshold);
    const expiry = parseInt(expiryDays);

    if (isNaN(stock) || isNaN(expiry) || stock <= 0 || expiry <= 0) {
      alert('请填写有效的正整数');
      return;
    }

    updateSettings({
      stockWarningThreshold: stock,
      expiryWarningDays: expiry,
    });

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleExport = () => {
    const data = exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `小卖部数据_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const success = importData(importText);
    if (success) {
      loadProducts();
      loadSalesRecords();
      loadPurchaseRecords();
      loadSettings();
      setShowImportModal(false);
      setImportText('');
      alert('导入成功！');
    } else {
      alert('导入失败，请检查数据格式');
    }
  };

  const handleClearAll = () => {
    clearAllData();
    loadProducts();
    loadSalesRecords();
    loadPurchaseRecords();
    loadSettings();
    setShowClearConfirm(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">系统设置</h1>
        <p className="text-gray-500 mt-1">配置预警参数和数据管理</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-6">
            <SettingsIcon className="w-5 h-5 text-orange-500" />
            预警设置
          </h2>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-orange-500" />
                库存预警阈值
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="1"
                  value={stockThreshold}
                  onChange={(e) => setStockThreshold(e.target.value)}
                  className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="text-gray-500">件</span>
              </div>
              <p className="text-xs text-gray-400 mt-2">
                当库存数量低于此值时，系统将发出库存预警
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-red-500" />
                过期提醒天数
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="1"
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(e.target.value)}
                  className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="text-gray-500">天</span>
              </div>
              <p className="text-xs text-gray-400 mt-2">
                当商品保质期剩余天数少于此值时，系统将发出过期提醒
              </p>
            </div>

            <button
              onClick={handleSave}
              className="w-full py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-orange-200 transition-all flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" />
              {saveSuccess ? '保存成功！' : '保存设置'}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-6">
            <SettingsIcon className="w-5 h-5 text-blue-500" />
            数据管理
          </h2>

          <div className="space-y-4">
            <button
              onClick={handleExport}
              className="w-full py-4 px-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-blue-200 transition-all flex items-center justify-center gap-3"
            >
              <Download className="w-5 h-5" />
              导出数据
              <span className="text-xs bg-white/20 px-2 py-1 rounded">备份所有数据</span>
            </button>

            <button
              onClick={() => setShowImportModal(true)}
              className="w-full py-4 px-6 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-green-200 transition-all flex items-center justify-center gap-3"
            >
              <Upload className="w-5 h-5" />
              导入数据
              <span className="text-xs bg-white/20 px-2 py-1 rounded">恢复备份数据</span>
            </button>

            <div className="border-t border-gray-100 pt-4">
              <p className="text-sm text-red-600 font-medium mb-2">危险操作</p>
              <button
                onClick={() => setShowClearConfirm(true)}
                className="w-full py-4 px-6 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-red-200 transition-all flex items-center justify-center gap-3"
              >
                <Trash2 className="w-5 h-5" />
                清空所有数据
                <span className="text-xs bg-white/20 px-2 py-1 rounded">不可恢复</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">使用说明</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
          <div className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-medium text-gray-800 mb-2">📦 进货管理</h3>
            <p>可以添加新商品或为已有商品补货，系统会自动记录进货历史并更新库存。</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-medium text-gray-800 mb-2">🛒 销售管理</h3>
            <p>点击商品卡片可以快速售出1件，也可以点击商品选择销售数量，系统自动计算金额。</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-medium text-gray-800 mb-2">⚠️ 库存预警</h3>
            <p>当商品库存低于预警阈值时，系统会在首页和库存管理页面高亮显示提醒。</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-medium text-gray-800 mb-2">⏰ 过期提醒</h3>
            <p>即将过期的商品会在过期提醒页面列出，可设置促销价格打折销售。</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-medium text-gray-800 mb-2">📊 周报表</h3>
            <p>每周自动统计销量和利润排名，帮助您了解热销商品和高利润商品。</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-medium text-gray-800 mb-2">💾 数据安全</h3>
            <p>所有数据保存在浏览器本地，建议定期导出备份以防数据丢失。</p>
          </div>
        </div>
      </div>

      <Modal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="导入数据"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            请粘贴之前导出的 JSON 数据内容：
          </p>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            className="w-full h-48 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono text-sm"
            placeholder='{"products": [...], "purchaseRecords": [...], ...}'
          />
          <div className="flex gap-3">
            <button
              onClick={() => setShowImportModal(false)}
              className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleImport}
              className="flex-1 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-green-200 transition-all"
            >
              确认导入
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        title="确认清空"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Trash2 className="w-8 h-8 text-red-500" />
          </div>
          <p className="text-gray-800 font-medium mb-2">确定要清空所有数据吗？</p>
          <p className="text-gray-500 text-sm">此操作将删除所有商品、进货记录和销售记录，且无法恢复。</p>
          <p className="text-red-500 text-sm mt-2 font-medium">建议先导出备份！</p>
        </div>
        <div className="flex gap-3 pt-4">
          <button
            onClick={() => setShowClearConfirm(false)}
            className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleClearAll}
            className="flex-1 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-red-200 transition-all"
          >
            确认清空
          </button>
        </div>
      </Modal>

      <Modal isOpen={saveSuccess} onClose={() => {}} size="sm">
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Save className="w-8 h-8 text-green-500" />
          </div>
          <p className="text-xl font-bold text-gray-800">设置已保存！</p>
        </div>
      </Modal>
    </div>
  );
}
