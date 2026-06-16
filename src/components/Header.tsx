import { Bell, User } from 'lucide-react';
import { formatDateTime } from '@/utils/date';

export default function Header() {
  return (
    <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between shadow-sm">
      <div className="flex items-center gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">欢迎使用</h2>
          <p className="text-xs text-gray-500">{formatDateTime(new Date())}</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors">
          <Bell className="w-5 h-5 text-gray-600" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>
        <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
          <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center">
            <User className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-800">老板</p>
            <p className="text-xs text-gray-500">管理员</p>
          </div>
        </div>
      </div>
    </header>
  );
}
