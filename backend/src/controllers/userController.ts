/**
 * 用户档案控制器 —— 获取/更新健身档案
 * 更新档案后自动重新计算每日营养配额
 */
import type { Request, Response } from 'express';
import Joi from 'joi';
import { UserModel } from '../models/UserModel';
import { sendSuccess } from '../utils/response';
import { AppError } from '../utils/AppError';
import { calculateDailyQuota } from '../services/calculationService';
import logger from '../utils/logger';
import type { UserProfile } from '../types';

// 健身档案校验
const profileSchema = Joi.object({
  gender: Joi.string().valid('male', 'female').required().messages({
    'any.required': '请选择性别',
    'any.only': '性别只能为 male 或 female',
  }),
  age: Joi.number().integer().min(10).max(100).required().messages({
    'number.base': '年龄必须为数字',
    'number.min': '年龄至少 10 岁',
    'number.max': '年龄最大 100 岁',
    'any.required': '年龄为必填项',
  }),
  height_cm: Joi.number().min(100).max(250).required().messages({
    'number.min': '身高至少 100cm',
    'number.max': '身高最大 250cm',
    'any.required': '身高为必填项',
  }),
  weight_kg: Joi.number().min(30).max(300).required().messages({
    'number.min': '体重至少 30kg',
    'number.max': '体重最大 300kg',
    'any.required': '体重为必填项',
  }),
  activity_level: Joi.string().valid('sedentary', 'light', 'moderate', 'active', 'very_active').required().messages({
    'any.required': '请选择日常活动量',
  }),
  goal: Joi.string().valid('lose_fat', 'gain_muscle', 'maintain').required().messages({
    'any.required': '请选择健身目标',
  }),
});

export const userController = {
  /**
   * 获取用户健身档案
   * GET /api/user/profile
   */
  async getProfile(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }
    const user = await UserModel.findById(req.user.id);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }

    sendSuccess(res, {
      gender: user.gender,
      age: user.age,
      height_cm: user.height_cm ? Number(user.height_cm) : null,
      weight_kg: user.weight_kg ? Number(user.weight_kg) : null,
      activity_level: user.activity_level,
      goal: user.goal,
      daily_calories: Number(user.daily_calories),
      daily_protein_g: Number(user.daily_protein_g),
      daily_fat_g: Number(user.daily_fat_g),
      daily_carb_g: Number(user.daily_carb_g),
    });
  },

  /**
   * 更新用户健身档案
   * 更新后自动重新计算每日营养配额
   * PUT /api/user/profile
   */
  async updateProfile(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }

    const profile: UserProfile = {
      gender: req.body.gender,
      age: req.body.age,
      height_cm: req.body.height_cm,
      weight_kg: req.body.weight_kg,
      activity_level: req.body.activity_level,
      goal: req.body.goal,
    };

    // 计算每日营养配额
    const quota = calculateDailyQuota(profile);

    // 更新用户档案与配额
    const updated = await UserModel.updateProfile(req.user.id, {
      ...profile,
      ...quota,
    });

    logger.info(`[User] 用户 ${req.user.id} 更新档案 goal=${profile.goal} calories=${quota.daily_calories}`);

    sendSuccess(res, {
      gender: updated.gender,
      age: updated.age,
      height_cm: updated.height_cm ? Number(updated.height_cm) : null,
      weight_kg: updated.weight_kg ? Number(updated.weight_kg) : null,
      activity_level: updated.activity_level,
      goal: updated.goal,
      daily_calories: Number(updated.daily_calories),
      daily_protein_g: Number(updated.daily_protein_g),
      daily_fat_g: Number(updated.daily_fat_g),
      daily_carb_g: Number(updated.daily_carb_g),
    }, '档案更新成功，已重新计算每日营养配额');
  },
};

export { profileSchema };
export default userController;
