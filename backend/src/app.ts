/**
 * Express 应用初始化 —— 中间件注册与路由挂载
 *
 * 中间件链顺序（重要）：
 *   1. helmet     —— 安全 HTTP 头
 *   2. cors       —— 跨域配置
 *   3. compression —— gzip 压缩响应
 *   4. express.json —— JSON Body 解析
 *   5. cookieParser —— Cookie 解析
 *   6. morgan     —— HTTP 请求日志
 *   7. globalLimiter —— 全局限流
 *   8. routes     —— 业务路由
 *   9. notFoundHandler —— 404
 *   10. errorHandler —— 全局错误处理
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import config from './config';
import { globalLimiter } from './middlewares/rateLimit';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import routes from './routes';
import logger from './utils/logger';

const app = express();

// 1. 安全 HTTP 头
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// 2. 跨域配置
app.use(cors({
  origin: config.corsOrigin.split(',').map((o) => o.trim()),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400, // 预检请求缓存 24 小时
}));

// 3. gzip 压缩
app.use(compression({
  threshold: 1024, // 大于 1KB 的响应才压缩
  level: 6,
}));

// 4. Body 解析（限制大小防止大请求体攻击）
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// 5. Cookie 解析
app.use(cookieParser());

// 6. HTTP 请求日志
const morganFormat = config.isProduction ? 'combined' : 'dev';
app.use(morgan(morganFormat, {
  stream: {
    write: (message: string) => {
      logger.info(message.trim());
    },
  },
}));

// 7. 全局限流
app.use(globalLimiter);

// 8. 静态文件服务（开发环境可选，生产环境用 Nginx/CDN）
if (!config.isProduction) {
  app.use('/uploads', express.static('uploads'));
}

// 9. 健康检查（根路径）
app.get('/', (_req, res) => {
  res.json({
    code: 200,
    message: 'FitNutri-AI 健身智能营养膳食分析系统 API',
    data: {
      docs: '/api/health',
      version: '1.0.0',
    },
  });
});

// 10. 业务路由
app.use('/api', routes);

// 11. 404 处理
app.use(notFoundHandler);

// 12. 全局错误处理（必须在最后）
app.use(errorHandler);

export default app;
