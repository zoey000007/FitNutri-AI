/**
 * 服务启动入口
 *
 * 职责：
 *   1. 启动 Express HTTP 服务
 *   2. 监听端口
 *   3. 注册优雅停机处理（SIGINT/SIGTERM）
 *   4. 生产环境建议使用 PM2 cluster 模式（npm run pm2:start）
 */
import app from './app';
import config from './config';
import { closeDb } from './config/database';
import logger from './utils/logger';

const PORT = config.port;

const server = app.listen(PORT, () => {
  logger.info(`[Server] FitNutri-AI 后端服务已启动`);
  logger.info(`[Server] 环境模式: ${config.env}`);
  logger.info(`[Server] 监听端口: ${PORT}`);
  logger.info(`[Server] CORS 源: ${config.corsOrigin}`);
  logger.info(`[Server] 数据库: ${config.db.client}`);
  logger.info(`[Server] API 地址: http://localhost:${PORT}/api`);
  logger.info(`[Server] 健康检查: http://localhost:${PORT}/api/health`);
});

// 优雅停机处理
async function gracefulShutdown(signal: string) {
  logger.info(`[Server] 收到 ${signal} 信号，开始优雅停机...`);

  // 停止接收新请求
  server.close(async () => {
    logger.info('[Server] HTTP 服务已关闭');

    // 关闭数据库连接
    await closeDb();

    logger.info('[Server] 优雅停机完成，进程退出');
    process.exit(0);
  });

  // 超时强制退出（5 秒）
  setTimeout(() => {
    logger.error('[Server] 优雅停机超时，强制退出');
    process.exit(1);
  }, 5000);
}

// 注册信号处理
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// 未捕获异常处理
process.on('uncaughtException', (err: Error) => {
  logger.error('[Server] 未捕获异常:', { message: err.message, stack: err.stack });
  // 生产环境中不退出，开发环境强制退出以便发现 bug
  if (!config.isProduction) {
    process.exit(1);
  }
});

// 未处理的 Promise 拒绝
process.on('unhandledRejection', (reason: unknown, promise: Promise<unknown>) => {
  logger.error('[Server] 未处理的 Promise 拒绝:', { reason: String(reason) });
});

export default server;
