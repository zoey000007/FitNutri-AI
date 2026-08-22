/**
 * 统一 API 响应封装工具
 * 确保所有接口返回统一的 JSON 格式
 */
import type { Response } from 'express';
import type { ApiResponse } from '../types';

/** 成功响应 */
export function sendSuccess<T>(res: Response, data: T, message: string = '操作成功', code: number = 200): void {
  const response: ApiResponse<T> = {
    code,
    message,
    data,
    timestamp: new Date().toISOString(),
  };
  res.status(code).json(response);
}

/** 错误响应 */
export function sendError(res: Response, message: string, code: number = 400, data: unknown = null): void {
  const response: ApiResponse = {
    code,
    message,
    data,
    timestamp: new Date().toISOString(),
  };
  res.status(code).json(response);
}

/** 分页响应 */
export function sendPaginated<T>(
  res: Response,
  data: T[],
  total: number,
  page: number,
  pageSize: number,
  message: string = '查询成功'
): void {
  const totalPages = Math.ceil(total / pageSize);
  sendSuccess(res, {
    list: data,
    pagination: {
      total,
      page,
      pageSize,
      totalPages,
    },
  }, message);
}
