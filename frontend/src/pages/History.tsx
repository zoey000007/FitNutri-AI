/**
 * 历史记录页面 —— 按日期浏览所有餐次记录
 * 支持分页、日期范围筛选、查看详情、删除
 */
import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History as HistoryIcon,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Calendar,
  Flame,
  Beef,
  Search,
  Utensils,
  Camera,
} from 'lucide-react';
import { useMealStore } from '../store/mealStore';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import {
  MEAL_TYPE_LABELS,
  MEAL_TYPE_ICONS,
  NUTRIENT_LABELS,
} from '../utils/constants';
import dayjs from 'dayjs';
import type { Meal } from '../types';

export default function History() {
  const navigate = useNavigate();
  const {
    history,
    historyTotal,
    historyPage,
    historyPageSize,
    historyLoading,
    fetchHistory,
    deleteMeal,
  } = useMealStore();

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  useEffect(() => {
    fetchHistory(1, 10);
  }, []);

  const handleSearch = () => {
    fetchHistory(1, historyPageSize, startDate || undefined, endDate || undefined);
  };

  const handlePageChange = (newPage: number) => {
    fetchHistory(newPage, historyPageSize, startDate || undefined, endDate || undefined);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除此餐次记录吗？')) return;
    await deleteMeal(id);
  };

  const totalPages = Math.ceil(historyTotal / historyPageSize);

  // 按日期分组
  const groupedHistory = useMemo(() => {
    const groups: { date: string; meals: typeof history; totalCalories: number; totalProtein: number; totalFat: number; totalCarb: number }[] = [];
    const map = new Map<string, typeof history>();
    history.forEach((meal) => {
      const dateKey = dayjs(meal.meal_date).format('YYYY-MM-DD');
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey)!.push(meal);
    });
    map.forEach((meals, date) => {
      const totalCalories = meals.reduce((sum, m) => sum + Number(m.total_calories), 0);
      const totalProtein = meals.reduce((sum, m) => sum + Number(m.total_protein_g), 0);
      const totalFat = meals.reduce((sum, m) => sum + Number(m.total_fat_g), 0);
      const totalCarb = meals.reduce((sum, m) => sum + Number(m.total_carb_g), 0);
      groups.push({ date, meals, totalCalories, totalProtein, totalFat, totalCarb });
    });
    return groups;
  }, [history]);

  const openDetail = (meal: Meal) => {
    setSelectedMeal(meal);
    setShowDetail(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 标题 */}
      <div>
        <h1 className="text-2xl font-bold text-dark-800 dark:text-white flex items-center gap-2">
          <HistoryIcon className="h-6 w-6 text-mint-500" />
          历史记录
        </h1>
        <p className="text-sm text-dark-400 dark:text-dark-500 mt-1">
          查看所有餐次记录与营养详情
        </p>
      </div>

      {/* 筛选 */}
      <Card padding="md">
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-1.5">
              开始日期
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-base"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-1.5">
              结束日期
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-base"
            />
          </div>
          <Button onClick={handleSearch} variant="secondary">
            <Search className="h-4 w-4" />
            查询
          </Button>
        </div>
      </Card>

      {/* 记录列表 */}
      {historyLoading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" text="加载历史记录..." />
        </div>
      ) : history.length === 0 ? (
        <Card padding="lg" className="text-center py-16">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-dark-100 dark:bg-dark-800 flex items-center justify-center mb-4">
            <Utensils className="h-8 w-8 text-dark-300 dark:text-dark-600" />
          </div>
          <p className="text-base font-medium text-dark-500 dark:text-dark-400">暂无餐次记录</p>
          <p className="text-sm text-dark-400 mt-1 mb-4">去拍照识餐，开始记录你的饮食</p>
          <Button onClick={() => navigate('/recognize')} size="sm">
            <Camera className="h-4 w-4" />
            去识餐
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {groupedHistory.map((group) => (
            <div key={group.date}>
              {/* 日期标题 */}
              <div className="flex items-center gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-mint-500" />
                  <span className="text-sm font-bold text-dark-700 dark:text-dark-200">
                    {dayjs(group.date).format('M月D日 dddd')}
                  </span>
                </div>
                <div className="flex-1 h-px bg-dark-100 dark:bg-dark-800" />
                <div className="flex items-center gap-3 text-xs text-dark-400">
                  <span className="flex items-center gap-1">
                    <Flame className="h-3 w-3 text-orange-500" />
                    {group.totalCalories.toFixed(0)} kcal
                  </span>
                  <span className="flex items-center gap-1">
                    <Beef className="h-3 w-3 text-mint-500" />
                    {group.totalProtein.toFixed(1)}g
                  </span>
                  <span className="text-dark-400">{group.meals.length} 餐</span>
                </div>
              </div>
              {/* 当日宏量营养素比例条 */}
              {group.totalCalories > 0 && (
                <div className="flex h-1.5 rounded-full overflow-hidden bg-dark-100 dark:bg-dark-800 mb-3 ml-1 max-w-xs">
                  <div className="macro-bar bg-mint-500" style={{ width: `${Math.min(100, (group.totalProtein * 4 / group.totalCalories) * 100)}%` }} />
                  <div className="macro-bar bg-amber-400" style={{ width: `${Math.min(100, (group.totalFat * 9 / group.totalCalories) * 100)}%` }} />
                  <div className="macro-bar bg-indigo-500" style={{ width: `${Math.min(100, (group.totalCarb * 4 / group.totalCalories) * 100)}%` }} />
                </div>
              )}
              {/* 餐次列表 */}
              <div className="space-y-3 ml-1">
          {group.meals.map((meal) => (
            <Card
              key={meal.id}
              hover
              padding="md"
              className="cursor-pointer"
              onClick={() => openDetail(meal)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span className="text-2xl flex-shrink-0">
                    {MEAL_TYPE_ICONS[meal.meal_type]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-dark-700 dark:text-dark-200">
                        {MEAL_TYPE_LABELS[meal.meal_type]}
                      </span>
                      <span className="text-xs text-dark-400">
                        {dayjs(meal.meal_date).format('M月D日')}
                      </span>
                    </div>
                    {meal.items && meal.items.length > 0 && (
                      <p className="text-xs text-dark-400 mt-0.5 truncate">
                        {meal.items.map((i) => i.food_name).join('、')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 flex-shrink-0">
                  {/* 营养摘要 */}
                  <div className="hidden sm:flex items-center gap-3 text-right">
                    <div>
                      <p className="text-sm font-bold text-orange-500 flex items-center gap-0.5 justify-end">
                        <Flame className="h-3 w-3" />
                        {Number(meal.total_calories).toFixed(0)}
                      </p>
                      <p className="text-[10px] text-dark-400">kcal</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-mint-600 flex items-center gap-0.5 justify-end">
                        <Beef className="h-3 w-3" />
                        {Number(meal.total_protein_g).toFixed(1)}
                      </p>
                      <p className="text-[10px] text-dark-400">蛋白g</p>
                    </div>
                  </div>
                  {/* 删除 */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(meal.id);
                    }}
                    className="p-2 rounded-lg text-dark-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 分页 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handlePageChange(historyPage - 1)}
            disabled={historyPage <= 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-dark-500 dark:text-dark-400">
            {historyPage} / {totalPages}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handlePageChange(historyPage + 1)}
            disabled={historyPage >= totalPages}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* 餐次详情弹窗 */}
      <Modal
        isOpen={showDetail}
        onClose={() => setShowDetail(false)}
        title="餐次详情"
        size="lg"
      >
        {selectedMeal && (
          <div className="space-y-4">
            {/* 基本信息 */}
            <div className="flex items-center gap-3 pb-3 border-b border-dark-100 dark:border-dark-800">
              <span className="text-3xl">{MEAL_TYPE_ICONS[selectedMeal.meal_type]}</span>
              <div>
                <p className="font-bold text-dark-800 dark:text-white">
                  {MEAL_TYPE_LABELS[selectedMeal.meal_type]}
                </p>
                <p className="text-sm text-dark-400">
                  {dayjs(selectedMeal.meal_date).format('YYYY年M月D日')}
                </p>
              </div>
            </div>

            {/* 宏量营养素 */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: '热量', value: selectedMeal.total_calories, unit: 'kcal', color: 'text-orange-500' },
                { label: '蛋白质', value: selectedMeal.total_protein_g, unit: 'g', color: 'text-mint-600' },
                { label: '脂肪', value: selectedMeal.total_fat_g, unit: 'g', color: 'text-amber-500' },
                { label: '碳水', value: selectedMeal.total_carb_g, unit: 'g', color: 'text-indigo-500' },
              ].map((item) => (
                <div key={item.label} className="text-center p-3 rounded-xl bg-dark-50 dark:bg-dark-850">
                  <p className={`text-lg font-bold ${item.color}`}>
                    {Number(item.value).toFixed(1)}
                  </p>
                  <p className="text-xs text-dark-400 mt-0.5">{item.label}</p>
                </div>
              ))}
            </div>

            {/* 微量营养素 */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { key: 'total_fiber_g', label: '膳食纤维' },
                { key: 'total_sodium_mg', label: '钠' },
                { key: 'total_potassium_mg', label: '钾' },
                { key: 'total_calcium_mg', label: '钙' },
                { key: 'total_iron_mg', label: '铁' },
                { key: 'vitamin_a_ug', label: '维生素A' },
                { key: 'vitamin_c_mg', label: '维生素C' },
                { key: 'vitamin_d_ug', label: '维生素D' },
              ].map((item) => {
                const value = (selectedMeal as any)[item.key];
                const nutrient = NUTRIENT_LABELS[item.key.replace('total_', '')];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-dark-50 dark:bg-dark-850"
                  >
                    <span className="text-xs text-dark-500 dark:text-dark-400">{item.label}</span>
                    <span className="text-xs font-medium text-dark-700 dark:text-dark-200">
                      {Number(value).toFixed(1)}{nutrient?.unit || ''}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* 食物明细 */}
            {selectedMeal.items && selectedMeal.items.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-dark-700 dark:text-dark-200 mb-2">
                  食物明细
                </h4>
                <div className="space-y-2">
                  {selectedMeal.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-xl bg-dark-50 dark:bg-dark-850"
                    >
                      <div>
                        <p className="text-sm font-medium text-dark-700 dark:text-dark-200">
                          {item.food_name}
                        </p>
                        <p className="text-xs text-dark-400">估算 {item.estimated_weight_g}g</p>
                      </div>
                      <div className="flex gap-4 text-xs text-right">
                        <div>
                          <span className="font-semibold text-orange-500">{Number(item.calories).toFixed(0)}</span>
                          <span className="text-dark-400"> kcal</span>
                        </div>
                        <div>
                          <span className="font-semibold text-mint-600">{Number(item.protein_g).toFixed(1)}</span>
                          <span className="text-dark-400">g蛋白</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI 分析摘要 */}
            {selectedMeal.analysis_summary && (
              <div className="p-4 rounded-xl bg-mint-50 dark:bg-mint-900/10">
                <h4 className="text-sm font-bold text-mint-700 dark:text-mint-300 mb-1">
                  AI 分析
                </h4>
                <p className="text-sm text-dark-600 dark:text-dark-300 leading-relaxed">
                  {selectedMeal.analysis_summary}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
