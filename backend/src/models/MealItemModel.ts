/**
 * 餐次食物明细模型 DAO 层
 * 存储 AI 识别出的每种食物的详细营养数据
 */
import { getDb } from '../config/database';
import type { FoodItem } from '../types';

const TABLE = 'meal_items';

export interface MealItemRow extends FoodItem {
  id: number;
  meal_id: number;
  created_at: string;
}

export const MealItemModel = {
  /**
   * 批量创建食物明细
   */
  async createBatch(mealId: number, items: FoodItem[]): Promise<MealItemRow[]> {
    if (items.length === 0) return [];

    const rows = items.map((item) => ({
      meal_id: mealId,
      food_name: item.food_name,
      estimated_weight_g: item.estimated_weight_g,
      calories: item.calories,
      protein_g: item.protein_g,
      fat_g: item.fat_g,
      carb_g: item.carb_g,
      fiber_g: item.fiber_g,
      cholesterol_mg: item.cholesterol_mg,
      sodium_mg: item.sodium_mg,
      potassium_mg: item.potassium_mg,
      calcium_mg: item.calcium_mg,
      iron_mg: item.iron_mg,
      vitamin_a_ug: item.vitamin_a_ug,
      vitamin_c_mg: item.vitamin_c_mg,
      vitamin_d_ug: item.vitamin_d_ug,
      vitamin_e_mg: item.vitamin_e_mg,
      vitamin_b12_ug: item.vitamin_b12_ug,
    }));

    const created = await getDb()(TABLE).insert(rows).returning('*');
    return created;
  },

  /**
   * 查询指定餐次的所有食物明细
   */
  async findByMealId(mealId: number): Promise<MealItemRow[]> {
    return getDb()(TABLE).where({ meal_id: mealId }).orderBy('id', 'asc');
  },

  /**
   * 删除指定餐次的所有食物明细（用于更新时先删后插）
   */
  async deleteByMealId(mealId: number): Promise<number> {
    return getDb()(TABLE).where({ meal_id: mealId }).del();
  },
};

export default MealItemModel;
