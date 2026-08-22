/**
 * API 服务层 —— Axios 实例配置 + 全部后端接口封装
 *
 * 功能：
 *   1. 请求拦截器：自动注入 JWT Token
 *   2. 响应拦截器：统一错误处理、Token 过期自动登出
 *   3. 全部接口按模块分类封装：auth / user / meal / ai
 */
import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL, STORAGE_KEYS } from '../utils/constants';
import type {
  ApiResponse,
  PaginatedResponse,
  DailyData,
  Meal,
  TrendData,
  ChatMessage,
  User,
  FoodItem,
  AIAnalysis,
  NutritionGap,
  MealScore,
  SmartRecommendation,
} from '../types';

// Axios 实例
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // 60 秒超时（AI 识别可能较慢）
  headers: {
    'Content-Type': 'application/json',
  },
});

// ========== 请求拦截器：自动注入 Token ==========
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ========== 响应拦截器：统一错误处理 ==========
api.interceptors.response.use(
  (response) => {
    // 提取统一响应格式中的 data
    const apiResponse = response.data as ApiResponse;
    if (apiResponse.code && apiResponse.code !== 200 && apiResponse.code !== 201) {
      toast.error(apiResponse.message || '请求失败');
      return Promise.reject(new Error(apiResponse.message));
    }
    return response.data;
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      const message = data?.message || '请求失败';

      // 401 未授权 —— Token 过期
      if (status === 401) {
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        // 跳转登录页（延迟跳转避免循环）
        if (window.location.pathname !== '/login') {
          toast.error('登录已过期，请重新登录');
          setTimeout(() => {
            window.location.href = '/login';
          }, 1000);
        }
      } else if (status === 429) {
        toast.error('请求过于频繁，请稍后再试');
      } else if (status === 503) {
        // 503 服务不可用 —— 显示后端具体提示（如 API Key 未配置）
        toast.error(message);
      } else if (status >= 500) {
        toast.error('服务器错误，请稍后重试');
      } else {
        toast.error(message);
      }
    } else if (error.code === 'ECONNABORTED') {
      toast.error('请求超时，请检查网络后重试');
    } else {
      toast.error('网络连接失败');
    }
    return Promise.reject(error);
  }
);

// ========== 认证接口 ==========
export const authApi = {
  login: async (username: string, password: string) => {
    const res = await api.post<ApiResponse<{ token: string; user: User }>>('/auth/login', {
      username,
      password,
    });
    return res.data;
  },

  register: async (username: string, password: string, email?: string) => {
    const res = await api.post<ApiResponse<{ token: string; user: User }>>('/auth/register', {
      username,
      password,
      email,
    });
    return res.data;
  },

  getMe: async () => {
    const res = await api.get<ApiResponse<User>>('/auth/me');
    return res.data;
  },
};

// ========== 用户档案接口 ==========
export const userApi = {
  getProfile: async () => {
    const res = await api.get<ApiResponse<User>>('/user/profile');
    return res.data;
  },

  updateProfile: async (data: {
    gender: string;
    age: number;
    height_cm: number;
    weight_kg: number;
    activity_level: string;
    goal: string;
  }) => {
    const res = await api.put<ApiResponse<User>>('/user/profile', data);
    return res.data;
  },
};

// ========== 餐次接口 ==========
export const mealApi = {
  /**
   * 拍照识餐 —— 上传图片 + 餐次类型
   * 后端执行完整工作流：识别→保存→统计→缺口分析
   */
  recognizeMeal: async (file: File, mealType: string) => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('meal_type', mealType);

    const res = await api.post<ApiResponse<{
      meal: Meal;
      foods: any[];
      items: any[];
      analysis: AIAnalysis;
      daily_gap: NutritionGap | null;
      meal_score?: MealScore;
      smart_recommendation?: SmartRecommendation;
    }>>('/meals/recognize', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000, // AI 识别可能需要更长时间
    });

    return res.data;
  },

  getDailyData: async (date?: string) => {
    const res = await api.get<ApiResponse<DailyData>>('/meals/today', {
      params: date ? { date } : {},
    });
    return res.data;
  },

  getHistory: async (page = 1, pageSize = 10, startDate?: string, endDate?: string) => {
    const res = await api.get<ApiResponse<PaginatedResponse<Meal>>>('/meals/history', {
      params: {
        page,
        page_size: pageSize,
        start_date: startDate,
        end_date: endDate,
      },
    });
    return res.data;
  },

  getMealDetail: async (id: number) => {
    const res = await api.get<ApiResponse<Meal>>(`/meals/${id}`);
    return res.data;
  },

  deleteMeal: async (id: number) => {
    const res = await api.delete<ApiResponse<null>>(`/meals/${id}`);
    return res.data;
  },

  getTrend: async (days = 7) => {
    const res = await api.get<ApiResponse<TrendData[]>>('/meals/trend', {
      params: { days },
    });
    return res.data;
  },

  /**
   * 校准餐次食物（人工修正识别结果）
   * 先删除原有食物，再保存新的食物列表，重新计算营养
   */
  calibrateMeal: async (mealId: number, foods: FoodItem[]) => {
    const res = await api.put<ApiResponse<{
      meal: Meal;
      foods: any[];
      daily_gap: any;
      meal_score?: MealScore;
      smart_recommendation?: SmartRecommendation;
    }>>(`/meals/${mealId}/calibrate`, { foods });
    return res.data;
  },
};

// ========== AI 对话接口 ==========
export const aiApi = {
  /**
   * AI 饮食问答
   * 注意：apiKey、apiUrl、modelName 来自前端 LocalStorage，通过 Body 传递给后端代理
   * 后端不存储这些值，请求完成后即释放
   */
  chat: async (message: string, apiKey: string, apiUrl: string, modelName: string) => {
    const res = await api.post<ApiResponse<ChatMessage>>('/ai/chat', {
      message,
      apiKey,
      apiUrl,
      modelName,
    });
    return res.data;
  },

  getHistory: async (limit = 20) => {
    const res = await api.get<ApiResponse<ChatMessage[]>>('/ai/history', {
      params: { limit },
    });
    return res.data;
  },

  clearHistory: async () => {
    const res = await api.delete<ApiResponse<null>>('/ai/history');
    return res.data;
  },

  // AI 查询食物营养数据（校准时手动添加任意食物）
  searchFood: async (foodName: string): Promise<any> => {
    const res = await api.post<ApiResponse<any>>('/ai/food-search', {
      food_name: foodName,
    });
    return res.data as any;
  },
};

export default api;
