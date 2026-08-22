/**
 * 全局错误处理中间件
 *
 * 职责：
 *   1. 捕获所有未处理的异常，返回统一错误格式
 *   2. 记录错误日志（区分可预期错误与系统错误）
 *   3. 生产环境隐藏内部错误详情，避免信息泄露
 *   4. 处理 Multer 文件上传错误
 *   5. 处理 Joi 验证错误
 */
import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import logger from '../utils/logger';
import { sendError } from '../utils/response';
import config from '../config';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction): void {
  // Multer 文件上传错误
  if (err.code === 'LIMIT_FILE_SIZE') {
    sendError(res, `文件大小超出限制（最大 ${Math.round(config.upload.maxFileSize / 1024 / 1024)}MB）`, 413);
    return;
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    sendError(res, '上传文件字段不匹配', 400);
    return;
  }

  // Joi 验证错误
  if (err.isJoi === true) {
    const message = err.details?.[0]?.message || '参数验证失败';
    sendError(res, message, 422);
    return;
  }

  // 自定义应用错误（可预期错误）
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(`[AppError] ${err.statusCode} - ${err.message}`, { stack: err.stack });
    }
    sendError(res, err.message, err.statusCode);
    return;
  }

  // 未知系统错误
  logger.error('[Unhandled Error]', {
    message: err.message,
    stack: err.stack,
  });

  // 生产环境隐藏错误详情
  const message = config.isProduction
    ? '服务器内部错误，请稍后重试'
    : err.message || '未知错误';

  sendError(res, message, 500);
}

/** 404 路由未找到中间件 */
export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, `路由不存在: ${req.method} ${req.originalUrl}`, 404);
}

export default { errorHandler, notFoundHandler };
