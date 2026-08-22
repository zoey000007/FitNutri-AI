/**
 * 餐次模型 DAO 层 —— 负责餐次记录表的所有数据库操作
 * 包含：创建餐次、查询当日统计、查询历史记录、删除餐次
 */
import { getDb } from '../config/database';
import type { MealType, NutritionData } from '../types';

const TABLE = 'meals';

export interface MealRow {
  id: number;
  user_id: number;
  meal_type: MealType;
  meal_date: string;
  total_calories: number;
  total_protein_g: number;
  total_fat_g: number;
  total_carb_g: number;
  total_fiber_g: number;
  total_cholesterol_mg: number;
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
  created_at: string;
  updated_at: string;
}

export interface CreateMealData {
  user_id: number;
  meal_type: MealType;
  meal_date: string;
  nutrition: NutritionData;
  image_url?: string;
  ai_raw_response?: string;
  analysis_summary?: string;
}

export const MealModel = {
  /**
   * 创建餐次记录
   */
  async create(data: CreateMealData): Promise<MealRow> {
    const [meal] = await getDb()(TABLE)
      .insert({
        user_id: data.user_id,
        meal_type: data.meal_type,
        meal_date: data.meal_date,
        total_calories: data.nutrition.calories,
        total_protein_g: data.nutrition.protein_g,
        total_fat_g: data.nutrition.fat_g,
        total_carb_g: data.nutrition.carb_g,
        total_fiber_g: data.nutrition.fiber_g,
        total_cholesterol_mg: data.nutrition.cholesterol_mg,
        total_sodium_mg: data.nutrition.sodium_mg,
        total_potassium_mg: data.nutrition.potassium_mg,
        total_calcium_mg: data.nutrition.calcium_mg,
        total_iron_mg: data.nutrition.iron_mg,
        vitamin_a_ug: data.nutrition.vitamin_a_ug,
        vitamin_c_mg: data.nutrition.vitamin_c_mg,
        vitamin_d_ug: data.nutrition.vitamin_d_ug,
        vitamin_e_mg: data.nutrition.vitamin_e_mg,
        vitamin_b12_ug: data.nutrition.vitamin_b12_ug,
        image_url: data.image_url || null,
        ai_raw_response: data.ai_raw_response || null,
        analysis_summary: data.analysis_summary || null,
      })
      .returning('*');
    return meal;
  },

  /**
   * 查询指定用户指定日期的所有餐次
   */
  async findByUserAndDate(userId: number, mealDate: string): Promise<MealRow[]> {
    return getDb()(TABLE)
      .where({ user_id: userId, meal_date: mealDate })
      .orderBy('created_at', 'asc');
  },

  /**
   * 查询指定餐次详情
   */
  async findById(id: number): Promise<MealRow | null> {
    const meal = await getDb()(TABLE).where({ id }).first();
    return meal || null;
  },

  /**
   * 查询用户历史餐次记录（分页）
   */
  async findByUserIdPaginated(
    userId: number,
    page: number,
    pageSize: number,
    startDate?: string,
    endDate?: string
  ): Promise<{ rows: MealRow[]; total: number }> {
    const query = getDb()(TABLE).where({ user_id: userId });

    if (startDate) {
      query.andWhere('meal_date', '>=', startDate);
    }
    if (endDate) {
      query.andWhere('meal_date', '<=', endDate);
    }

    const total = await query.clone().count('* as count').first();

    const rows = await query
      .clone()
      .orderBy('meal_date', 'desc')
      .orderBy('created_at', 'desc')
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    return {
      rows,
      total: (total as any)?.count || 0,
    };
  },

  /**
   * 统计用户指定日期的累计营养摄入
   * 核心方法：用于计算当日营养缺口与超标项
   */
  async getDailyNutritionSummary(userId: number, mealDate: string) {
    const result = await getDb()(TABLE)
      .where({ user_id: userId, meal_date: mealDate })
      .select(
        getDb().raw('COALESCE(SUM(total_calories), 0) as total_calories'),
        getDb().raw('COALESCE(SUM(total_protein_g), 0) as total_protein_g'),
        getDb().raw('COALESCE(SUM(total_fat_g), 0) as total_fat_g'),
        getDb().raw('COALESCE(SUM(total_carb_g), 0) as total_carb_g'),
        getDb().raw('COALESCE(SUM(total_fiber_g), 0) as total_fiber_g'),
        getDb().raw('COALESCE(SUM(total_cholesterol_mg), 0) as total_cholesterol_mg'),
        getDb().raw('COALESCE(SUM(total_sodium_mg), 0) as total_sodium_mg'),
        getDb().raw('COALESCE(SUM(total_potassium_mg), 0) as total_potassium_mg'),
        getDb().raw('COALESCE(SUM(total_calcium_mg), 0) as total_calcium_mg'),
        getDb().raw('COALESCE(SUM(total_iron_mg), 0) as total_iron_mg'),
        getDb().raw('COALESCE(SUM(vitamin_a_ug), 0) as vitamin_a_ug'),
        getDb().raw('COALESCE(SUM(vitamin_c_mg), 0) as vitamin_c_mg'),
        getDb().raw('COALESCE(SUM(vitamin_d_ug), 0) as vitamin_d_ug'),
        getDb().raw('COALESCE(SUM(vitamin_e_mg), 0) as vitamin_e_mg'),
        getDb().raw('COALESCE(SUM(vitamin_b12_ug), 0) as vitamin_b12_ug')
      )
      .first();

    return result;
  },

  /**
   * 获取用户连续 N 天的营养统计（用于历史趋势图）
   */
  async getDailyTrend(userId: number, days: number): Promise<any[]> {
    const result = await getDb()(TABLE)
      .where('user_id', userId)
      .where('meal_date', '>=', getDb().raw('DATE(\'now\', \'-' + days + ' days\')'))
      .groupBy('meal_date')
      .select(
        'meal_date',
        getDb().raw('SUM(total_calories) as total_calories'),
        getDb().raw('SUM(total_protein_g) as total_protein_g'),
        getDb().raw('SUM(total_fat_g) as total_fat_g'),
        getDb().raw('SUM(total_carb_g) as total_carb_g')
      )
      .orderBy('meal_date', 'asc');

    return result;
  },

  /**
   * 删除餐次记录（同时级联删除食物明细）
   */
  async delete(id: number, userId: number): Promise<number> {
    return getDb()(TABLE).where({ id, user_id: userId }).del();
  },

  /**
   * 更新餐次营养数据（校准食物后重新计算汇总）
   */
  async updateNutrition(id: number, userId: number, nutrition: NutritionData, analysisSummary?: string): Promise<number> {
    return getDb()(TABLE)
      .where({ id, user_id: userId })
      .update({
        total_calories: nutrition.calories,
        total_protein_g: nutrition.protein_g,
        total_fat_g: nutrition.fat_g,
        total_carb_g: nutrition.carb_g,
        total_fiber_g: nutrition.fiber_g,
        total_cholesterol_mg: nutrition.cholesterol_mg,
        total_sodium_mg: nutrition.sodium_mg,
        total_potassium_mg: nutrition.potassium_mg,
        total_calcium_mg: nutrition.calcium_mg,
        total_iron_mg: nutrition.iron_mg,
        vitamin_a_ug: nutrition.vitamin_a_ug,
        vitamin_c_mg: nutrition.vitamin_c_mg,
        vitamin_d_ug: nutrition.vitamin_d_ug,
        vitamin_e_mg: nutrition.vitamin_e_mg,
        vitamin_b12_ug: nutrition.vitamin_b12_ug,
        analysis_summary: analysisSummary || null,
        updated_at: getDb().raw('CURRENT_TIMESTAMP'),
      });
  },
};

export default MealModel;
