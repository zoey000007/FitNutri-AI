/**
 * 异步路由处理器包装器
 *
 * Express 4.x 不会自动捕获 async 函数中抛出的错误，
 * 需要手动包装：捕获 reject 并传递给 next(err)，
 * 让全局 errorHandler 中间件统一处理。
 */
import type { Request, Response, NextFunction, RequestHandler } from 'express';

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export default asyncHandler;
