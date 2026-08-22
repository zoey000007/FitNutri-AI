/**
 * 营养计算服务 —— 根据用户健身档案计算每日营养配额
 *
 * 算法依据：
 *   1. BMR（基础代谢率）：Mifflin-St Jeor 公式（国际公认最准确公式之一）
 *      - 男性：BMR = 10 × 体重(kg) + 6.25 × 身高(cm) - 5 × 年龄 + 5
 *      - 女性：BMR = 10 × 体重(kg) + 6.25 × 身高(cm) - 5 × 年龄 - 161
 *
 *   2. TDEE（每日总能量消耗）= BMR × 活动系数
 *      - 久坐 1.2 / 轻度 1.375 / 中度 1.55 / 高度 1.725 / 极度 1.9
 *
 *   3. 目标调整：
 *      - 减脂：TDEE × 0.8（热量缺口 20%）
 *      - 增肌：TDEE × 1.1（热量盈余 10%）
 *      - 维持：TDEE
 *
 *   4. 宏量营养素分配：
 *      - 蛋白质：减脂 2.0g/kg、增肌 2.2g/kg、维持 1.5g/kg
 *      - 脂肪：占总热量 25%
 *      - 碳水：剩余热量
 */
import type { UserProfile, DailyQuota } from '../types';

// 活动系数映射表
const ACTIVITY_FACTORS: Record<string, number> = {
  sedentary: 1.2,    // 久坐不动（办公室工作，无运动）
  light: 1.375,      // 轻度活动（每周 1-3 次轻度运动）
  moderate: 1.55,    // 中度活动（每周 3-5 次中等强度运动）
  active: 1.725,     // 高度活动（每周 6-7 次高强度运动）
  very_active: 1.9,  // 极度活动（体力工作或每日两次训练）
};

// 蛋白质需求系数（g/kg 体重）
const PROTEIN_COEFFICIENTS: Record<string, number> = {
  lose_fat: 2.0,     // 减脂期高蛋白，保护肌肉不流失
  gain_muscle: 2.2,  // 增肌期充足蛋白，促进肌肉合成
  maintain: 1.5,    // 维持期适量蛋白
};

// 热量调整系数
const CALORIE_ADJUSTMENTS: Record<string, number> = {
  lose_fat: 0.8,     // 减脂：热量缺口 20%
  gain_muscle: 1.1,  // 增肌：热量盈余 10%
  maintain: 1.0,    // 维持：保持 TDEE
};

/**
 * 计算用户每日营养配额
 * @param profile 用户健身档案
 * @returns 每日热量、蛋白质、脂肪、碳水配额
 */
export function calculateDailyQuota(profile: UserProfile): DailyQuota {
  const { gender, age, height_cm, weight_kg, activity_level, goal } = profile;

  // 参数完整性校验
  if (!gender || !age || !height_cm || !weight_kg) {
    return {
      daily_calories: 0,
      daily_protein_g: 0,
      daily_fat_g: 0,
      daily_carb_g: 0,
    };
  }

  // 1. 计算 BMR（基础代谢率）—— Mifflin-St Jeor 公式
  let bmr: number;
  if (gender === 'male') {
    bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age + 5;
  } else {
    bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age - 161;
  }

  // 2. 计算 TDEE（每日总能量消耗）
  const activityFactor = ACTIVITY_FACTORS[activity_level] || 1.55;
  const tdee = bmr * activityFactor;

  // 3. 根据目标调整热量
  const calorieAdjustment = CALORIE_ADJUSTMENTS[goal] || 1.0;
  const dailyCalories = Math.round(tdee * calorieAdjustment);

  // 4. 计算宏量营养素配额
  // 蛋白质：基于体重和目标
  const proteinCoefficient = PROTEIN_COEFFICIENTS[goal] || 1.5;
  const dailyProteinG = Math.round(weight_kg * proteinCoefficient * 10) / 10;

  // 脂肪：占总热量的 25%（脂肪热量密度 9 kcal/g）
  const dailyFatG = Math.round((dailyCalories * 0.25) / 9 * 10) / 10;

  // 碳水：剩余热量（碳水热量密度 4 kcal/g）
  const proteinCalories = dailyProteinG * 4;
  const fatCalories = dailyFatG * 9;
  const remainingCalories = dailyCalories - proteinCalories - fatCalories;
  const dailyCarbG = Math.round(remainingCalories / 4 * 10) / 10;

  return {
    daily_calories: dailyCalories,
    daily_protein_g: dailyProteinG,
    daily_fat_g: dailyFatG,
    daily_carb_g: Math.max(0, dailyCarbG),
  };
}

/**
 * 营养素每日推荐摄入量参考值（基于中国居民膳食营养素参考摄入量）
 * 用于判断微量营养素是否达标/缺失/超标
 */
export const NUTRIENT_DRI: Record<string, { name: string; unit: string; daily_value: number; male?: number; female?: number }> = {
  fiber_g: { name: '膳食纤维', unit: 'g', daily_value: 25 },
  cholesterol_mg: { name: '胆固醇', unit: 'mg', daily_value: 300 }, // 上限
  sodium_mg: { name: '钠', unit: 'mg', daily_value: 2000 },
  potassium_mg: { name: '钾', unit: 'mg', daily_value: 2000 },
  calcium_mg: { name: '钙', unit: 'mg', daily_value: 800 },
  iron_mg: { name: '铁', unit: 'mg', daily_value: 15 },
  vitamin_a_ug: { name: '维生素A', unit: 'μg', daily_value: 800 },
  vitamin_c_mg: { name: '维生素C', unit: 'mg', daily_value: 100 },
  vitamin_d_ug: { name: '维生素D', unit: 'μg', daily_value: 10 },
  vitamin_e_mg: { name: '维生素E', unit: 'mg', daily_value: 14 },
  vitamin_b12_ug: { name: '维生素B12', unit: 'μg', daily_value: 2.4 },
};

export default { calculateDailyQuota, NUTRIENT_DRI };
