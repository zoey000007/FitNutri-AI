/**
 * JWT 认证中间件
 *
 * 职责：
 *   1. 从请求头 Authorization 或 Cookie 中提取 JWT Token
 *   2. 验证 Token 有效性，提取用户 ID 注入 req.userId
 *   3. 未认证请求返回 401
 *
 * 注意：本项目为简化部署，认证基于 JWT，生产环境建议配合 HTTPS 使用
 */
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import config from '../config';
import { sendError } from '../utils/response';

// 扩展 Express Request 类型，增加 userId 字段
declare global {
  namespace Express {
    interface Request {
      userId?: number;
      user?: { id: number; username: string };
    }
  }
}

/** JWT 认证中间件（强制） */
export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  // 从 Authorization 头提取
  let token: string | undefined;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }

  // 从 Cookie 提取（备选）
  if (!token && req.cookies?.token) {
    token = req.cookies.token;
  }

  if (!token) {
    sendError(res, '未授权，请先登录', 401);
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret) as { id: number; username: string };
    req.userId = decoded.id;
    req.user = { id: decoded.id, username: decoded.username };
    next();
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      sendError(res, '登录已过期，请重新登录', 401);
    } else {
      sendError(res, '无效的认证令牌', 401);
    }
  }
}

/** 可选认证中间件（Token 有效则注入 userId，无效也不报错） */
export function optionalAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const decoded = jwt.verify(token, config.jwt.secret) as { id: number; username: string };
      req.userId = decoded.id;
      req.user = { id: decoded.id, username: decoded.username };
    } catch {
      // Token 无效时不报错，继续作为游客访问
    }
  }
  next();
}

export default { authMiddleware, optionalAuthMiddleware };
