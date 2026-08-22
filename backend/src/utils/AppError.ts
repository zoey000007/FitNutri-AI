/**
 * 自定义应用错误类
 * 用于在业务逻辑中抛出带状态码的错误
 * 被全局错误处理中间件捕获后统一返回给客户端
 */
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 400, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

/** 创建 404 错误 */
export function notFoundError(message: string = '资源不存在'): AppError {
  return new AppError(message, 404);
}

/** 创建 401 未授权错误 */
export function unauthorizedError(message: string = '未授权，请先登录'): AppError {
  return new AppError(message, 401);
}

/** 创建 403 禁止访问错误 */
export function forbiddenError(message: string = '禁止访问'): AppError {
  return new AppError(message, 403);
}

/** 创建 422 验证错误 */
export function validationError(message: string = '参数验证失败'): AppError {
  return new AppError(message, 422);
}
