/**
 * 营养数据可视化组件 —— 基于 Recharts
 *
 * 包含：
 *   1. 宏量营养素雷达图（蛋白质/脂肪/碳水完成度）
 *   2. 热量趋势折线图
 *   3. 营养素完成度环形图
 */
import { useMemo } from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Area,
  AreaChart,
} from 'recharts';
import { useThemeStore } from '../store/themeStore';
import type { NutritionGap, TrendData } from '../types';
import { MEAL_TYPE_LABELS } from '../utils/constants';

// === 宏量营养素雷达图 ===
export function MacroNutrientRadar({ gap }: { gap: NutritionGap | null }) {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const data = useMemo(() => {
    if (!gap) return [];
    return [
      { nutrient: '热量', 完成度: gap.percentages.calories },
      { nutrient: '蛋白质', 完成度: gap.percentages.protein_g },
      { nutrient: '脂肪', 完成度: gap.percentages.fat_g },
      { nutrient: '碳水', 完成度: gap.percentages.carb_g },
    ];
  }, [gap]);

  if (!gap) return null;

  return (
    <ResponsiveContainer width="100%" height={250}>
      <RadarChart data={data}>
        <PolarGrid stroke={isDark ? '#404040' : '#e5e5e5'} />
        <PolarAngleAxis
          dataKey="nutrient"
          tick={{ fill: isDark ? '#a3a3a3' : '#737373', fontSize: 13 }}
        />
        <PolarRadiusAxis
          angle={90}
          domain={[0, 100]}
          tick={{ fill: isDark ? '#525252' : '#a3a3a3', fontSize: 11 }}
        />
        <Radar
          name="完成度"
          dataKey="完成度"
          stroke="#14b8a6"
          fill="#14b8a6"
          fillOpacity={0.3}
          strokeWidth={2}
        />
        <Tooltip
          contentStyle={{
            background: isDark ? '#1a1a1a' : '#fff',
            border: `1px solid ${isDark ? '#404040' : '#e5e5e5'}`,
            borderRadius: '12px',
            fontSize: '13px',
          }}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}

// === 热量趋势折线图 ===
export function CalorieTrendChart({ trend }: { trend: TrendData[] }) {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const data = useMemo(() => {
    return trend.map((item) => ({
      date: item.meal_date.slice(5), // MM-DD
      热量: Number(item.total_calories) || 0,
      蛋白质: Number(item.total_protein_g) || 0,
      碳水: Number(item.total_carb_g) || 0,
    }));
  }, [trend]);

  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="colorCalories" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#404040' : '#e5e5e5'} />
        <XAxis
          dataKey="date"
          tick={{ fill: isDark ? '#a3a3a3' : '#737373', fontSize: 12 }}
        />
        <YAxis
          tick={{ fill: isDark ? '#a3a3a3' : '#737373', fontSize: 12 }}
        />
        <Tooltip
          contentStyle={{
            background: isDark ? '#1a1a1a' : '#fff',
            border: `1px solid ${isDark ? '#404040' : '#e5e5e5'}`,
            borderRadius: '12px',
            fontSize: '13px',
          }}
        />
        <Area
          type="monotone"
          dataKey="热量"
          stroke="#14b8a6"
          strokeWidth={2.5}
          fill="url(#colorCalories)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

// === 三大宏量营养素饼图数据 ===
export function MacroBreakdownBar({ gap }: { gap: NutritionGap | null }) {
  if (!gap) return null;

  const data = [
    {
      name: '蛋白质',
      consumed: gap.consumed.protein_g,
      remaining: gap.remaining.protein_g,
      color: '#14b8a6',
    },
    {
      name: '脂肪',
      consumed: gap.consumed.fat_g,
      remaining: gap.remaining.fat_g,
      color: '#f59e0b',
    },
    {
      name: '碳水',
      consumed: gap.consumed.carb_g,
      remaining: gap.remaining.carb_g,
      color: '#6366f1',
    },
  ];

  return (
    <div className="space-y-4">
      {data.map((item) => {
        const total = item.consumed + item.remaining;
        const consumedPercent = total > 0 ? (item.consumed / total) * 100 : 0;
        return (
          <div key={item.name}>
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ background: item.color }} />
                <span className="text-sm font-medium text-dark-600 dark:text-dark-300">{item.name}</span>
              </div>
              <span className="text-xs text-dark-400">
                {item.consumed.toFixed(1)}g / {(item.consumed + item.remaining).toFixed(1)}g
              </span>
            </div>
            <div className="w-full h-2.5 bg-dark-100 dark:bg-dark-800 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${consumedPercent}%`,
                  background: item.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
