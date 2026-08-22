/**
 * AI 对话记录模型 DAO 层
 * 注意：此表仅存储对话内容与上下文数据，绝不存储用户 APIKey
 */
import { getDb } from '../config/database';

const TABLE = 'ai_chat_logs';

export interface AIChatRow {
  id: number;
  user_id: number;
  role: 'user' | 'assistant';
  content: string;
  context_data: string | null;
  created_at: string;
}

export const AIChatModel = {
  /**
   * 创建对话记录
   */
  async create(data: {
    user_id: number;
    role: 'user' | 'assistant';
    content: string;
    context_data?: string;
  }): Promise<AIChatRow> {
    const [row] = await getDb()(TABLE)
      .insert({
        user_id: data.user_id,
        role: data.role,
        content: data.content,
        context_data: data.context_data || null,
      })
      .returning('*');
    return row;
  },

  /**
   * 查询用户最近的对话历史（默认最近 20 条）
   */
  async findByUserId(userId: number, limit: number = 20): Promise<AIChatRow[]> {
    return getDb()(TABLE)
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(limit);
  },

  /**
   * 清空用户所有对话历史
   */
  async deleteAllByUserId(userId: number): Promise<number> {
    return getDb()(TABLE).where({ user_id: userId }).del();
  },
};

export default AIChatModel;
