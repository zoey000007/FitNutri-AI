/**
 * 用户档案路由
 * GET  /api/user/profile —— 获取健身档案
 * PUT  /api/user/profile —— 更新健身档案（自动计算营养配额）
 */
import { Router } from 'express';
import { userController, profileSchema } from '../controllers/userController';
import { validateBody } from '../middlewares/validate';
import { authMiddleware } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// 所有用户路由需要认证
router.use(authMiddleware);

// 获取健身档案
router.get('/profile', asyncHandler(userController.getProfile));

// 更新健身档案
router.put('/profile', validateBody(profileSchema), asyncHandler(userController.updateProfile));

export default router;
