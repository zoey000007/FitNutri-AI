/**
 * 进度条组件 —— 营养完成度可视化
 * 支持不同颜色状态：正常(薄荷绿)、超标(红)、不足(橙)
 */
import clsx from 'clsx';

interface ProgressBarProps {
  value: number;
  max: number;
  label?: string;
  unit?: string;
  showPercentage?: boolean;
  size?: 'sm' | 'md' | 'lg';
  color?: 'auto' | 'mint' | 'warning' | 'danger';
}

export default function ProgressBar({
  value,
  max,
  label,
  unit = '',
  showPercentage = true,
  size = 'md',
  color = 'auto',
}: ProgressBarProps) {
  const percentage = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const isExceeded = value > max * 1.05;
  const isLow = max > 0 && value < max * 0.7;

  const barColor =
    color === 'auto'
      ? isExceeded
        ? 'bg-red-500'
        : isLow
          ? 'bg-amber-400'
          : 'bg-mint-500'
      : {
          mint: 'bg-mint-500',
          warning: 'bg-amber-400',
          danger: 'bg-red-500',
        }[color];

  const heightClass = {
    sm: 'h-1.5',
    md: 'h-2.5',
    lg: 'h-3.5',
  }[size];

  return (
    <div className="w-full">
      {(label || showPercentage) && (
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-sm font-medium text-dark-600 dark:text-dark-300">
            {label}
          </span>
          {showPercentage && (
            <span className={clsx(
              'text-xs font-semibold',
              isExceeded ? 'text-red-500' : isLow ? 'text-amber-500' : 'text-mint-600 dark:text-mint-400'
            )}>
              {value.toFixed(1)}{unit} / {max.toFixed(1)}{unit} ({percentage}%)
            </span>
          )}
        </div>
      )}
      <div className={clsx('progress-track', heightClass)}>
        <div
          className={clsx('h-full rounded-full transition-all duration-700 ease-out', barColor)}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
