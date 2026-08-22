/**
 * 餐次业务服务层 —— 编排完整的饮食工作流
 *
 * 工作流：
 *   1. 上传餐图 → 服务端 sharp 压缩
 *   2. 调用 AI VLM 识别食物 + 营养数据
 *   3. 保存餐次记录 + 食物明细到数据库
 *   4. 查询当日累计营养
 *   5. 对比配额计算缺口
 *   6. 返回完整分析结果（含下一餐建议）
 */
import sharp from 'sharp';
import { MealModel, type MealRow } from '../models/MealModel';
import { MealItemModel, type MealItemRow } from '../models/MealItemModel';
import { UserModel } from '../models/UserModel';
import { aiService } from './aiService';
import { nutritionService } from './nutritionService';
import { calculateDailyQuota } from './calculationService';
import logger from '../utils/logger';
import { AppError } from '../utils/AppError';
import type { MealType, AIRecognitionResult, NutritionData, FoodItem } from '../types';

/** 获取今日日期字符串（YYYY-MM-DD，本地时区） */
function getTodayStr(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** 服务端图片压缩处理 */
async function processImage(buffer: Buffer): Promise<Buffer> {
  try {
    return await sharp(buffer)
      .resize(1920, 1920, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch (err: any) {
    logger.warn(`[MealService] 图片处理失败，使用原图: ${err.message}`);
    return buffer;
  }
}

export const mealService = {
  /**
   * 完整识餐工作流
   *
   * @param userId 用户 ID
   * @param mealType 餐次类型
   * @param imageBuffer 原始图片 Buffer
   * @returns 餐次记录 + 食物明细 + 当日缺口分析
   */
  async recognizeAndSaveMeal(
    userId: number,
    mealType: MealType,
    imageBuffer: Buffer
  ): Promise<{
    meal: MealRow;
    foods: AIRecognitionResult['foods'];
    analysis: AIRecognitionResult['analysis'];
    daily_gap: any;
    meal_score: { grade: string; score: number; reasons: string[]; highlights: string[] };
    smart_recommendation: { recommendation: string; targetNutrition: any; foodTypes: string[] };
  }> {
    logger.info(`[MealService] 用户 ${userId} 开始识餐 type=${mealType}`);

    // 1. 服务端图片压缩
    const processedImage = await processImage(imageBuffer);

    // 2. 调用 AI VLM 识别
    const aiResult = await aiService.recognizeFood(processedImage);

    // 如果未识别到食物，仍保存记录但标记无营养数据
    if (!aiResult.foods || aiResult.foods.length === 0) {
      logger.warn(`[MealService] 用户 ${userId} 未识别到食物`);
    }

    // 3. 汇总营养数据
    const nutrition = nutritionService.sumNutritionFromAI(aiResult);

    // 4. 保存餐次记录
    const meal = await MealModel.create({
      user_id: userId,
      meal_type: mealType,
      meal_date: getTodayStr(),
      nutrition: nutrition as NutritionData,
      ai_raw_response: JSON.stringify(aiResult),
      analysis_summary: aiResult.analysis.suggestions,
    });

    // 5. 保存食物明细
    if (aiResult.foods.length > 0) {
      await MealItemModel.createBatch(meal.id, aiResult.foods);
    }

    // 6. 查询当日累计营养
    const dailySummary = await MealModel.getDailyNutritionSummary(userId, getTodayStr());

    // 7. 获取用户配额
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }

    // 如果配额为 0（新用户未配置档案），不计算缺口
    let dailyGap = null;
    if (user.daily_calories > 0) {
      const todayMeals = await MealModel.findByUserAndDate(userId, getTodayStr());
      dailyGap = nutritionService.analyzeNutritionGap(
        dailySummary as any,
        {
          daily_calories: Number(user.daily_calories),
          daily_protein_g: Number(user.daily_protein_g),
          daily_fat_g: Number(user.daily_fat_g),
          daily_carb_g: Number(user.daily_carb_g),
        },
        todayMeals
      );
    }

    logger.info(`[MealService] 用户 ${userId} 识餐完成 meal_id=${meal.id} foods=${aiResult.foods.length}`);

    // 8. 计算饮食评分
    const mealScore = nutritionService.calculateMealScore(aiResult.foods, nutrition);

    // 9. 生成智能饮食推荐
    const todayMealsForRec = await MealModel.findByUserAndDate(userId, getTodayStr());
    const smartRec = nutritionService.generateSmartRecommendation(
      {
        calories: Number(dailySummary.total_calories) || 0,
        protein_g: Number(dailySummary.total_protein_g) || 0,
        fat_g: Number(dailySummary.total_fat_g) || 0,
        carb_g: Number(dailySummary.total_carb_g) || 0,
      },
      {
        daily_calories: Number(user.daily_calories),
        daily_protein_g: Number(user.daily_protein_g),
        daily_fat_g: Number(user.daily_fat_g),
        daily_carb_g: Number(user.daily_carb_g),
      },
      todayMealsForRec.length
    );

    return {
      meal,
      foods: aiResult.foods,
      analysis: aiResult.analysis,
      daily_gap: dailyGap,
      meal_score: mealScore,
      smart_recommendation: smartRec,
    };
  },

  /**
   * 获取当日完整数据（用于仪表盘）
   */
  async getDailyData(userId: number, date?: string) {
    const mealDate = date || getTodayStr();

    // 查询用户
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }

    // 查询当日所有餐次
    const meals = await MealModel.findByUserAndDate(userId, mealDate);

    // 查询当日营养统计
    const dailySummary = await MealModel.getDailyNutritionSummary(userId, mealDate);

    // 计算缺口分析
    let gapAnalysis = null;
    if (user.daily_calories > 0) {
      gapAnalysis = nutritionService.analyzeNutritionGap(
        dailySummary as any,
        {
          daily_calories: Number(user.daily_calories),
          daily_protein_g: Number(user.daily_protein_g),
          daily_fat_g: Number(user.daily_fat_g),
          daily_carb_g: Number(user.daily_carb_g),
        },
        meals
      );
    }

    // 获取每种食物明细
    const mealsWithItems = await Promise.all(
      meals.map(async (meal) => {
        const items = await MealItemModel.findByMealId(meal.id);
        return { ...meal, items };
      })
    );

    return {
      date: mealDate,
      user_profile: {
        gender: user.gender,
        age: user.age,
        height_cm: Number(user.height_cm),
        weight_kg: Number(user.weight_kg),
        activity_level: user.activity_level,
        goal: user.goal,
      },
      quota: {
        daily_calories: Number(user.daily_calories),
        daily_protein_g: Number(user.daily_protein_g),
        daily_fat_g: Number(user.daily_fat_g),
        daily_carb_g: Number(user.daily_carb_g),
      },
      daily_summary: dailySummary,
      gap_analysis: gapAnalysis,
      meals: mealsWithItems,
    };
  },

  /**
   * 获取历史趋势数据（用于仪表盘图表）
   */
  async getHistoryTrend(userId: number, days: number = 7) {
    const trend = await MealModel.getDailyTrend(userId, days);
    return trend;
  },

  /**
   * 删除餐次记录
   */
  async deleteMeal(userId: number, mealId: number): Promise<void> {
    const deleted = await MealModel.delete(mealId, userId);
    if (deleted === 0) {
      throw new AppError('餐次记录不存在或无权删除', 404);
    }
    logger.info(`[MealService] 用户 ${userId} 删除餐次 meal_id=${mealId}`);
  },

  /**
   * 校准餐次食物（人工修正识别结果）
   * 先删除原有食物明细，再插入新的食物列表，最后重新汇总营养
   * 校准后重新计算饮食评分和智能推荐
   *
   * @param userId 用户 ID
   * @param mealId 餐次 ID
   * @param foods 新的食物列表
   * @returns 更新后的餐次信息 + 当日缺口 + 饮食评分 + 智能推荐
   */
  async calibrateMeal(
    userId: number,
    mealId: number,
    foods: FoodItem[]
  ): Promise<{
    meal: MealRow;
    foods: MealItemRow[];
    daily_gap: any;
    meal_score: { grade: string; score: number; reasons: string[]; highlights: string[] };
    smart_recommendation: { recommendation: string; targetNutrition: any; foodTypes: string[] };
  }> {
    logger.info(`[MealService] 用户 ${userId} 校准餐次 meal_id=${mealId} foods=${foods.length}`);

    // 验证餐次归属
    const meal = await MealModel.findById(mealId);
    if (!meal) {
      throw new AppError('餐次记录不存在', 404);
    }
    if (meal.user_id !== userId) {
      throw new AppError('无权修改此记录', 403);
    }

    // 1. 删除原有食物明细
    await MealItemModel.deleteByMealId(mealId);

    // 2. 重新计算营养汇总
    const nutrition = nutritionService.sumNutritionFromFoods(foods);

    // 3. 生成新的分析摘要
    const analysisSummary = nutritionService.generateAnalysisSummary(foods, nutrition);

    // 4. 更新餐次营养数据
    await MealModel.updateNutrition(mealId, userId, nutrition, analysisSummary);

    // 5. 插入新的食物明细
    const newItems = foods.length > 0
      ? await MealItemModel.createBatch(mealId, foods)
      : [];

    // 6. 重新获取餐次数据
    const updatedMeal = await MealModel.findById(mealId);
    if (!updatedMeal) {
      throw new AppError('餐次更新失败', 500);
    }

    // 7. 重新计算当日缺口
    let dailyGap = null;
    const user = await UserModel.findById(userId);
    if (user && user.daily_calories > 0) {
      const dailySummary = await MealModel.getDailyNutritionSummary(userId, meal.meal_date);
      const todayMeals = await MealModel.findByUserAndDate(userId, meal.meal_date);
      dailyGap = nutritionService.analyzeNutritionGap(
        dailySummary as any,
        {
          daily_calories: Number(user.daily_calories),
          daily_protein_g: Number(user.daily_protein_g),
          daily_fat_g: Number(user.daily_fat_g),
          daily_carb_g: Number(user.daily_carb_g),
        },
        todayMeals
      );
    }

    logger.info(`[MealService] 餐次校准完成 meal_id=${mealId} foods=${foods.length}`);

    // 8. 重新计算饮食评分（基于校准后的食物列表）
    const mealScore = nutritionService.calculateMealScore(foods, nutrition);

    // 9. 重新生成智能饮食推荐（基于校准后的当日累计营养）
    let smartRec = null;
    if (user && user.daily_calories > 0) {
      const todayMealsForRec = await MealModel.findByUserAndDate(userId, meal.meal_date);
      const dailySummaryForRec = await MealModel.getDailyNutritionSummary(userId, meal.meal_date);
      smartRec = nutritionService.generateSmartRecommendation(
        {
          calories: Number(dailySummaryForRec.total_calories) || 0,
          protein_g: Number(dailySummaryForRec.total_protein_g) || 0,
          fat_g: Number(dailySummaryForRec.total_fat_g) || 0,
          carb_g: Number(dailySummaryForRec.total_carb_g) || 0,
        },
        {
          daily_calories: Number(user.daily_calories),
          daily_protein_g: Number(user.daily_protein_g),
          daily_fat_g: Number(user.daily_fat_g),
          daily_carb_g: Number(user.daily_carb_g),
        },
        todayMealsForRec.length
      );
    }

    // 如果 smartRec 为 null（用户未设置配额），提供默认值
    if (!smartRec) {
      smartRec = {
        recommendation: '请先完善个人档案以获取个性化饮食推荐。',
        targetNutrition: { calories: 0, protein_g: 0, fat_g: 0, carb_g: 0 },
        foodTypes: [],
      };
    }

    return {
      meal: updatedMeal,
      foods: newItems,
      daily_gap: dailyGap,
      meal_score: mealScore,
      smart_recommendation: smartRec,
    };
  },
};

export default mealService;
