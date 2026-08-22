/**
 * 路由聚合 —— 挂载所有业务路由
 */
import { Router } from 'express';
import authRoutes from './authRoutes';
import userRoutes from './userRoutes';
import mealRoutes from './mealRoutes';
import aiRoutes from './aiRoutes';

const router = Router();

// 健康检查接口（无需认证）
router.get('/health', (_req, res) => {
  res.json({
    code: 200,
    message: 'FitNutri-AI 服务运行正常',
    data: {
      service: 'fitnutri-ai-backend',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    },
  });
});

// 业务路由挂载
router.use('/auth', authRoutes);
router.use('/user', userRoutes);
router.use('/meals', mealRoutes);
router.use('/ai', aiRoutes);

export default router;
