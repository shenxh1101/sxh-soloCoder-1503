import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PackagePlus,
  ShoppingCart,
  Warehouse,
  AlertTriangle,
  BarChart3,
  Calculator,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const menuItems = [
  { path: '/', icon: LayoutDashboard, label: '首页' },
  { path: '/purchase', icon: PackagePlus, label: '进货管理' },
  { path: '/sales', icon: ShoppingCart, label: '销售管理' },
  { path: '/inventory', icon: Warehouse, label: '库存管理' },
  { path: '/expiry', icon: AlertTriangle, label: '过期提醒' },
  { path: '/reports', icon: BarChart3, label: '报表中心' },
  { path: '/reconciliation', icon: Calculator, label: '月底对账' },
  { path: '/settings', icon: Settings, label: '系统设置' },
];

export default function Sidebar() {
  return (
    <aside className="w-64 bg-white border-r border-gray-200 min-h-screen flex flex-col shadow-sm">
      <div className="p-6 border-b border-gray-100">
        <h1 className="text-xl font-bold text-orange-600 flex items-center gap-2">
          <Warehouse className="w-6 h-6" />
          小卖部管家
        </h1>
        <p className="text-xs text-gray-500 mt-1">进销存管理系统</p>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200',
                'hover:bg-orange-50 hover:text-orange-600',
                isActive
                  ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md shadow-orange-200'
                  : 'text-gray-600'
              )
            }
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-100">
        <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-lg p-4">
          <p className="text-xs text-orange-800 font-medium">温馨提示</p>
          <p className="text-xs text-orange-600 mt-1">数据自动保存在本地浏览器</p>
        </div>
      </div>
    </aside>
  );
}
