/**
 * AI 对话控制器 —— 代理用户自有 APIKey 进行饮食问答
 *
 * 安全规则（严格执行）：
 *   1. 用户 APIKey 仅在请求 Body 中传递，后端代理转发给 AI
 *   2. APIKey 不存储到数据库、不记录日志、请求结束即释放
 *   3. 对话内容（不含 APIKey）可存储到数据库供历史查询
 *   4. 对话必须携带用户当日饮食数据作为上下文
 */
import type { Request, Response } from 'express';
import Joi from 'joi';
import { aiService } from '../services/aiService';
import { mealService } from '../services/mealService';
import { AIChatModel } from '../models/AIChatModel';
import { UserModel } from '../models/UserModel';
import { sendSuccess } from '../utils/response';
import { AppError } from '../utils/AppError';
import logger from '../utils/logger';
import type { AIChatRequest } from '../types';

// 对话请求校验
const chatSchema = Joi.object({
  message: Joi.string().min(1).max(2000).required().messages({
    'string.empty': '消息不能为空',
    'string.max': '消息最长 2000 字符',
    'any.required': '消息为必填项',
  }),
  // 用户自有 APIKey（仅本次请求使用，不存储）
  apiKey: Joi.string().min(10).required().messages({
    'string.min': 'API Key 格式不正确',
    'any.required': '请先在设置页配置 API Key',
  }),
  apiUrl: Joi.string().uri().required().messages({
    'string.uri': 'API 地址格式不正确',
    'any.required': '请先在设置页配置 API 地址',
  }),
  modelName: Joi.string().min(1).required().messages({
    'any.required': '请先在设置页配置模型名称',
  }),
});

export const aiController = {
  /**
   * AI 饮食问答（用户自有 APIKey）
   * POST /api/ai/chat
   *
   * 请求体：
   *   - message: 用户提问
   *   - apiKey: 用户自有 APIKey（不存储）
   *   - apiUrl: AI API 地址
   *   - modelName: 模型名称
   *
   * 后端自动注入上下文：
   *   - 当日饮食记录
   *   - 营养数据
   *   - 健身目标
   */
  async chat(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    const { message, apiKey, apiUrl, modelName } = req.body;

    // 获取当日饮食数据作为上下文
    const dailyData = await mealService.getDailyData(req.user.id);

    // 构建 AI 对话请求
    const chatRequest: AIChatRequest = {
      message,
      context: {
        dailySummary: dailyData.daily_summary as any,
        quota: dailyData.quota,
        goal: dailyData.user_profile.goal,
        recentMeals: dailyData.meals,
      },
      apiKey,
      apiUrl,
      modelName,
    };

    // 调用 AI 服务（代理转发，不记录 APIKey）
    const aiResponse = await aiService.chatWithAI(chatRequest);

    // 保存对话记录（不含 APIKey）
    const contextJson = JSON.stringify({
      dailySummary: dailyData.daily_summary,
      quota: dailyData.quota,
      goal: dailyData.user_profile.goal,
    });

    await AIChatModel.create({
      user_id: req.user.id,
      role: 'user',
      content: message,
      context_data: contextJson,
    });

    await AIChatModel.create({
      user_id: req.user.id,
      role: 'assistant',
      content: aiResponse,
      context_data: contextJson,
    });

    logger.info(`[AI] 用户 ${req.user.id} 对话完成`);

    sendSuccess(res, {
      role: 'assistant',
      content: aiResponse,
    }, '对话成功');
  },

  /**
   * 获取对话历史
   * GET /api/ai/history
   */
  async getHistory(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    const limit = parseInt(req.query.limit as string) || 20;
    const logs = await AIChatModel.findByUserId(req.user.id, limit);

    // 反转为时间正序（旧到新）
    const history = logs.reverse().map((log) => ({
      role: log.role,
      content: log.content,
      created_at: log.created_at,
    }));

    sendSuccess(res, history, '对话历史获取成功');
  },

  /**
   * 清空对话历史
   * DELETE /api/ai/history
   */
  async clearHistory(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    await AIChatModel.deleteAllByUserId(req.user.id);
    sendSuccess(res, null, '对话历史已清空');
  },

  /**
   * AI 查询食物营养数据
   * POST /api/ai/food-search
   *
   * 用户在校准模式输入任意食物名称，后端调用 AI 返回该食物每100g的营养数据
   */
  async searchFood(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    const { food_name } = req.body;
    if (!food_name || typeof food_name !== 'string' || food_name.trim().length === 0) {
      throw new AppError('食物名称不能为空', 422);
    }

    const result = await aiService.searchFoodNutrition(food_name.trim());

    sendSuccess(res, result, '食物营养查询成功');
  },
};

export { chatSchema };
export default aiController;
