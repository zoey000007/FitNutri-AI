/**
 * 餐次控制器 —— 图片识餐、当日数据、历史记录、删除餐次
 * 核心业务入口，编排完整饮食工作流
 */
import type { Request, Response } from 'express';
import Joi from 'joi';
import { mealService } from '../services/mealService';
import { MealModel } from '../models/MealModel';
import { MealItemModel } from '../models/MealItemModel';
import { sendSuccess, sendPaginated } from '../utils/response';
import { AppError } from '../utils/AppError';
import logger from '../utils/logger';
import type { MealType } from '../types';

// 识餐请求校验
const recognizeSchema = Joi.object({
  meal_type: Joi.string().valid('breakfast', 'lunch', 'dinner', 'snack').required().messages({
    'any.required': '请选择餐次类型',
    'any.only': '餐次类型只能为 breakfast/lunch/dinner/snack',
  }),
});

// 历史查询校验
const historyQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  page_size: Joi.number().integer().min(1).max(50).default(10),
  start_date: Joi.date().iso().allow(''),
  end_date: Joi.date().iso().allow(''),
});

export const mealController = {
  /**
   * 拍照识餐 —— 核心接口
   * POST /api/meals/recognize
   * multipart/form-data: image (图片), meal_type (餐次类型)
   *
   * 完整工作流：上传图片 → AI识别 → 保存餐次 → 统计当日 → 计算缺口 → 返回结果
   */
  async recognizeMeal(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    const mealType = req.body.meal_type as MealType;

    // 验证 meal_type
    const { error } = recognizeSchema.validate({ meal_type: mealType });
    if (error) {
      throw new AppError(error.details[0].message, 422);
    }

    // 验证图片文件（由 upload 中间件已处理）
    if (!req.file) {
      throw new AppError('请上传餐食图片', 400);
    }

    logger.info(`[Meal] 用户 ${req.user.id} 请求识餐 type=${mealType} size=${req.file.size}`);

    // 执行完整识餐工作流
    const result = await mealService.recognizeAndSaveMeal(
      req.user.id,
      mealType,
      req.file.buffer
    );

    // 获取食物明细
    const items = await MealItemModel.findByMealId(result.meal.id);

    sendSuccess(res, {
      meal: result.meal,
      foods: result.foods,
      items,
      analysis: result.analysis,
      daily_gap: result.daily_gap,
      meal_score: result.meal_score,
      smart_recommendation: result.smart_recommendation,
    }, '食物识别成功');
  },

  /**
   * 获取当日完整数据（仪表盘）
   * GET /api/meals/today?date=YYYY-MM-DD
   */
  async getDailyData(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    const date = req.query.date as string | undefined;
    const data = await mealService.getDailyData(req.user.id, date);

    sendSuccess(res, data, '当日数据获取成功');
  },

  /**
   * 获取历史餐次记录（分页）
   * GET /api/meals/history?page=1&page_size=10&start_date=&end_date=
   */
  async getHistory(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.page_size as string) || 10;
    const startDate = req.query.start_date as string | undefined;
    const endDate = req.query.end_date as string | undefined;

    const { rows, total } = await MealModel.findByUserIdPaginated(
      req.user.id,
      page,
      pageSize,
      startDate,
      endDate
    );

    // 获取每条餐次的食物明细
    const mealsWithItems = await Promise.all(
      rows.map(async (meal) => {
        const items = await MealItemModel.findByMealId(meal.id);
        return { ...meal, items };
      })
    );

    sendPaginated(res, mealsWithItems, total, page, pageSize, '历史记录获取成功');
  },

  /**
   * 获取餐次详情
   * GET /api/meals/:id
   */
  async getMealDetail(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    const mealId = parseInt(req.params.id);
    const meal = await MealModel.findById(mealId);
    if (!meal) {
      throw new AppError('餐次记录不存在', 404);
    }
    if (meal.user_id !== req.user.id) {
      throw new AppError('无权查看此记录', 403);
    }

    const items = await MealItemModel.findByMealId(mealId);

    sendSuccess(res, { ...meal, items }, '餐次详情获取成功');
  },

  /**
   * 删除餐次记录
   * DELETE /api/meals/:id
   */
  async deleteMeal(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    const mealId = parseInt(req.params.id);
    await mealService.deleteMeal(req.user.id, mealId);

    sendSuccess(res, null, '餐次记录已删除');
  },

  /**
   * 获取历史趋势（7/14/30 天）
   * GET /api/meals/trend?days=7
   */
  async getTrend(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    const days = parseInt(req.query.days as string) || 7;
    const trend = await mealService.getHistoryTrend(req.user.id, days);

    sendSuccess(res, trend, '历史趋势获取成功');
  },

  /**
   * 校准餐次食物（人工修正识别结果）
   * PUT /api/meals/:id/calibrate
   * Body: { foods: FoodItem[] }
   */
  async calibrateMeal(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    const mealId = parseInt(req.params.id);
    const { foods } = req.body;

    if (!Array.isArray(foods)) {
      throw new AppError('食物列表格式错误', 422);
    }

    // 校验每个食物项
    for (const food of foods) {
      if (!food.food_name || !food.estimated_weight_g) {
        throw new AppError('每项食物必须包含名称和重量', 422);
      }
    }

    const result = await mealService.calibrateMeal(req.user.id, mealId, foods);

    sendSuccess(res, {
      meal: result.meal,
      foods: result.foods,
      daily_gap: result.daily_gap,
      meal_score: result.meal_score,
      smart_recommendation: result.smart_recommendation,
    }, '餐次校准成功');
  },
};

export { recognizeSchema, historyQuerySchema };
export default mealController;
