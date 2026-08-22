/**
 * AI 对话路由
 * POST   /api/ai/chat         —— AI 饮食问答（用户自有 APIKey）
 * GET    /api/ai/history      —— 获取对话历史
 * DELETE /api/ai/history      —— 清空对话历史
 * POST   /api/ai/food-search  —— AI 查询食物营养数据
 */
import { Router } from 'express';
import { aiController, chatSchema } from '../controllers/aiController';
import { authMiddleware } from '../middlewares/auth';
import { validateBody } from '../middlewares/validate';
import { aiLimiter } from '../middlewares/rateLimit';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// 所有 AI 路由需要认证
router.use(authMiddleware);

// AI 对话（限流 + 参数验证）
router.post('/chat', aiLimiter, validateBody(chatSchema), asyncHandler(aiController.chat));

// AI 查询食物营养（限流）
router.post('/food-search', aiLimiter, asyncHandler(aiController.searchFood));

// 获取对话历史
router.get('/history', asyncHandler(aiController.getHistory));

// 清空对话历史
router.delete('/history', asyncHandler(aiController.clearHistory));

export default router;
