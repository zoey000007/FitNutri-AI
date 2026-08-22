/**
 * 请求参数验证中间件（基于 Joi）
 *
 * 用法：
 *   router.post('/profile', validateBody(profileSchema), controller.updateProfile)
 *   router.get('/meals', validateQuery(querySchema), controller.getMeals)
 */
import type { Request, Response, NextFunction } from 'express';
import type { Schema } from 'joi';
import { sendError } from '../utils/response';

/** 验证请求 Body */
export function validateBody(schema: Schema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false, // 返回所有验证错误
      stripUnknown: true, // 去除未知字段
      convert: true,      // 自动类型转换
    });

    if (error) {
      const message = error.details.map((d) => d.message).join('; ');
      sendError(res, `参数验证失败: ${message}`, 422);
      return;
    }

    req.body = value;
    next();
  };
}

/** 验证请求 Query */
export function validateQuery(schema: Schema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      const message = error.details.map((d) => d.message).join('; ');
      sendError(res, `参数验证失败: ${message}`, 422);
      return;
    }

    req.query = value;
    next();
  };
}

/** 验证请求 Params */
export function validateParams(schema: Schema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      const message = error.details.map((d) => d.message).join('; ');
      sendError(res, `参数验证失败: ${message}`, 422);
      return;
    }

    req.params = value;
    next();
  };
}
