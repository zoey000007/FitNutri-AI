/**
 * 仪表盘页面 —— 当日营养概览、进度条、缺口分析、下一餐建议、历史趋势
 */
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame,
  Beef,
  Droplet,
  Wheat,
  TrendingUp,
  AlertCircle,
  Lightbulb,
  Camera,
  ArrowRight,
} from 'lucide-react';
import { useMealStore } from '../store/mealStore';
import { useAuthStore } from '../store/authStore';
import Card from '../components/ui/Card';
import ProgressBar from '../components/ui/ProgressBar';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import {
  MacroNutrientRadar,
  CalorieTrendChart,
  MacroBreakdownBar,
} from '../components/NutritionChart';
import { GOAL_LABELS, MEAL_TYPE_LABELS, MEAL_TYPE_ICONS } from '../utils/constants';
import dayjs from 'dayjs';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { dailyData, dailyLoading, trend, trendLoading, fetchDailyData, fetchTrend } = useMealStore();

  useEffect(() => {
    fetchDailyData();
    fetchTrend(7);
  }, []);

  if (dailyLoading && !dailyData) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" text="加载今日数据..." />
      </div>
    );
  }

  // 未配置健身档案时引导
  if (!user?.daily_calories || user.daily_calories === 0) {
    return (
      <Card padding="lg" className="text-center py-12">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-mint-100 dark:bg-mint-900/30 flex items-center justify-center mb-4">
          <Camera className="h-8 w-8 text-mint-600 dark:text-mint-400" />
        </div>
        <h2 className="text-xl font-bold text-dark-800 dark:text-white mb-2">
          欢迎来到 FitNutri-AI
        </h2>
        <p className="text-sm text-dark-400 dark:text-dark-500 mb-6 max-w-md mx-auto">
          完善健身档案后系统将自动计算你的每日营养配额，拍照识餐即可开启智能营养追踪
        </p>
        <button
          onClick={() => navigate('/profile')}
          className="btn btn-primary"
        >
          去完善健身档案
          <ArrowRight className="h-4 w-4" />
        </button>
      </Card>
    );
  }

  const gap = dailyData?.gap_analysis;
  const summary = dailyData?.daily_summary || {};
  const meals = dailyData?.meals || [];

  // 今日数据卡片
  const statCards = [
    {
      label: '热量',
      value: summary.total_calories || 0,
      max: dailyData?.quota?.daily_calories || 0,
      unit: 'kcal',
      icon: Flame,
      color: 'text-orange-500',
      bg: 'bg-orange-100 dark:bg-orange-900/20',
    },
    {
      label: '蛋白质',
      value: summary.total_protein_g || 0,
      max: dailyData?.quota?.daily_protein_g || 0,
      unit: 'g',
      icon: Beef,
      color: 'text-mint-600',
      bg: 'bg-mint-100 dark:bg-mint-900/20',
    },
    {
      label: '脂肪',
      value: summary.total_fat_g || 0,
      max: dailyData?.quota?.daily_fat_g || 0,
      unit: 'g',
      icon: Droplet,
      color: 'text-amber-500',
      bg: 'bg-amber-100 dark:bg-amber-900/20',
    },
    {
      label: '碳水',
      value: summary.total_carb_g || 0,
      max: dailyData?.quota?.daily_carb_g || 0,
      unit: 'g',
      icon: Wheat,
      color: 'text-indigo-500',
      bg: 'bg-indigo-100 dark:bg-indigo-900/20',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 日期 + 目标 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-dark-800 dark:text-white">
            今日营养概览
          </h1>
          <p className="text-sm text-dark-400 dark:text-dark-500 mt-0.5">
            {dayjs().format('YYYY 年 M 月 D 日 · dddd')}
          </p>
        </div>
        {user?.goal && (
          <div className="tag tag-mint text-sm">
            目标：{GOAL_LABELS[user.goal] || user.goal}
          </div>
        )}
      </div>

      {/* 宏量营养素卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Card key={card.label} hover padding="md" className="animate-slide-up">
            <div className="flex items-start justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center`}>
                <card.icon className={`h-5 w-5 ${card.color}`} />
              </div>
              <span className="text-xs text-dark-400">{card.label}</span>
            </div>
            <p className="text-2xl font-bold text-dark-800 dark:text-white">
              {Number(card.value).toFixed(0)}
              <span className="text-sm text-dark-400 ml-1">{card.unit}</span>
            </p>
            <div className="mt-2">
              <ProgressBar
                value={Number(card.value)}
                max={Number(card.max)}
                unit={card.unit}
                showPercentage={false}
                size="sm"
              />
            </div>
            <p className="text-xs text-dark-400 mt-1.5">
              配额 {Number(card.max).toFixed(0)}{card.unit}
            </p>
          </Card>
        ))}
      </div>

      {/* 下一餐建议 + 缺口分析 */}
      {gap && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 下一餐建议（占 2 列） */}
          <Card padding="lg" className="lg:col-span-2 bg-gradient-to-br from-mint-50 to-white dark:from-mint-900/10 dark:to-dark-900 border-mint-200 dark:border-mint-800/50">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-mint-500 flex items-center justify-center">
                <Lightbulb className="h-4 w-4 text-white" />
              </div>
              <h3 className="text-base font-bold text-dark-800 dark:text-white">下一餐营养建议</h3>
            </div>
            <p className="text-sm text-dark-600 dark:text-dark-300 leading-relaxed mb-4">
              {gap.next_meal_suggestion}
            </p>
            {gap.recommended_foods.length > 0 && (
              <div>
                <p className="text-xs font-medium text-dark-400 mb-2">推荐食材</p>
                <div className="flex flex-wrap gap-2">
                  {gap.recommended_foods.map((food, idx) => (
                    <span key={idx} className="tag tag-mint">
                      {food}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* 超标/不足提醒 */}
          <Card padding="md">
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              <h3 className="text-base font-bold text-dark-800 dark:text-white">营养提醒</h3>
            </div>
            {gap.excess.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-medium text-red-500 mb-1.5">超标项</p>
                <div className="flex flex-wrap gap-1.5">
                  {gap.excess.map((item, idx) => (
                    <span key={idx} className="tag tag-danger">{item}</span>
                  ))}
                </div>
              </div>
            )}
            {gap.lacking.length > 0 && (
              <div>
                <p className="text-xs font-medium text-amber-500 mb-1.5">不足项</p>
                <div className="flex flex-wrap gap-1.5">
                  {gap.lacking.map((item, idx) => (
                    <span key={idx} className="tag tag-warning">{item}</span>
                  ))}
                </div>
              </div>
            )}
            {gap.excess.length === 0 && gap.lacking.length === 0 && (
              <p className="text-sm text-mint-600 dark:text-mint-400">营养均衡，继续保持！</p>
            )}
          </Card>
        </div>
      )}

      {/* 图表区 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 雷达图 */}
        <Card padding="md">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-mint-500" />
            <h3 className="text-base font-bold text-dark-800 dark:text-white">宏量营养素完成度</h3>
          </div>
          <MacroNutrientRadar gap={gap} />
        </Card>

        {/* 三大营养素进度 */}
        <Card padding="md">
          <div className="flex items-center gap-2 mb-4">
            <Beef className="h-5 w-5 text-mint-500" />
            <h3 className="text-base font-bold text-dark-800 dark:text-white">营养素摄入分解</h3>
          </div>
          <MacroBreakdownBar gap={gap} />
        </Card>
      </div>

      {/* 7 天热量趋势 */}
      <Card padding="md">
        <div className="flex items-center gap-2 mb-4">
          <Flame className="h-5 w-5 text-mint-500" />
          <h3 className="text-base font-bold text-dark-800 dark:text-white">近 7 天热量摄入趋势</h3>
        </div>
        {trendLoading ? (
          <LoadingSpinner className="py-10" text="加载趋势数据..." />
        ) : trend.length > 0 ? (
          <CalorieTrendChart trend={trend} />
        ) : (
          <p className="text-sm text-dark-400 text-center py-10">暂无历史数据</p>
        )}
      </Card>

      {/* 今日餐次列表 */}
      <Card padding="md">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-dark-800 dark:text-white">今日餐次</h3>
          <button
            onClick={() => navigate('/recognize')}
            className="text-sm text-mint-600 dark:text-mint-400 hover:underline flex items-center gap-1"
          >
            <Camera className="h-4 w-4" />
            添加餐次
          </button>
        </div>
        {meals.length === 0 ? (
          <div className="text-center py-10">
            <Camera className="h-10 w-10 text-dark-300 dark:text-dark-700 mx-auto mb-2" />
            <p className="text-sm text-dark-400">今天还没有记录，去拍一张餐食照片吧！</p>
          </div>
        ) : (
          <div className="space-y-3">
            {meals.map((meal) => (
              <div
                key={meal.id}
                className="flex items-center justify-between p-3 rounded-xl bg-dark-50 dark:bg-dark-850 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{MEAL_TYPE_ICONS[meal.meal_type]}</span>
                  <div>
                    <p className="text-sm font-medium text-dark-700 dark:text-dark-200">
                      {MEAL_TYPE_LABELS[meal.meal_type]}
                    </p>
                    <p className="text-xs text-dark-400">
                      {Number(meal.total_calories).toFixed(0)} kcal · {Number(meal.total_protein_g).toFixed(1)}g 蛋白质
                    </p>
                  </div>
                </div>
                {meal.items && meal.items.length > 0 && (
                  <div className="text-right">
                    <p className="text-xs text-dark-400">{meal.items.length} 种食物</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
