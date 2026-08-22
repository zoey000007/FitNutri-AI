/**
 * 数据库连接管理
 * 提供 Knex 实例的单例访问
 */
import knex, { type Knex } from 'knex';
import knexConfig from './knexfile';

let dbInstance: Knex | null = null;

/**
 * 获取数据库实例（单例模式）
 * 确保整个应用复用同一个连接池
 */
export function getDb(): Knex {
  if (!dbInstance) {
    dbInstance = knex(knexConfig);

    // 健康检查
    dbInstance.raw('SELECT 1')
      .then(() => {
        console.log(`[Database] 连接成功 (${knexConfig.client})`);
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err);
        console.error('[Database] 连接失败:', msg);
      });
  }
  return dbInstance;
}

/**
 * 关闭数据库连接（优雅停机时调用）
 */
export async function closeDb(): Promise<void> {
  if (dbInstance) {
    await dbInstance.destroy();
    dbInstance = null;
    console.log('[Database] 连接已关闭');
  }
}

export default getDb;
