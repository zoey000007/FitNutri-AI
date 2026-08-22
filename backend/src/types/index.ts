/**
 * 后端共享类型定义
 */

/** 营养数据结构 —— 每种食物和每餐的营养汇总 */
export interface NutritionData {
  calories: number;        // 热量 kcal
  protein_g: number;       // 蛋白质 g
  fat_g: number;          // 脂肪 g
  carb_g: number;          // 碳水 g
  fiber_g: number;         // 膳食纤维 g
  sodium_mg: number;       // 钠 mg
  potassium_mg: number;    // 钾 mg
  calcium_mg: number;      // 钙 mg
  iron_mg: number;         // 铁 mg
  vitamin_a_ug: number;    // 维生素A μg
  vitamin_c_mg: number;    // 维生素C mg
  vitamin_d_ug: number;     // 维生素D μg
  vitamin_e_mg: number;    // 维生素E mg
  vitamin_b12_ug: number;  // 维生素B12 μg
}

/** 单个食物识别结果 */
export interface FoodItem extends NutritionData {
  food_name: string;
  estimated_weight_g: number;
}

/** AI 食物识别结构化响应 */
export interface AIRecognitionResult {
  foods: FoodItem[];
  total_nutrition: NutritionData;
  analysis: {
    is_balanced: boolean;
    excess_nutrients: string[];
    lacking_nutrients: string[];
    suggestions: string;
    health_alerts?: { type: string; message: string; severity: 'info' | 'warning' | 'danger' }[];
  };
}

/** 餐次类型 */
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/** 用户健身档案 */
export interface UserProfile {
  gender: 'male' | 'female' | null;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  goal: 'lose_fat' | 'gain_muscle' | 'maintain';
}

/** 每日营养配额 */
export interface DailyQuota {
  daily_calories: number;
  daily_protein_g: number;
  daily_fat_g: number;
  daily_carb_g: number;
}

/** 当日营养统计 */
export interface DailyNutritionSummary {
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
}

/** 营养缺口分析结果 */
export interface NutritionGapAnalysis {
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
  excess: string[];
  lacking: string[];
  next_meal_suggestion: string;
  recommended_foods: string[];
}

/** 统一 API 响应格式 */
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T | null;
  timestamp: string;
}

/** AI 对话请求（用户自带 APIKey，仅在后端代理使用） */
export interface AIChatRequest {
  message: string;
  context: {
    dailySummary: DailyNutritionSummary | null;
    quota: DailyQuota | null;
    goal: string | null;
    recentMeals: unknown[];
  };
  apiKey: string;
  apiUrl: string;
  modelName: string;
}
