/**
 * 营养分析服务 —— 营养缺口计算、超标检测、下一餐建议生成
 *
 * 核心业务逻辑：
 *   1. 对比当日累计摄入 vs 每日配额
 *   2. 计算剩余营养配额（缺口）
 *   3. 检测超标营养素（如钠）
 *   4. 检测缺乏营养素（如膳食纤维、维生素）
 *   5. 自动生成下一餐营养补充建议 + 推荐食材
 */
import type { DailyQuota } from '../types';
import { NUTRIENT_DRI } from './calculationService';
import type { AIRecognitionResult, FoodItem, NutritionData } from '../types';
import type { MealRow } from '../models/MealModel';

/** 当日营养统计（从数据库聚合查询） */
interface DailySummary {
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
export interface NutritionGapResult {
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
  excess: string[];     // 超标的营养素列表
  lacking: string[];    // 缺乏的营养素列表
  next_meal_suggestion: string;  // 下一餐建议
  recommended_foods: string[];   // 推荐食材
}

/** 食材推荐库 —— 按营养素分类 */
const FOOD_RECOMMENDATIONS: Record<string, string[]> = {
  protein: ['鸡胸肉', '瘦牛肉', '鸡蛋', '三文鱼', '虾仁', '豆腐', '希腊酸奶', '金枪鱼'],
  fat: ['牛油果', '坚果', '橄榄油', '深海鱼', '亚麻籽'],
  carb: ['糙米', '红薯', '燕麦', '全麦面包', '藜麦', '紫薯'],
  fiber: ['西兰花', '菠菜', '芹菜', '苹果', '梨', '燕麦', '豆类'],
  calcium: ['牛奶', '酸奶', '奶酪', '豆腐', '芝麻', '西兰花', '小鱼干'],
  iron: ['瘦红肉', '猪肝', '菠菜', '红枣', '黑木耳', '蛋黄'],
  vitamin_c: ['橙子', '猕猴桃', '草莓', '彩椒', '西红柿', '西兰花'],
  vitamin_a: ['胡萝卜', '南瓜', '红薯', '菠菜', '鸡蛋', '动物肝脏'],
  vitamin_d: ['三文鱼', '蛋黄', '牛奶', '蘑菇', '鱼肝油'],
  potassium: ['香蕉', '土豆', '菠菜', '牛油果', '椰子水'],
  low_sodium: ['新鲜蔬果', '糙米', '燕麦', '鸡胸肉', '蒸蛋'],
};

export const nutritionService = {
  /**
   * 分析营养缺口并生成下一餐建议
   *
   * @param dailySummary 当日累计营养摄入
   * @param quota 用户每日营养配额
   * @param meals 当日所有餐次记录
   * @returns 缺口分析 + 下一餐建议 + 推荐食材
   */
  analyzeNutritionGap(
    dailySummary: DailySummary,
    quota: DailyQuota,
    meals: MealRow[]
  ): NutritionGapResult {
    // 宏量营养素消耗与剩余
    const consumed = {
      calories: Number(dailySummary.total_calories) || 0,
      protein_g: Number(dailySummary.total_protein_g) || 0,
      fat_g: Number(dailySummary.total_fat_g) || 0,
      carb_g: Number(dailySummary.total_carb_g) || 0,
    };

    const remaining = {
      calories: Math.max(0, quota.daily_calories - consumed.calories),
      protein_g: Math.max(0, quota.daily_protein_g - consumed.protein_g),
      fat_g: Math.max(0, quota.daily_fat_g - consumed.fat_g),
      carb_g: Math.max(0, quota.daily_carb_g - consumed.carb_g),
    };

    // 完成百分比
    const safePercent = (consumed: number, quota: number) =>
      quota > 0 ? Math.round((consumed / quota) * 100) : 0;

    const percentages = {
      calories: safePercent(consumed.calories, quota.daily_calories),
      protein_g: safePercent(consumed.protein_g, quota.daily_protein_g),
      fat_g: safePercent(consumed.fat_g, quota.daily_fat_g),
      carb_g: safePercent(consumed.carb_g, quota.daily_carb_g),
    };

    // 检测超标营养素
    const excess: string[] = [];
    // 钠超标（日均上限 2000mg）
    if (Number(dailySummary.total_sodium_mg) > NUTRIENT_DRI.sodium_mg.daily_value) {
      excess.push(`钠(${Math.round(Number(dailySummary.total_sodium_mg))}mg)`);
    }
    // 热量超标
    if (consumed.calories > quota.daily_calories) {
      excess.push(`热量(${Math.round(consumed.calories)}kcal)`);
    }
    // 脂肪超标
    if (consumed.fat_g > quota.daily_fat_g) {
      excess.push(`脂肪(${consumed.fat_g.toFixed(1)}g)`);
    }

    // 检测缺乏营养素
    const lacking: string[] = [];
    if (Number(dailySummary.total_fiber_g) < NUTRIENT_DRI.fiber_g.daily_value * 0.7) {
      lacking.push(`膳食纤维(${Number(dailySummary.total_fiber_g).toFixed(1)}g)`);
    }
    if (Number(dailySummary.total_calcium_mg) < NUTRIENT_DRI.calcium_mg.daily_value * 0.7) {
      lacking.push(`钙(${Math.round(Number(dailySummary.total_calcium_mg))}mg)`);
    }
    if (Number(dailySummary.total_iron_mg) < NUTRIENT_DRI.iron_mg.daily_value * 0.7) {
      lacking.push(`铁(${Number(dailySummary.total_iron_mg).toFixed(1)}mg)`);
    }
    if (Number(dailySummary.vitamin_c_mg) < NUTRIENT_DRI.vitamin_c_mg.daily_value * 0.7) {
      lacking.push(`维生素C(${Math.round(Number(dailySummary.vitamin_c_mg))}mg)`);
    }
    if (Number(dailySummary.vitamin_a_ug) < NUTRIENT_DRI.vitamin_a_ug.daily_value * 0.7) {
      lacking.push(`维生素A(${Math.round(Number(dailySummary.vitamin_a_ug))}μg)`);
    }
    if (Number(dailySummary.vitamin_d_ug) < NUTRIENT_DRI.vitamin_d_ug.daily_value * 0.7) {
      lacking.push(`维生素D(${Number(dailySummary.vitamin_d_ug).toFixed(1)}μg)`);
    }
    // 蛋白质不足
    if (consumed.protein_g < quota.daily_protein_g * 0.7) {
      lacking.push(`蛋白质(${consumed.protein_g.toFixed(1)}g)`);
    }

    // 生成下一餐建议
    const recommendations: string[] = [];
    if (remaining.protein_g > 20) {
      recommendations.push(...FOOD_RECOMMENDATIONS.protein.slice(0, 3));
    }
    if (remaining.carb_g > 30) {
      recommendations.push(...FOOD_RECOMMENDATIONS.carb.slice(0, 2));
    }
    if (lacking.some((l) => l.includes('膳食纤维'))) {
      recommendations.push(...FOOD_RECOMMENDATIONS.fiber.slice(0, 2));
    }
    if (lacking.some((l) => l.includes('钙'))) {
      recommendations.push(...FOOD_RECOMMENDATIONS.calcium.slice(0, 2));
    }
    if (lacking.some((l) => l.includes('铁'))) {
      recommendations.push(...FOOD_RECOMMENDATIONS.iron.slice(0, 2));
    }
    if (lacking.some((l) => l.includes('维生素C'))) {
      recommendations.push(...FOOD_RECOMMENDATIONS.vitamin_c.slice(0, 2));
    }
    if (lacking.some((l) => l.includes('维生素A'))) {
      recommendations.push(...FOOD_RECOMMENDATIONS.vitamin_a.slice(0, 2));
    }
    if (lacking.some((l) => l.includes('维生素D'))) {
      recommendations.push(...FOOD_RECOMMENDATIONS.vitamin_d.slice(0, 2));
    }

    // 去重推荐食材
    const recommendedFoods = [...new Set(recommendations)];

    // 生成建议文案
    let suggestion = '';
    if (excess.length > 0) {
      suggestion += `今日${excess.join('、')}已超标，下一餐请优先选择低钠、低脂食物，如${FOOD_RECOMMENDATIONS.low_sodium.slice(0, 3).join('、')}。`;
    }
    if (lacking.length > 0) {
      suggestion += `今日${lacking.join('、')}摄入不足，建议下一餐补充：${recommendedFoods.slice(0, 5).join('、')}。`;
    }
    if (remaining.calories > 0 && remaining.protein_g > 0) {
      suggestion += `还可摄入约 ${Math.round(remaining.calories)}kcal，其中蛋白质还需 ${remaining.protein_g.toFixed(1)}g。`;
    }
    if (!suggestion) {
      suggestion = '今日营养摄入均衡，继续保持！';
    }

    return {
      quota,
      consumed,
      remaining,
      percentages,
      excess,
      lacking,
      next_meal_suggestion: suggestion,
      recommended_foods: recommendedFoods.slice(0, 8),
    };
  },

  /**
   * 合并 AI 识别结果中各食物的营养数据为餐次汇总
   */
  sumNutritionFromAI(result: AIRecognitionResult) {
    const total = result.total_nutrition;
    return {
      calories: Number(total.calories) || 0,
      protein_g: Number(total.protein_g) || 0,
      fat_g: Number(total.fat_g) || 0,
      carb_g: Number(total.carb_g) || 0,
      fiber_g: Number(total.fiber_g) || 0,
      sodium_mg: Number(total.sodium_mg) || 0,
      potassium_mg: Number(total.potassium_mg) || 0,
      calcium_mg: Number(total.calcium_mg) || 0,
      iron_mg: Number(total.iron_mg) || 0,
      vitamin_a_ug: Number(total.vitamin_a_ug) || 0,
      vitamin_c_mg: Number(total.vitamin_c_mg) || 0,
      vitamin_d_ug: Number(total.vitamin_d_ug) || 0,
      vitamin_e_mg: Number(total.vitamin_e_mg) || 0,
      vitamin_b12_ug: Number(total.vitamin_b12_ug) || 0,
    };
  },

  /**
   * 从食物列表汇总营养数据（用于校准后重新计算）
   */
  sumNutritionFromFoods(foods: FoodItem[]): NutritionData {
    const sum: NutritionData = {
      calories: 0,
      protein_g: 0,
      fat_g: 0,
      carb_g: 0,
      fiber_g: 0,
      sodium_mg: 0,
      potassium_mg: 0,
      calcium_mg: 0,
      iron_mg: 0,
      vitamin_a_ug: 0,
      vitamin_c_mg: 0,
      vitamin_d_ug: 0,
      vitamin_e_mg: 0,
      vitamin_b12_ug: 0,
    };

    for (const food of foods) {
      sum.calories += Number(food.calories) || 0;
      sum.protein_g += Number(food.protein_g) || 0;
      sum.fat_g += Number(food.fat_g) || 0;
      sum.carb_g += Number(food.carb_g) || 0;
      sum.fiber_g += Number(food.fiber_g) || 0;
      sum.sodium_mg += Number(food.sodium_mg) || 0;
      sum.potassium_mg += Number(food.potassium_mg) || 0;
      sum.calcium_mg += Number(food.calcium_mg) || 0;
      sum.iron_mg += Number(food.iron_mg) || 0;
      sum.vitamin_a_ug += Number(food.vitamin_a_ug) || 0;
      sum.vitamin_c_mg += Number(food.vitamin_c_mg) || 0;
      sum.vitamin_d_ug += Number(food.vitamin_d_ug) || 0;
      sum.vitamin_e_mg += Number(food.vitamin_e_mg) || 0;
      sum.vitamin_b12_ug += Number(food.vitamin_b12_ug) || 0;
    }

    return sum;
  },

  /**
   * 饮食评分系统 —— 对单餐营养质量打分 A/B/C/D
   *
   * 评分维度：
   *   1. 蛋白质充足度（20-40g为优秀，<10g扣分）
   *   2. 脂肪合理度（10-30g为合理，>40g扣分）
   *   3. 碳水平衡度（30-80g为合理，>100g扣分）
   *   4. 纤维含量（>5g为优秀，0g扣分）
   *   5. 钠控制（<800mg为优秀，>1500mg扣分）
   *   6. 蔬菜多样性（3种以上为优秀）
   *   7. 热量合理度（300-800kcal为合理单餐，>1000kcal扣分）
   */
  calculateMealScore(foods: FoodItem[], nutrition: NutritionData): {
    grade: 'A' | 'B' | 'C' | 'D';
    score: number;
    reasons: string[];
    highlights: string[];
  } {
    let score = 100;
    const reasons: string[] = [];
    const highlights: string[] = [];

    const calories = Number(nutrition.calories) || 0;
    const protein = Number(nutrition.protein_g) || 0;
    const fat = Number(nutrition.fat_g) || 0;
    const carb = Number(nutrition.carb_g) || 0;
    const fiber = Number(nutrition.fiber_g) || 0;
    const sodium = Number(nutrition.sodium_mg) || 0;

    // 1. 蛋白质评分
    if (protein >= 20 && protein <= 40) {
      highlights.push('蛋白质含量充足');
      score += 0;
    } else if (protein >= 15) {
      score -= 5;
      reasons.push('蛋白质略低');
    } else if (protein < 10) {
      score -= 15;
      reasons.push('蛋白质不足，建议增加肉类/蛋类');
    } else if (protein > 50) {
      score -= 5;
      reasons.push('蛋白质偏高');
    }

    // 2. 脂肪评分
    if (fat > 40) {
      score -= 15;
      reasons.push('脂肪含量过高');
    } else if (fat > 30) {
      score -= 8;
      reasons.push('脂肪略高');
    } else if (fat >= 5 && fat <= 25) {
      highlights.push('脂肪控制合理');
    }

    // 3. 碳水评分
    if (carb > 100) {
      score -= 12;
      reasons.push('碳水过高');
    } else if (carb > 80) {
      score -= 6;
      reasons.push('碳水略高');
    }

    // 4. 纤维评分
    if (fiber >= 5) {
      highlights.push('膳食纤维丰富');
    } else if (fiber < 1) {
      score -= 10;
      reasons.push('缺乏膳食纤维');
    }

    // 5. 钠评分
    if (sodium > 1500) {
      score -= 15;
      reasons.push('钠含量过高');
    } else if (sodium > 800) {
      score -= 8;
      reasons.push('钠含量偏高');
    } else if (sodium <= 500 && sodium > 0) {
      highlights.push('钠控制良好');
    }

    // 6. 蔬菜多样性
    const vegetableKeywords = ['菜', '蔬', '西兰花', '菠菜', '生菜', '白菜', '番茄', '胡萝卜', '彩椒', '黄瓜', '茄子', '豆角', '蘑菇', '木耳', '芦笋', '秋葵', '芹菜'];
    const vegetableCount = foods.filter(f => vegetableKeywords.some(kw => f.food_name.includes(kw))).length;
    if (vegetableCount >= 3) {
      highlights.push('蔬菜种类丰富');
    } else if (vegetableCount === 0 && foods.length > 0) {
      score -= 10;
      reasons.push('缺少蔬菜');
    }

    // 7. 热量合理度
    if (calories > 1000) {
      score -= 12;
      reasons.push('单餐热量过高');
    } else if (calories < 100 && foods.length > 0) {
      score -= 5;
      reasons.push('热量偏低');
    }

    // 确定等级
    let grade: 'A' | 'B' | 'C' | 'D';
    if (score >= 85) grade = 'A';
    else if (score >= 70) grade = 'B';
    else if (score >= 55) grade = 'C';
    else grade = 'D';

    score = Math.max(0, Math.min(100, score));

    return { grade, score, reasons, highlights };
  },

  /**
   * 智能饮食推荐 —— 基于当日已摄入营养推荐下一餐
   *
   * 算法逻辑：
   *   1. 计算剩余营养配额
   *   2. 根据缺口推荐具体菜品类型
   *   3. 生成推荐文案
   */
  generateSmartRecommendation(
    consumed: { calories: number; protein_g: number; fat_g: number; carb_g: number },
    quota: { daily_calories: number; daily_protein_g: number; daily_fat_g: number; daily_carb_g: number },
    mealCount: number
  ): {
    recommendation: string;
    targetNutrition: { calories: number; protein_g: number; fat_g: number; carb_g: number };
    foodTypes: string[];
  } {
    const remainingCalories = Math.max(0, quota.daily_calories - consumed.calories);
    const remainingProtein = Math.max(0, quota.daily_protein_g - consumed.protein_g);
    const remainingFat = Math.max(0, quota.daily_fat_g - consumed.fat_g);
    const remainingCarb = Math.max(0, quota.daily_carb_g - consumed.carb_g);

    // 估算剩余餐次数（假设一天4餐）
    const remainingMeals = Math.max(1, 4 - mealCount);
    const targetCalories = Math.round(remainingCalories / remainingMeals);
    const targetProtein = Math.round(remainingProtein / remainingMeals * 10) / 10;
    const targetFat = Math.round(remainingFat / remainingMeals * 10) / 10;
    const targetCarb = Math.round(remainingCarb / remainingMeals * 10) / 10;

    const foodTypes: string[] = [];
    let recommendation = '';

    if (remainingProtein > 20) {
      foodTypes.push('鸡胸肉', '瘦牛肉', '鸡蛋', '三文鱼', '虾仁', '豆腐');
      recommendation += '蛋白质还需补充，推荐富含优质蛋白的食物。';
    }
    if (remainingFat > 15) {
      foodTypes.push('牛油果', '坚果', '三文鱼');
      recommendation += '可适当摄入健康脂肪。';
    }
    if (remainingCarb > 40) {
      foodTypes.push('糙米饭', '红薯', '全麦面包', '燕麦');
      recommendation += '碳水配额充足，可选择优质碳水。';
    }
    if (remainingFat < 5 && remainingCarb < 20 && remainingProtein < 10) {
      foodTypes.push('蔬菜沙拉', '清汤', '蒸蛋');
      recommendation = '今日营养配额已基本达标，建议下一餐以清淡蔬菜为主，控制总热量。';
    } else if (remainingCalories < 200) {
      foodTypes.push('蔬菜', '黄瓜', '番茄');
      recommendation = '今日热量配额所剩不多，建议下一餐以低热量蔬菜为主。';
    }
    if (!recommendation) {
      recommendation = `下一餐建议摄入约${targetCalories}kcal，蛋白质${targetProtein}g，脂肪${targetFat}g，碳水${targetCarb}g。`;
    }

    // 去重
    const uniqueFoodTypes = [...new Set(foodTypes)];

    return {
      recommendation,
      targetNutrition: {
        calories: targetCalories,
        protein_g: targetProtein,
        fat_g: targetFat,
        carb_g: targetCarb,
      },
      foodTypes: uniqueFoodTypes.slice(0, 6),
    };
  },

  /**
   * 根据食物列表生成分析摘要文案
   */
  generateAnalysisSummary(foods: FoodItem[], nutrition: NutritionData): string {
    if (foods.length === 0) {
      return '未识别到食物';
    }

    const highSodium = nutrition.sodium_mg > 600;
    const highProtein = nutrition.protein_g > 20;
    const highFiber = nutrition.fiber_g > 5;
    const lowCalorie = nutrition.calories < 300;

    const foodNames = foods.map((f) => f.food_name).join('、');
    let summary = `本餐包含${foods.length}种食物：${foodNames}。`;

    if (highProtein && highFiber) {
      summary += '蛋白质和膳食纤维含量丰富，营养较为均衡。';
    } else if (highProtein) {
      summary += '蛋白质含量较高，适合增肌人群。';
    } else if (highFiber) {
      summary += '膳食纤维充足，有助于肠道健康。';
    }

    if (highSodium) {
      summary += '注意：钠含量偏高，高血压人群需控制摄入量。';
    }
    if (lowCalorie) {
      summary += '热量较低，适合作为减脂期餐食。';
    }

    return summary;
  },
};

export default nutritionService;
