/**
 * 配置中心 —— 统一管理所有环境变量
 * 从 .env 文件读取，提供类型安全的配置访问
 */
import dotenv from 'dotenv';
import path from 'path';

// 从项目根目录加载 .env（解决 knex CLI 改变工作目录的问题）
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  // 服务配置
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3001', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  isProduction: process.env.NODE_ENV === 'production',

  // 数据库配置
  db: {
    client: process.env.DB_CLIENT || 'sqlite3',
    filename: process.env.DB_FILENAME || './data/fitnutri_dev.sqlite',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'fitnutri_ai',
  },

  // Redis 缓存配置（可选）
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || '',
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },

  // JWT 配置
  jwt: {
    secret: process.env.JWT_SECRET || 'default_secret_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  // AI 服务配置（服务端，仅用于食物图片 VLM 识别）
  ai: {
    vlmApiUrl: process.env.AI_VLM_API_URL || 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    vlmApiKey: process.env.AI_VLM_API_KEY || '',
    vlmModel: process.env.AI_VLM_MODEL || 'glm-4v-plus',
    requestTimeout: parseInt(process.env.AI_REQUEST_TIMEOUT || '60000', 10),
    maxRetries: parseInt(process.env.AI_MAX_RETRIES || '3', 10),
    retryDelay: parseInt(process.env.AI_RETRY_DELAY || '2000', 10),
  },

  // 限流配置
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
    aiWindowMs: parseInt(process.env.AI_RATE_LIMIT_WINDOW_MS || '3600000', 10),
    aiMax: parseInt(process.env.AI_RATE_LIMIT_MAX || '60', 10),
  },

  // 图片上传配置
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10),
    imageMaxWidth: parseInt(process.env.IMAGE_MAX_WIDTH || '1920', 10),
    imageQuality: parseInt(process.env.IMAGE_QUALITY || '85', 10),
    storageType: process.env.STORAGE_TYPE || 'local',
  },

  // 对象存储配置
  oss: {
    region: process.env.OSS_REGION || '',
    accessKeyId: process.env.OSS_ACCESS_KEY_ID || '',
    accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || '',
    bucket: process.env.OSS_BUCKET || '',
    endpoint: process.env.OSS_ENDPOINT || '',
  },

  // 日志配置
  log: {
    level: process.env.LOG_LEVEL || 'info',
    dir: process.env.LOG_DIR || './logs',
  },
} as const;

export default config;
