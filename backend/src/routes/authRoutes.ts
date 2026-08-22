/**
 * 认证路由
 * POST /api/auth/register  —— 注册
 * POST /api/auth/login     —— 登录
 * GET  /api/auth/me        —— 获取当前用户
 */
import { Router } from 'express';
import { authController, registerSchema, loginSchema } from '../controllers/authController';
import { validateBody } from '../middlewares/validate';
import { authMiddleware } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// 注册
router.post('/register', validateBody(registerSchema), asyncHandler(authController.register));

// 登录
router.post('/login', validateBody(loginSchema), asyncHandler(authController.login));

// 获取当前用户（需要认证）
router.get('/me', authMiddleware, asyncHandler(authController.getMe));

export default router;
