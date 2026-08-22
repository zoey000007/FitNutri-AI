/**
 * 拍照识餐页面 —— 上传餐图 + 选择餐次 + AI识别 + 结果展示 + 校准编辑 + 下一餐建议
 *
 * 新增功能：
 *   - 识别结果校准：人工增删改食物，修正AI识别误差
 *   - 常见食物快速添加：内置30+常见食物营养数据
 *   - 重量调整后自动按比例重新计算营养
 */
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  Check,
  Flame,
  Beef,
  Droplet,
  Wheat,
  AlertCircle,
  Lightbulb,
  ListChecks,
  Edit3,
  Plus,
  Trash2,
  X,
  Search,
  Save,
  RotateCcw,
} from 'lucide-react';
import { useMealStore } from '../store/mealStore';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ImageUploader from '../components/ImageUploader';
import ProgressBar from '../components/ui/ProgressBar';
import { MEAL_TYPE_LABELS, COMMON_FOODS } from '../utils/constants';
import type { FoodItem, MealType } from '../types';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const mealTypes: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function MealAnalysis() {
  const navigate = useNavigate();
  const { recognizeLoading, recognizeResult, recognizeMeal, calibrateMeal, clearRecognizeResult } = useMealStore();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mealType, setMealType] = useState<MealType>('breakfast');

  // 校准模式状态
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [calibrateFoods, setCalibrateFoods] = useState<FoodItem[]>([]);
  const [calibrateSaving, setCalibrateSaving] = useState(false);

  // 添加食物弹窗
  const [showAddFood, setShowAddFood] = useState(false);
  const [foodSearch, setFoodSearch] = useState('');
  const [addWeight, setAddWeight] = useState(100);

  // 过滤常见食物
  const filteredFoods = useMemo(() => {
    if (!foodSearch.trim()) return COMMON_FOODS.slice(0, 12);
    return COMMON_FOODS.filter((f) =>
      f.food_name.toLowerCase().includes(foodSearch.toLowerCase())
    ).slice(0, 20);
  }, [foodSearch]);

  const handleRecognize = async () => {
    if (!selectedFile) return;
    try {
      await recognizeMeal(selectedFile, mealType);
    } catch {
      // 错误已由拦截器处理
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    clearRecognizeResult();
    setIsCalibrating(false);
    setCalibrateFoods([]);
  };

  // 进入校准模式
  const startCalibration = () => {
    if (!recognizeResult) return;
    setCalibrateFoods([...recognizeResult.foods]);
    setIsCalibrating(true);
  };

  // 取消校准
  const cancelCalibration = () => {
    setIsCalibrating(false);
    setCalibrateFoods([]);
  };

  // 修改食物重量（按比例重新计算营养）
  const updateFoodWeight = (index: number, newWeight: number) => {
    if (newWeight <= 0) return;
    setCalibrateFoods((prev) => {
      const updated = [...prev];
      const food = updated[index];
      const oldWeight = food.estimated_weight_g || 100;
      const ratio = newWeight / oldWeight;
      updated[index] = {
        ...food,
        estimated_weight_g: newWeight,
        calories: Number((food.calories * ratio).toFixed(1)),
        protein_g: Number((food.protein_g * ratio).toFixed(1)),
        fat_g: Number((food.fat_g * ratio).toFixed(1)),
        carb_g: Number((food.carb_g * ratio).toFixed(1)),
        fiber_g: Number((food.fiber_g * ratio).toFixed(1)),
        cholesterol_mg: Number((food.cholesterol_mg * ratio).toFixed(1)),
        sodium_mg: Number((food.sodium_mg * ratio).toFixed(1)),
        potassium_mg: Number((food.potassium_mg * ratio).toFixed(1)),
        calcium_mg: Number((food.calcium_mg * ratio).toFixed(1)),
        iron_mg: Number((food.iron_mg * ratio).toFixed(1)),
        vitamin_a_ug: Number((food.vitamin_a_ug * ratio).toFixed(1)),
        vitamin_c_mg: Number((food.vitamin_c_mg * ratio).toFixed(1)),
        vitamin_d_ug: Number((food.vitamin_d_ug * ratio).toFixed(1)),
        vitamin_e_mg: Number((food.vitamin_e_mg * ratio).toFixed(1)),
        vitamin_b12_ug: Number((food.vitamin_b12_ug * ratio).toFixed(2)),
      };
      return updated;
    });
  };

  // 修改食物名称
  const updateFoodName = (index: number, newName: string) => {
    setCalibrateFoods((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], food_name: newName };
      return updated;
    });
  };

  // 删除食物
  const removeFood = (index: number) => {
    setCalibrateFoods((prev) => prev.filter((_, i) => i !== index));
  };

  // 添加常见食物
  const addCommonFood = (food: Omit<FoodItem, 'estimated_weight_g'>) => {
    const weight = addWeight || 100;
    const ratio = weight / 100;
    const newFood: FoodItem = {
      food_name: food.food_name,
      estimated_weight_g: weight,
      calories: Number((food.calories * ratio).toFixed(1)),
      protein_g: Number((food.protein_g * ratio).toFixed(1)),
      fat_g: Number((food.fat_g * ratio).toFixed(1)),
      carb_g: Number((food.carb_g * ratio).toFixed(1)),
      fiber_g: Number((food.fiber_g * ratio).toFixed(1)),
      cholesterol_mg: Number((food.cholesterol_mg * ratio).toFixed(1)),
      sodium_mg: Number((food.sodium_mg * ratio).toFixed(1)),
      potassium_mg: Number((food.potassium_mg * ratio).toFixed(1)),
      calcium_mg: Number((food.calcium_mg * ratio).toFixed(1)),
      iron_mg: Number((food.iron_mg * ratio).toFixed(1)),
      vitamin_a_ug: Number((food.vitamin_a_ug * ratio).toFixed(1)),
      vitamin_c_mg: Number((food.vitamin_c_mg * ratio).toFixed(1)),
      vitamin_d_ug: Number((food.vitamin_d_ug * ratio).toFixed(1)),
      vitamin_e_mg: Number((food.vitamin_e_mg * ratio).toFixed(1)),
      vitamin_b12_ug: Number((food.vitamin_b12_ug * ratio).toFixed(2)),
    };
    setCalibrateFoods((prev) => [...prev, newFood]);
    toast.success(`已添加 ${food.food_name} (${weight}g)`);
    setShowAddFood(false);
    setFoodSearch('');
  };

  // 计算校准后的营养汇总
  const calibratedTotals = useMemo(() => {
    const totals = {
      calories: 0,
      protein_g: 0,
      fat_g: 0,
      carb_g: 0,
    };
    for (const food of calibrateFoods) {
      totals.calories += food.calories;
      totals.protein_g += food.protein_g;
      totals.fat_g += food.fat_g;
      totals.carb_g += food.carb_g;
    }
    return totals;
  }, [calibrateFoods]);

  // 保存校准
  const handleSaveCalibration = async () => {
    if (!recognizeResult) return;
    if (calibrateFoods.length === 0) {
      toast.error('至少保留一种食物');
      return;
    }
    setCalibrateSaving(true);
    try {
      await calibrateMeal(recognizeResult.meal.id, calibrateFoods);
      setIsCalibrating(false);
      toast.success('校准已保存');
    } catch {
      // 错误已处理
    } finally {
      setCalibrateSaving(false);
    }
  };

  // 当前显示的食物列表
  const displayFoods = isCalibrating ? calibrateFoods : (recognizeResult?.foods || []);

  // 当前显示的营养汇总
  const displayTotals = isCalibrating
    ? calibratedTotals
    : recognizeResult?.meal
      ? {
          calories: recognizeResult.meal.total_calories,
          protein_g: recognizeResult.meal.total_protein_g,
          fat_g: recognizeResult.meal.total_fat_g,
          carb_g: recognizeResult.meal.total_carb_g,
        }
      : null;

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      {/* 标题 */}
      <div>
        <h1 className="text-2xl font-bold text-dark-800 dark:text-white flex items-center gap-2">
          <Camera className="h-6 w-6 text-mint-500" />
          拍照识餐
        </h1>
        <p className="text-sm text-dark-400 dark:text-dark-500 mt-1">
          上传餐食图片，AI 视觉模型自动识别食物种类与营养成分
        </p>
      </div>

      {/* 餐次选择 */}
      {!recognizeResult && (
        <Card padding="md">
          <p className="text-sm font-medium text-dark-600 dark:text-dark-300 mb-3">选择餐次</p>
          <div className="grid grid-cols-4 gap-2">
            {mealTypes.map((type) => (
              <button
                key={type}
                onClick={() => setMealType(type)}
                className={clsx(
                  'py-3 px-2 rounded-xl text-sm font-medium transition-all',
                  mealType === type
                    ? 'bg-mint-500 text-white shadow-md shadow-mint-500/20'
                    : 'bg-dark-100 dark:bg-dark-800 text-dark-500 dark:text-dark-400 hover:bg-dark-200 dark:hover:bg-dark-700'
                )}
              >
                {MEAL_TYPE_LABELS[type]}
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* 图片上传 */}
      {!recognizeResult && (
        <Card padding="md">
          <ImageUploader
            onFileSelected={(file) => setSelectedFile(file)}
            loading={recognizeLoading}
          />
        </Card>
      )}

      {/* 识别按钮 */}
      {selectedFile && !recognizeResult && (
        <Button
          onClick={handleRecognize}
          loading={recognizeLoading}
          size="lg"
          className="w-full"
        >
          <Camera className="h-5 w-5" />
          {recognizeLoading ? 'AI 识别中...' : '开始识别'}
        </Button>
      )}

      {/* 识别结果 */}
      {recognizeResult && (
        <div className="space-y-4 animate-slide-up">
          {/* 成功提示 + 操作按钮 */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isCalibrating ? (
                <>
                  <Edit3 className="h-5 w-5 text-amber-500" />
                  <span className="font-medium text-amber-600 dark:text-amber-400">
                    校准模式 · {calibrateFoods.length} 种食物
                  </span>
                </>
              ) : (
                <>
                  <Check className="h-5 w-5 text-mint-600 dark:text-mint-400" />
                  <span className="font-medium text-mint-600 dark:text-mint-400">识别成功</span>
                  <span className="text-sm text-dark-400">
                    · {recognizeResult.foods.length} 种食物
                  </span>
                </>
              )}
            </div>
            <div className="flex gap-2">
              {isCalibrating ? (
                <>
                  <Button variant="ghost" size="sm" onClick={cancelCalibration}>
                    <RotateCcw className="h-4 w-4" />
                    取消
                  </Button>
                  <Button size="sm" onClick={handleSaveCalibration} loading={calibrateSaving}>
                    <Save className="h-4 w-4" />
                    保存
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="secondary" size="sm" onClick={startCalibration}>
                    <Edit3 className="h-4 w-4" />
                    校准食物
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleReset}>
                    重新识别
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* 营养汇总 */}
          {displayTotals && (
            <Card padding="md">
              <h3 className="text-base font-bold text-dark-800 dark:text-white mb-4">
                {isCalibrating ? '校准后营养' : '本餐营养汇总'}
              </h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: '热量', value: displayTotals.calories, unit: 'kcal', icon: Flame, color: 'text-orange-500', bg: 'bg-orange-100 dark:bg-orange-900/20' },
                  { label: '蛋白质', value: displayTotals.protein_g, unit: 'g', icon: Beef, color: 'text-mint-600', bg: 'bg-mint-100 dark:bg-mint-900/20' },
                  { label: '脂肪', value: displayTotals.fat_g, unit: 'g', icon: Droplet, color: 'text-amber-500', bg: 'bg-amber-100 dark:bg-amber-900/20' },
                  { label: '碳水', value: displayTotals.carb_g, unit: 'g', icon: Wheat, color: 'text-indigo-500', bg: 'bg-indigo-100 dark:bg-indigo-900/20' },
                ].map((item) => (
                  <div key={item.label} className="text-center">
                    <div className={`mx-auto w-10 h-10 rounded-xl ${item.bg} flex items-center justify-center mb-2`}>
                      <item.icon className={`h-5 w-5 ${item.color}`} />
                    </div>
                    <p className="text-xl font-bold text-dark-800 dark:text-white">
                      {Number(item.value).toFixed(1)}
                      <span className="text-xs text-dark-400 ml-1">{item.unit}</span>
                    </p>
                    <p className="text-xs text-dark-400">{item.label}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 食物明细（校准模式可编辑） */}
          <Card padding="md">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ListChecks className="h-5 w-5 text-mint-500" />
                <h3 className="text-base font-bold text-dark-800 dark:text-white">食物明细</h3>
              </div>
              {isCalibrating && (
                <Button variant="secondary" size="sm" onClick={() => setShowAddFood(true)}>
                  <Plus className="h-4 w-4" />
                  添加食物
                </Button>
              )}
            </div>
            <div className="space-y-2">
              {displayFoods.length === 0 && (
                <p className="text-center text-sm text-dark-400 py-8">暂无食物</p>
              )}
              {displayFoods.map((food, idx) => (
                <div
                  key={idx}
                  className={clsx(
                    'p-3 rounded-xl bg-dark-50 dark:bg-dark-850',
                    isCalibrating && 'ring-1 ring-mint-300 dark:ring-mint-700/50'
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    {isCalibrating ? (
                      <input
                        type="text"
                        value={food.food_name}
                        onChange={(e) => updateFoodName(idx, e.target.value)}
                        className="flex-1 bg-white dark:bg-dark-800 border border-dark-200 dark:border-dark-700 rounded-lg px-2 py-1 text-sm font-medium text-dark-700 dark:text-dark-200 focus:outline-none focus:border-mint-400"
                      />
                    ) : (
                      <p className="text-sm font-medium text-dark-700 dark:text-dark-200">
                        {food.food_name}
                      </p>
                    )}
                    {isCalibrating && (
                      <button
                        onClick={() => removeFood(idx)}
                        className="ml-2 p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    {isCalibrating ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-dark-400">重量</span>
                        <input
                          type="number"
                          value={food.estimated_weight_g}
                          onChange={(e) => updateFoodWeight(idx, Number(e.target.value) || 0)}
                          className="w-20 bg-white dark:bg-dark-800 border border-dark-200 dark:border-dark-700 rounded-lg px-2 py-1 text-sm text-dark-700 dark:text-dark-200 text-center focus:outline-none focus:border-mint-400"
                          min="1"
                        />
                        <span className="text-xs text-dark-400">g</span>
                      </div>
                    ) : (
                      <p className="text-xs text-dark-400">估算 {food.estimated_weight_g}g</p>
                    )}
                    <div className="flex gap-4 text-right text-xs">
                      <div>
                        <p className="font-semibold text-dark-700 dark:text-dark-200">{Number(food.calories).toFixed(0)}</p>
                        <p className="text-dark-400">kcal</p>
                      </div>
                      <div>
                        <p className="font-semibold text-mint-600 dark:text-mint-400">{Number(food.protein_g).toFixed(1)}</p>
                        <p className="text-dark-400">蛋白g</p>
                      </div>
                      <div>
                        <p className="font-semibold text-amber-500">{Number(food.fat_g).toFixed(1)}</p>
                        <p className="text-dark-400">脂肪g</p>
                      </div>
                      <div>
                        <p className="font-semibold text-indigo-500">{Number(food.carb_g).toFixed(1)}</p>
                        <p className="text-dark-400">碳水g</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* AI 分析（非校准模式显示） */}
          {!isCalibrating && recognizeResult.analysis && (
            <Card padding="md">
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle className="h-5 w-5 text-mint-500" />
                <h3 className="text-base font-bold text-dark-800 dark:text-white">AI 分析</h3>
              </div>
              <p className="text-sm text-dark-600 dark:text-dark-300 leading-relaxed mb-3">
                {typeof recognizeResult.analysis === 'string'
                  ? recognizeResult.analysis
                  : recognizeResult.analysis.suggestions}
              </p>
              {typeof recognizeResult.analysis !== 'string' && (
                <div className="flex flex-wrap gap-2">
                  {recognizeResult.analysis.excess_nutrients?.map((item, idx) => (
                    <span key={`e${idx}`} className="tag tag-danger">{item} 超标</span>
                  ))}
                  {recognizeResult.analysis.lacking_nutrients?.map((item, idx) => (
                    <span key={`l${idx}`} className="tag tag-warning">{item} 不足</span>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* 下一餐建议（非校准模式显示） */}
          {!isCalibrating && recognizeResult.daily_gap && (
            <Card padding="md" className="bg-gradient-to-br from-mint-50 to-white dark:from-mint-900/10 dark:to-dark-900 border-mint-200 dark:border-mint-800/50">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="h-5 w-5 text-mint-500" />
                <h3 className="text-base font-bold text-dark-800 dark:text-white">下一餐营养补充建议</h3>
              </div>
              <p className="text-sm text-dark-600 dark:text-dark-300 leading-relaxed mb-3">
                {recognizeResult.daily_gap.next_meal_suggestion}
              </p>
              {recognizeResult.daily_gap.recommended_foods?.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-dark-400 mb-2">推荐食材</p>
                  <div className="flex flex-wrap gap-2">
                    {recognizeResult.daily_gap.recommended_foods.map((food: string, idx: number) => (
                      <span key={idx} className="tag tag-mint">{food}</span>
                    ))}
                  </div>
                </div>
              )}
              {/* 当日进度 */}
              <div className="mt-4 space-y-3 pt-4 border-t border-mint-200 dark:border-mint-800/50">
                <ProgressBar
                  value={recognizeResult.daily_gap.consumed.calories}
                  max={recognizeResult.daily_gap.quota.daily_calories}
                  label="热量进度"
                  unit="kcal"
                />
                <ProgressBar
                  value={recognizeResult.daily_gap.consumed.protein_g}
                  max={recognizeResult.daily_gap.quota.daily_protein_g}
                  label="蛋白质进度"
                  unit="g"
                />
                <ProgressBar
                  value={recognizeResult.daily_gap.consumed.fat_g}
                  max={recognizeResult.daily_gap.quota.daily_fat_g}
                  label="脂肪进度"
                  unit="g"
                />
                <ProgressBar
                  value={recognizeResult.daily_gap.consumed.carb_g}
                  max={recognizeResult.daily_gap.quota.daily_carb_g}
                  label="碳水进度"
                  unit="g"
                />
              </div>
            </Card>
          )}

          {/* 操作按钮 */}
          {!isCalibrating && (
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={handleReset}>
                继续识餐
              </Button>
              <Button className="flex-1" onClick={() => navigate('/')}>
                查看仪表盘
              </Button>
            </div>
          )}
        </div>
      )}

      {/* 添加食物弹窗 */}
      {showAddFood && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-dark-900 rounded-2xl w-full max-w-md max-h-[80vh] flex flex-col animate-fade-in">
            {/* 弹窗头部 */}
            <div className="flex items-center justify-between p-4 border-b border-dark-100 dark:border-dark-800">
              <h3 className="font-bold text-dark-800 dark:text-white">添加食物</h3>
              <button
                onClick={() => setShowAddFood(false)}
                className="p-1.5 rounded-lg text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 搜索框 */}
            <div className="p-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-dark-400" />
                <input
                  type="text"
                  value={foodSearch}
                  onChange={(e) => setFoodSearch(e.target.value)}
                  placeholder="搜索食物名称..."
                  className="input-base pl-9"
                  autoFocus
                />
              </div>
              <div className="flex items-center gap-2 mt-3">
                <span className="text-sm text-dark-500">重量：</span>
                <input
                  type="number"
                  value={addWeight}
                  onChange={(e) => setAddWeight(Number(e.target.value) || 0)}
                  className="w-20 input-base text-center"
                  min="1"
                />
                <span className="text-sm text-dark-400">g</span>
              </div>
            </div>

            {/* 食物列表 */}
            <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2">
              {filteredFoods.length === 0 ? (
                <p className="text-center text-sm text-dark-400 py-8">未找到匹配的食物</p>
              ) : (
                filteredFoods.map((food, idx) => (
                  <button
                    key={idx}
                    onClick={() => addCommonFood(food)}
                    className="w-full p-3 rounded-xl bg-dark-50 dark:bg-dark-850 hover:bg-mint-50 dark:hover:bg-mint-900/20 text-left transition-colors"
                  >
                    <p className="text-sm font-medium text-dark-700 dark:text-dark-200 mb-1">
                      {food.food_name}
                    </p>
                    <p className="text-xs text-dark-400">
                      每100g · {food.calories}kcal · 蛋白{food.protein_g}g · 碳水{food.carb_g}g
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
