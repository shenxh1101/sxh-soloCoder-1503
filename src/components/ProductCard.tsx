import type { Product } from '@/types';
import { categoryLabels, categoryColors } from '@/types';
import { getDaysRemaining, isExpired, isExpiringSoon as isExpiringSoonFn } from '@/utils/date';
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
  const totalStock = product.batches.reduce((s, b) => s + b.quantity, 0);
  const sortedBatches = [...product.batches].sort(
    (a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
  );
  const earliestExpiry = sortedBatches[0]?.expiryDate;
  const daysRemaining = earliestExpiry ? getDaysRemaining(earliestExpiry) : 999;
  const isLowStock = totalStock <= warningThreshold && totalStock > 0;
  const expiringSoon = earliestExpiry ? isExpiringSoonFn(earliestExpiry, expiryWarningDays) : false;
  const expired = earliestExpiry ? isExpired(earliestExpiry) : false;
  const hasAnyStock = totalStock > 0;

  const effectivePrice = product.isOnPromotion && product.promotionPrice
    ? product.promotionPrice
    : product.sellingPrice;

  return (
    <div
      className={cn(
        'bg-white rounded-xl p-4 border-2 transition-all duration-300 cursor-pointer',
        'hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]',
        expired
          ? 'border-red-300 bg-red-50'
          : expiringSoon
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

        {((isLowStock && hasAnyStock) || (expiringSoon && !expired) || expired) && (
          <AlertTriangle className={cn(
            'w-5 h-5',
            expired ? 'text-red-500' : expiringSoon ? 'text-yellow-500' : 'text-orange-500',
            'animate-pulse'
          )} />
        )}
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">售价</span>
          <span className="font-semibold text-orange-600">
            ¥{effectivePrice.toFixed(2)}
            {product.isOnPromotion && product.promotionPrice && (
              <span className="ml-1 text-xs text-gray-400 line-through">
                ¥{product.sellingPrice.toFixed(2)}
              </span>
            )}
          </span>
        </div>
        {showStock && (
          <div className="flex justify-between">
            <span className="text-gray-500">库存</span>
            <span className={cn(
              'font-semibold',
              !hasAnyStock ? 'text-gray-400' : expired ? 'text-red-600' : isLowStock ? 'text-orange-600' : 'text-gray-800'
            )}>
              {totalStock} 件
              {!hasAnyStock && ' (已售罄)'}
              {isLowStock && hasAnyStock && !expired && ' (库存不足)'}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-gray-500">最早到期</span>
          <span className={cn(
            'font-medium',
            expired ? 'text-red-600' : expiringSoon ? 'text-yellow-600' : 'text-gray-800'
          )}>
            {!earliestExpiry
              ? '-'
              : expired
              ? '已过期'
              : expiringSoon
              ? `还剩 ${daysRemaining} 天`
              : earliestExpiry}
          </span>
        </div>
        {product.batches.length > 1 && (
          <div className="text-xs text-gray-400 pt-1 border-t border-gray-100">
            共 {product.batches.length} 个批次
          </div>
        )}
      </div>
    </div>
  );
}
