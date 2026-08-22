/**
 * 接口限流中间件
 * 防止恶意请求、爬虫、DDoS，保障高并发稳定性
 *
 * 策略：
 *   - 全局限流：每个 IP 每分钟最多 RATE_LIMIT_MAX 次请求
 *   - AI 识别限流：每个用户每小时最多 AI_RATE_LIMIT_MAX 次识别
 */
import rateLimit from 'express-rate-limit';
import config from '../config';
import { sendError } from '../utils/response';

// 全局限流器
export const globalLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    sendError(res, '请求过于频繁，请稍后再试', 429);
  },
  keyGenerator: (req) => {
    // 优先使用已认证用户 ID，否则使用 IP
    const userId = (req as any).userId;
    return userId ? `user:${userId}` : req.ip || 'unknown';
  },
});

// AI 识别接口限流器（更严格）
export const aiLimiter = rateLimit({
  windowMs: config.rateLimit.aiWindowMs,
  max: config.rateLimit.aiMax,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    sendError(res, 'AI 识别请求过于频繁，请稍后再试', 429);
  },
  keyGenerator: (req) => {
    const userId = (req as any).userId;
    return userId ? `ai:${userId}` : req.ip || 'unknown';
  },
});

export default { globalLimiter, aiLimiter };
