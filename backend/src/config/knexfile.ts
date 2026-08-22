/**
 * Knex 数据库配置文件
 * 开发环境使用 SQLite，生产环境使用 MySQL
 * 运行迁移命令：npm run migrate
 */
import type { Knex } from 'knex';
import config from './index';
import path from 'path';

// 项目根目录（src/config 的上两级）
const ROOT_DIR = path.resolve(__dirname, '../..');

const dbConfig: Record<string, Knex.Config> = {
  // SQLite 开发环境（better-sqlite3 驱动，兼容 Node.js 22）
  'better-sqlite3': {
    client: 'better-sqlite3',
    connection: {
      filename: path.resolve(ROOT_DIR, config.db.filename),
    },
    useNullAsDefault: true,
    pool: {
      min: 2,
      max: 10,
    },
  },

  // SQLite 开发环境（传统 sqlite3 驱动）
  sqlite3: {
    client: 'sqlite3',
    connection: {
      filename: path.resolve(ROOT_DIR, config.db.filename),
    },
    useNullAsDefault: true,
    pool: {
      min: 2,
      max: 10,
    },
  },

  // MySQL 生产环境
  mysql2: {
    client: 'mysql2',
    connection: {
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      charset: 'utf8mb4',
      timezone: '+08:00',
    },
    pool: {
      min: 5,
      max: 50, // 万人级并发连接池上限
      acquireTimeoutMillis: 30000,
      idleTimeoutMillis: 30000,
    },
    // 生产环境开启调试日志
    debug: config.isProduction ? false : false,
  },
};

const knexConfig: Knex.Config = {
  ...dbConfig[config.db.client] || dbConfig['better-sqlite3'],

  migrations: {
    directory: path.resolve(__dirname, '../migrations'),
    extension: 'ts',
    tableName: 'knex_migrations',
  },

  seeds: {
    directory: path.resolve(__dirname, '../seeds'),
    extension: 'ts',
  },
};

module.exports = knexConfig;
export default knexConfig;
