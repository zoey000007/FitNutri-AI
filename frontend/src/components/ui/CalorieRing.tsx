/**
 * 圆环进度组件 —— 类似 Apple Fitness 的活动环
 * 用于展示热量/蛋白质/脂肪/碳水完成度
 */
interface CalorieRingProps {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  unit?: string;
  color?: string;
  trackColor?: string;
}

export default function CalorieRing({
  value,
  max,
  size = 160,
  strokeWidth = 12,
  label = '热量',
  unit = 'kcal',
  color = '#14b8a6',
  trackColor = 'currentColor',
}: CalorieRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percentage = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const offset = circumference - (percentage / 100) * circumference;
  const remaining = Math.max(0, max - value);
  const isExceeded = value > max;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        {/* 背景圆环 */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="text-dark-100 dark:text-dark-800"
          stroke="currentColor"
        />
        {/* 进度圆环 */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          stroke={isExceeded ? '#ef4444' : color}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </svg>
      {/* 中心内容 */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-3xl font-bold text-dark-800 dark:text-white">
          {Math.round(value)}
        </p>
        <p className="text-xs text-dark-400 dark:text-dark-500">
          / {Math.round(max)} {unit}
        </p>
        <p className="text-xs font-medium text-mint-600 dark:text-mint-400 mt-1">
          {isExceeded ? `超标 ${Math.round(value - max)}${unit}` : `剩余 ${Math.round(remaining)}${unit}`}
        </p>
      </div>
    </div>
  );
}
