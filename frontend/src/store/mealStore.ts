/**
 * 餐次数据状态管理 —— 当日数据、历史记录、趋势数据
 */
import { create } from 'zustand';
import { mealApi } from '../services/api';
import type { DailyData, Meal, TrendData, FoodItem, AIAnalysis, NutritionGap } from '../types';

interface MealState {
  // 当日完整数据
  dailyData: DailyData | null;
  dailyLoading: boolean;

  // 识餐结果
  recognizeLoading: boolean;
  recognizeResult: {
    meal: Meal;
    foods: FoodItem[];
    analysis: AIAnalysis;
    daily_gap: NutritionGap | null;
  } | null;

  // 历史记录
  history: Meal[];
  historyTotal: number;
  historyPage: number;
  historyPageSize: number;
  historyLoading: boolean;

  // 趋势数据
  trend: TrendData[];
  trendLoading: boolean;

  // 操作方法
  fetchDailyData: (date?: string) => Promise<void>;
  recognizeMeal: (file: File, mealType: string) => Promise<void>;
  fetchHistory: (page?: number, pageSize?: number, startDate?: string, endDate?: string) => Promise<void>;
  fetchTrend: (days?: number) => Promise<void>;
  deleteMeal: (id: number) => Promise<void>;
  calibrateMeal: (mealId: number, foods: FoodItem[]) => Promise<void>;
  clearRecognizeResult: () => void;
}

export const useMealStore = create<MealState>((set, get) => ({
  dailyData: null,
  dailyLoading: false,
  recognizeLoading: false,
  recognizeResult: null,
  history: [],
  historyTotal: 0,
  historyPage: 1,
  historyPageSize: 10,
  historyLoading: false,
  trend: [],
  trendLoading: false,

  fetchDailyData: async (date?: string) => {
    set({ dailyLoading: true });
    try {
      const data = await mealApi.getDailyData(date);
      set({ dailyData: data, dailyLoading: false });
    } catch (err) {
      set({ dailyLoading: false });
      throw err;
    }
  },

  recognizeMeal: async (file: File, mealType: string) => {
    set({ recognizeLoading: true });
    try {
      const result = await mealApi.recognizeMeal(file, mealType);
      set({ recognizeResult: result, recognizeLoading: false });
      // 刷新当日数据
      await get().fetchDailyData();
    } catch (err) {
      set({ recognizeLoading: false });
      throw err;
    }
  },

  fetchHistory: async (page = 1, pageSize = 10, startDate?: string, endDate?: string) => {
    set({ historyLoading: true });
    try {
      const data = await mealApi.getHistory(page, pageSize, startDate, endDate);
      set({
        history: data.list,
        historyTotal: data.pagination.total,
        historyPage: page,
        historyPageSize: pageSize,
        historyLoading: false,
      });
    } catch (err) {
      set({ historyLoading: false });
      throw err;
    }
  },

  fetchTrend: async (days = 7) => {
    set({ trendLoading: true });
    try {
      const data = await mealApi.getTrend(days);
      set({ trend: data, trendLoading: false });
    } catch (err) {
      set({ trendLoading: false });
      throw err;
    }
  },

  deleteMeal: async (id: number) => {
    await mealApi.deleteMeal(id);
    // 刷新当日和历史数据
    await Promise.all([
      get().fetchDailyData(),
      get().fetchHistory(get().historyPage, get().historyPageSize),
    ]);
  },

  calibrateMeal: async (mealId: number, foods: FoodItem[]) => {
    const result = await mealApi.calibrateMeal(mealId, foods);
    // 更新识餐结果
    if (get().recognizeResult && get().recognizeResult.meal.id === mealId) {
      set({
        recognizeResult: {
          meal: result.meal,
          foods: result.foods,
          analysis: {
            is_balanced: false,
            excess_nutrients: [],
            lacking_nutrients: [],
            suggestions: result.meal.analysis_summary || '',
          },
          daily_gap: result.daily_gap,
        },
      });
    }
    // 刷新当日数据
    await get().fetchDailyData();
  },

  clearRecognizeResult: () => set({ recognizeResult: null }),
}));
