/**
 * 前端共享类型定义
 */

/** 营养数据 */
export interface NutritionData {
  calories: number;
  protein_g: number;
  fat_g: number;
  carb_g: number;
  fiber_g: number;
  sodium_mg: number;
  potassium_mg: number;
  calcium_mg: number;
  iron_mg: number;
  vitamin_a_ug: number;
  vitamin_c_mg: number;
  vitamin_d_ug: number;
  vitamin_e_mg: number;
  vitamin_b12_ug: number;
}

/** 食物项 */
export interface FoodItem extends NutritionData {
  food_name: string;
  estimated_weight_g: number;
}

/** 餐次类型 */
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/** AI 识别分析 */
export interface AIAnalysis {
  is_balanced: boolean;
  excess_nutrients: string[];
  lacking_nutrients: string[];
  suggestions: string;
  health_alerts?: { type: string; message: string; severity: 'info' | 'warning' | 'danger' }[];
}

/** 餐次记录 */
export interface Meal {
  id: number;
  user_id: number;
  meal_type: MealType;
  meal_date: string;
  total_calories: number;
  total_protein_g: number;
  total_fat_g: number;
  total_carb_g: number;
  total_fiber_g: number;
  total_sodium_mg: number;
  total_potassium_mg: number;
  total_calcium_mg: number;
  total_iron_mg: number;
  vitamin_a_ug: number;
  vitamin_c_mg: number;
  vitamin_d_ug: number;
  vitamin_e_mg: number;
  vitamin_b12_ug: number;
  image_url: string | null;
  ai_raw_response: string | null;
  analysis_summary: string | null;
  items: FoodItem[];
  created_at: string;
  updated_at: string;
}

/** 营养缺口分析 */
export interface NutritionGap {
  quota: DailyQuota;
  consumed: {
    calories: number;
    protein_g: number;
    fat_g: number;
    carb_g: number;
  };
  remaining: {
    calories: number;
    protein_g: number;
    fat_g: number;
    carb_g: number;
  };
  percentages: {
    calories: number;
    protein_g: number;
    fat_g: number;
    carb_g: number;
  };
  excess: string[];
  lacking: string[];
  next_meal_suggestion: string;
  recommended_foods: string[];
}

/** 每日营养配额 */
export interface DailyQuota {
  daily_calories: number;
  daily_protein_g: number;
  daily_fat_g: number;
  daily_carb_g: number;
}

/** 用户信息 */
export interface User {
  id: number;
  username: string;
  email: string | null;
  gender: 'male' | 'female' | null;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  activity_level: string;
  goal: string;
  daily_calories: number;
  daily_protein_g: number;
  daily_fat_g: number;
  daily_carb_g: number;
}

/** 当日完整数据 */
export interface DailyData {
  date: string;
  user_profile: {
    gender: string | null;
    age: number | null;
    height_cm: number;
    weight_kg: number;
    activity_level: string;
    goal: string;
  };
  quota: DailyQuota;
  daily_summary: Record<string, number>;
  gap_analysis: NutritionGap | null;
  meals: Meal[];
}

/** API 统一响应 */
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
  timestamp: string;
}

/** 分页响应 */
export interface PaginatedResponse<T> {
  list: T[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

/** AI 对话消息 */
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  created_at?: string;
}

/** 历史趋势数据 */
export interface TrendData {
  meal_date: string;
  total_calories: number;
  total_protein_g: number;
  total_fat_g: number;
  total_carb_g: number;
}

/** 饮食评分结果（A/B/C/D 等级 + 数值分数 + 亮点/扣分原因） */
export interface MealScore {
  grade: 'A' | 'B' | 'C' | 'D';
  score: number;
  reasons: string[];    // 扣分原因列表
  highlights: string[]; // 亮点列表
}

/** 智能饮食推荐（基于当日已摄入营养推荐下一餐） */
export interface SmartRecommendation {
  recommendation: string;   // 推荐文案
  targetNutrition: {        // 下一餐目标营养
    calories: number;
    protein_g: number;
    fat_g: number;
    carb_g: number;
  };
  foodTypes: string[];      // 推荐食材类型列表
}
