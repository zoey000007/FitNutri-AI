/**
 * 缓存工具 —— 双模式缓存
 *
 * 开发环境：使用 node-cache 内存缓存
 * 生产环境：使用 Redis 分布式缓存（通过环境变量启用）
 *
 * 用途：AI 识别结果缓存、用户配额缓存、热门查询缓存
 * 避免重复请求 AI 接口，降低成本、提升响应速度
 */
import NodeCache from 'node-cache';
import logger from './logger';
import config from '../config';

// 内存缓存实例（标准 TTL 5 分钟，检查周期 10 分钟）
const memoryCache = new NodeCache({
  stdTTL: 300,
  checkperiod: 600,
  useClones: false,
});

// Redis 连接（延迟加载，可选）
let redisClient: any = null;
let redisAvailable = false;

/**
 * 尝试初始化 Redis 连接
 * 失败时自动降级为内存缓存，不影响服务运行
 */
async function initRedis(): Promise<void> {
  if (!config.isProduction) {
    // 开发环境直接使用内存缓存
    return;
  }

  try {
    const Redis = await import('ioredis');
    redisClient = new Redis.default({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password || undefined,
      db: config.redis.db,
      retryStrategy: (times: number) => {
        if (times > 3) {
          logger.warn('[Cache] Redis 重连次数超限，降级为内存缓存');
          redisAvailable = false;
          return null;
        }
        return Math.min(times * 200, 2000);
      },
    });

    await redisClient.ping();
    redisAvailable = true;
    logger.info('[Cache] Redis 连接成功，启用分布式缓存');
  } catch (err: any) {
    redisAvailable = false;
    logger.warn(`[Cache] Redis 连接失败，降级为内存缓存: ${err.message}`);
  }
}

// 异步初始化（不阻塞服务启动）
initRedis().catch((err) => {
  logger.warn(`[Cache] Redis 初始化异常: ${err.message}`);
});

const cache = {
  /**
   * 获取缓存值
   * @param key 缓存键
   * @returns 缓存值，未命中返回 null
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      if (redisAvailable && redisClient) {
        const value = await redisClient.get(key);
        return value ? JSON.parse(value) : null;
      }
      return memoryCache.get<T>(key) || null;
    } catch (err: any) {
      logger.warn(`[Cache] 读取失败 key=${key}: ${err.message}`);
      return null;
    }
  },

  /**
   * 设置缓存值
   * @param key 缓存键
   * @param value 缓存值
   * @param ttl 存活时间（秒），默认 300 秒
   */
  async set<T>(key: string, value: T, ttl: number = 300): Promise<void> {
    try {
      if (redisAvailable && redisClient) {
        await redisClient.setex(key, ttl, JSON.stringify(value));
      } else {
        memoryCache.set(key, value, ttl);
      }
    } catch (err: any) {
      logger.warn(`[Cache] 写入失败 key=${key}: ${err.message}`);
    }
  },

  /**
   * 删除缓存
   */
  async del(key: string): Promise<void> {
    try {
      if (redisAvailable && redisClient) {
        await redisClient.del(key);
      } else {
        memoryCache.del(key);
      }
    } catch (err: any) {
      logger.warn(`[Cache] 删除失败 key=${key}: ${err.message}`);
    }
  },

  /**
   * 批量删除（按模式匹配）
   */
  async delPattern(pattern: string): Promise<void> {
    try {
      if (redisAvailable && redisClient) {
        const keys = await redisClient.keys(pattern);
        if (keys.length > 0) {
          await redisClient.del(...keys);
        }
      } else {
        const keys = memoryCache.keys().filter((k) => {
          // 简单通配符匹配
          const regex = new RegExp(pattern.replace(/\*/g, '.*'));
          return regex.test(k);
        });
        keys.forEach((k) => memoryCache.del(k));
      }
    } catch (err: any) {
      logger.warn(`[Cache] 批量删除失败 pattern=${pattern}: ${err.message}`);
    }
  },

  /**
   * 清空所有缓存
   */
  flush(): void {
    memoryCache.flushAll();
    if (redisAvailable && redisClient) {
      redisClient.flushdb();
    }
  },
};

export default cache;
