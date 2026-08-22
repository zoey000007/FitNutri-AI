/**
 * 认证控制器 —— 注册、登录、令牌验证
 */
import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/UserModel';
import { sendSuccess, sendError } from '../utils/response';
import { AppError } from '../utils/AppError';
import config from '../config';
import logger from '../utils/logger';
import Joi from 'joi';

// 注册参数校验
const registerSchema = Joi.object({
  username: Joi.string().min(2).max(50).required().messages({
    'string.min': '用户名至少 2 个字符',
    'string.max': '用户名最多 50 个字符',
    'any.required': '用户名为必填项',
  }),
  email: Joi.string().email().allow(''),
  password: Joi.string().min(6).max(50).required().messages({
    'string.min': '密码至少 6 个字符',
    'any.required': '密码为必填项',
  }),
});

// 登录参数校验
const loginSchema = Joi.object({
  username: Joi.string().required().messages({
    'any.required': '用户名为必填项',
  }),
  password: Joi.string().required().messages({
    'any.required': '密码为必填项',
  }),
});

export const authController = {
  /**
   * 用户注册
   * POST /api/auth/register
   */
  async register(req: Request, res: Response): Promise<void> {
    const { username, email, password } = req.body;

    // 检查用户名是否已存在
    const existing = await UserModel.findByUsername(username);
    if (existing) {
      throw new AppError('用户名已存在', 409);
    }

    // 加密密码
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 创建用户
    const user = await UserModel.create({
      username,
      email: email || undefined,
      password_hash: passwordHash,
    });

    // 生成 JWT
    const token = jwt.sign(
      { id: user.id, username: user.username },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn as any }
    );

    logger.info(`[Auth] 用户注册成功 id=${user.id} username=${username}`);

    sendSuccess(res, {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
    }, '注册成功', 201);
  },

  /**
   * 用户登录
   * POST /api/auth/login
   */
  async login(req: Request, res: Response): Promise<void> {
    const { username, password } = req.body;

    // 查找用户
    const user = await UserModel.findByUsername(username);
    if (!user) {
      throw new AppError('用户名或密码错误', 401);
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      throw new AppError('用户名或密码错误', 401);
    }

    // 生成 JWT
    const token = jwt.sign(
      { id: user.id, username: user.username },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn as any }
    );

    logger.info(`[Auth] 用户登录成功 id=${user.id} username=${username}`);

    sendSuccess(res, {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
    }, '登录成功');
  },

  /**
   * 获取当前登录用户信息
   * GET /api/auth/me
   */
  async getMe(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError('未登录', 401);
    }
    const user = await UserModel.findById(req.user.id);
    if (!user) {
      throw new AppError('用户不存在', 404);
    }

    sendSuccess(res, {
      id: user.id,
      username: user.username,
      email: user.email,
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
};

export { registerSchema, loginSchema };
export default authController;
