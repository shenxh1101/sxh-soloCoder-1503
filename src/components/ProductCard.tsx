import type { Product } from '@/types';
import { categoryLabels, categoryColors } from '@/types';
import { getDaysRemaining, isExpired } from '@/utils/date';
import { AlertTriangle, Tag } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProductCardProps {
  product: Product;
  onClick?: () => void;
  showStock?: boolean;
  warningThreshold?: number;
  expiryWarningDays?: number;
}

export default function ProductCard({
  product,
  onClick,
  showStock = true,
  warningThreshold = 10,
  expiryWarningDays = 7,
}: ProductCardProps) {
  const daysRemaining = getDaysRemaining(product.expiryDate);
  const isLowStock = product.stock <= warningThreshold;
  const isExpiringSoon = daysRemaining <= expiryWarningDays && daysRemaining >= 0;
  const expired = isExpired(product.expiryDate);

  return (
    <div
      className={cn(
        'bg-white rounded-xl p-4 border-2 transition-all duration-300 cursor-pointer',
        'hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]',
        expired
          ? 'border-red-300 bg-red-50'
          : isExpiringSoon
          ? 'border-yellow-300 bg-yellow-50'
          : isLowStock
          ? 'border-orange-300 bg-orange-50'
          : 'border-gray-100 hover:border-orange-200'
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-800 text-lg">{product.name}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className={cn(
              'px-2 py-0.5 rounded-full text-xs text-white font-medium',
              categoryColors[product.category]
            )}>
              {categoryLabels[product.category]}
            </span>
            {product.isOnPromotion && (
              <span className="px-2 py-0.5 rounded-full text-xs bg-red-500 text-white font-medium flex items-center gap-1">
                <Tag className="w-3 h-3" />
                促销
              </span>
            )}
          </div>
        </div>

        {(isLowStock || isExpiringSoon || expired) && (
          <AlertTriangle className={cn(
            'w-5 h-5',
            expired ? 'text-red-500' : isExpiringSoon ? 'text-yellow-500' : 'text-orange-500',
            'animate-pulse'
          )} />
        )}
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">售价</span>
          <span className="font-semibold text-orange-600">¥{product.sellingPrice.toFixed(2)}</span>
        </div>
        {showStock && (
          <div className="flex justify-between">
            <span className="text-gray-500">库存</span>
            <span className={cn(
              'font-semibold',
              expired ? 'text-red-600' : isLowStock ? 'text-orange-600' : 'text-gray-800'
            )}>
              {product.stock} 件
              {isLowStock && !expired && ' (库存不足)'}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-gray-500">保质期</span>
          <span className={cn(
            'font-medium',
            expired ? 'text-red-600' : isExpiringSoon ? 'text-yellow-600' : 'text-gray-800'
          )}>
            {expired
              ? '已过期'
              : isExpiringSoon
              ? `还剩 ${daysRemaining} 天`
              : product.expiryDate}
          </span>
        </div>
      </div>
    </div>
  );
}
