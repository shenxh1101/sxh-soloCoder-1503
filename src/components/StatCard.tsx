import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  gradient: string;
  trend?: {
    value: number;
    isUp: boolean;
  };
  onClick?: () => void;
}

export default function StatCard({ title, value, icon: Icon, gradient, trend, onClick }: StatCardProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl p-6 text-white transition-all duration-300 cursor-pointer',
        'hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]',
        gradient
      )}
      onClick={onClick}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2" />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <span className="text-white/80 text-sm font-medium">{title}</span>
          <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
            <Icon className="w-6 h-6" />
          </div>
        </div>

        <div className="text-4xl font-bold mb-2">{value}</div>

        {trend && (
          <div className={cn(
            'text-sm font-medium flex items-center gap-1',
            trend.isUp ? 'text-green-200' : 'text-red-200'
          )}>
            {trend.isUp ? '↑' : '↓'} {trend.value}%
            <span className="text-white/60 ml-1">较昨日</span>
          </div>
        )}
      </div>
    </div>
  );
}
