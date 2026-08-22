/**
 * 餐次路由
 * POST   /api/meals/recognize  —— 拍照识餐（核心接口）
 * GET    /api/meals/today       —— 获取当日完整数据
 * GET    /api/meals/history     —— 获取历史记录（分页）
 * GET    /api/meals/:id         —— 获取餐次详情
 * DELETE /api/meals/:id         —— 删除餐次
 * GET    /api/meals/trend       —— 获取历史趋势
 */
import { Router } from 'express';
import { mealController } from '../controllers/mealController';
import { authMiddleware } from '../middlewares/auth';
import { aiLimiter } from '../middlewares/rateLimit';
import { uploadErrorHandler } from '../middlewares/upload';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// 所有餐次路由需要认证
router.use(authMiddleware);

// 拍照识餐（AI 识别限流 + 文件上传处理）
router.post('/recognize', aiLimiter, uploadErrorHandler, asyncHandler(mealController.recognizeMeal));

// 获取当日完整数据
router.get('/today', asyncHandler(mealController.getDailyData));

// 获取历史趋势
router.get('/trend', asyncHandler(mealController.getTrend));

// 获取历史记录（分页）
router.get('/history', asyncHandler(mealController.getHistory));

// 获取餐次详情
router.get('/:id', asyncHandler(mealController.getMealDetail));

// 删除餐次
router.delete('/:id', asyncHandler(mealController.deleteMeal));

// 校准餐次食物（人工修正识别结果）
router.put('/:id/calibrate', asyncHandler(mealController.calibrateMeal));

export default router;
