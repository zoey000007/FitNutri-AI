/**
 * 历史记录页面 —— 按日期浏览所有餐次记录
 * 支持分页、日期范围筛选、查看详情、删除
 */
import { useEffect, useState } from 'react';
import {
  History as HistoryIcon,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Calendar,
  Flame,
  Beef,
  Search,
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
        <Card padding="lg" className="text-center py-12">
          <Calendar className="h-10 w-10 text-dark-300 dark:text-dark-700 mx-auto mb-3" />
          <p className="text-sm text-dark-400">暂无餐次记录</p>
          <p className="text-xs text-dark-400 mt-1">去拍照识餐，开始记录你的饮食</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {history.map((meal) => (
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
                { key: 'total_cholesterol_mg', label: '胆固醇' },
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
