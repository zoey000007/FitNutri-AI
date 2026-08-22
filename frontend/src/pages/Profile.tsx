/**
 * 健身档案页面 —— 录入性别/年龄/身高/体重/活动量/目标
 * 保存后后端自动计算每日营养配额
 */
import { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Calendar,
  Ruler,
  Weight,
  Activity,
  Target,
  Save,
  TrendingDown,
  Dumbbell,
  Minus,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { userApi } from '../services/api';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';
import {
  ACTIVITY_LEVEL_LABELS,
  ACTIVITY_LEVEL_DESCRIPTIONS,
  GOAL_LABELS,
  GENDER_LABELS,
} from '../utils/constants';
import clsx from 'clsx';

export default function Profile() {
  const { user, fetchUser } = useAuthStore();

  const [form, setForm] = useState({
    gender: 'male' as string,
    age: 25,
    height_cm: 170,
    weight_kg: 65,
    activity_level: 'moderate' as string,
    goal: 'maintain' as string,
  });
  const [loading, setLoading] = useState(false);

  // 从用户信息加载已有档案
  useEffect(() => {
    if (user) {
      setForm({
        gender: user.gender || 'male',
        age: user.age || 25,
        height_cm: user.height_cm || 170,
        weight_kg: user.weight_kg || 65,
        activity_level: user.activity_level || 'moderate',
        goal: user.goal || 'maintain',
      });
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await userApi.updateProfile(form);
      await fetchUser();
      toast.success('健身档案已更新，每日营养配额已重新计算');
    } catch {
      // 错误已由拦截器处理
    } finally {
      setLoading(false);
    }
  };

  const activityLevels = Object.entries(ACTIVITY_LEVEL_LABELS);
  const goals = Object.entries(GOAL_LABELS);

  const goalIcons: Record<string, any> = {
    lose_fat: TrendingDown,
    gain_muscle: Dumbbell,
    maintain: Minus,
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      {/* 标题 */}
      <div>
        <h1 className="text-2xl font-bold text-dark-800 dark:text-white flex items-center gap-2">
          <UserIcon className="h-6 w-6 text-mint-500" />
          健身档案
        </h1>
        <p className="text-sm text-dark-400 dark:text-dark-500 mt-1">
          系统根据档案自动计算每日营养配额（BMR + TDEE + 目标调整）
        </p>
      </div>

      {/* 营养配额展示 */}
      {user && user.daily_calories > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: '每日热量', value: user.daily_calories, unit: 'kcal', color: 'text-orange-500', bg: 'bg-orange-100 dark:bg-orange-900/20' },
            { label: '蛋白质', value: user.daily_protein_g, unit: 'g', color: 'text-mint-600', bg: 'bg-mint-100 dark:bg-mint-900/20' },
            { label: '脂肪', value: user.daily_fat_g, unit: 'g', color: 'text-amber-500', bg: 'bg-amber-100 dark:bg-amber-900/20' },
            { label: '碳水', value: user.daily_carb_g, unit: 'g', color: 'text-indigo-500', bg: 'bg-indigo-100 dark:bg-indigo-900/20' },
          ].map((item) => (
            <div key={item.label} className={`card p-4 text-center ${item.bg}`}>
              <p className={`text-xl font-bold ${item.color}`}>
                {Number(item.value).toFixed(0)}
                <span className="text-xs ml-1">{item.unit}</span>
              </p>
              <p className="text-xs text-dark-500 dark:text-dark-400 mt-1">{item.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* 档案表单 */}
      <Card padding="lg">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 性别 */}
          <div>
            <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-2">
              性别
            </label>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(GENDER_LABELS).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setForm({ ...form, gender: value })}
                  className={clsx(
                    'py-3 rounded-xl text-sm font-medium transition-all',
                    form.gender === value
                      ? 'bg-mint-500 text-white'
                      : 'bg-dark-100 dark:bg-dark-800 text-dark-500 hover:bg-dark-200 dark:hover:bg-dark-700'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 年龄 + 身高 + 体重 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-2">
                <Calendar className="h-4 w-4 inline mr-1" />
                年龄
              </label>
              <input
                type="number"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                min={10}
                max={100}
                className="input-base"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-2">
                <Ruler className="h-4 w-4 inline mr-1" />
                身高 (cm)
              </label>
              <input
                type="number"
                value={form.height_cm}
                onChange={(e) => setForm({ ...form, height_cm: Number(e.target.value) })}
                min={100}
                max={250}
                className="input-base"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-2">
                <Weight className="h-4 w-4 inline mr-1" />
                体重 (kg)
              </label>
              <input
                type="number"
                value={form.weight_kg}
                onChange={(e) => setForm({ ...form, weight_kg: Number(e.target.value) })}
                min={30}
                max={300}
                className="input-base"
                required
              />
            </div>
          </div>

          {/* 活动量 */}
          <div>
            <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-2">
              <Activity className="h-4 w-4 inline mr-1" />
              日常活动量
            </label>
            <div className="space-y-2">
              {activityLevels.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setForm({ ...form, activity_level: value })}
                  className={clsx(
                    'w-full flex items-center justify-between p-3 rounded-xl text-sm transition-all',
                    form.activity_level === value
                      ? 'bg-mint-50 dark:bg-mint-900/20 border-2 border-mint-400 dark:border-mint-600'
                      : 'bg-dark-50 dark:bg-dark-850 border-2 border-transparent hover:border-dark-200 dark:hover:border-dark-700'
                  )}
                >
                  <div className="text-left">
                    <span className={clsx(
                      'font-medium',
                      form.activity_level === value ? 'text-mint-700 dark:text-mint-300' : 'text-dark-600 dark:text-dark-300'
                    )}>
                      {label}
                    </span>
                    <p className="text-xs text-dark-400 dark:text-dark-500 mt-0.5">
                      {ACTIVITY_LEVEL_DESCRIPTIONS[value]}
                    </p>
                  </div>
                  {form.activity_level === value && (
                    <div className="w-5 h-5 rounded-full bg-mint-500 flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-xs">✓</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* 健身目标 */}
          <div>
            <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-2">
              <Target className="h-4 w-4 inline mr-1" />
              健身目标
            </label>
            <div className="grid grid-cols-3 gap-2">
              {goals.map(([value, label]) => {
                const Icon = goalIcons[value] || Minus;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setForm({ ...form, goal: value })}
                    className={clsx(
                      'flex flex-col items-center gap-1.5 py-4 rounded-xl text-sm font-medium transition-all',
                      form.goal === value
                        ? 'bg-mint-500 text-white shadow-md shadow-mint-500/20'
                        : 'bg-dark-100 dark:bg-dark-800 text-dark-500 hover:bg-dark-200 dark:hover:bg-dark-700'
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 提交 */}
          <Button type="submit" loading={loading} size="lg" className="w-full">
            <Save className="h-5 w-5" />
            保存档案并计算配额
          </Button>
        </form>
      </Card>
    </div>
  );
}
