/**
 * 用户模型 DAO 层 —— 负责用户表的所有数据库操作
 */
import { getDb } from '../config/database';
import type { UserProfile, DailyQuota } from '../types';

const TABLE = 'users';

export interface UserRow {
  id: number;
  username: string;
  email: string | null;
  password_hash: string;
  gender: 'male' | 'female' | null;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  activity_level: string;
  goal: string;
  daily_calories: number;
  daily_protein_g: number;
  daily_fat_g: number;
  daily_carb_g: number;
  created_at: string;
  updated_at: string;
}

export const UserModel = {
  /**
   * 创建新用户
   */
  async create(data: {
    username: string;
    email?: string;
    password_hash: string;
  }): Promise<UserRow> {
    const [user] = await getDb()(TABLE)
      .insert({
        username: data.username,
        email: data.email || null,
        password_hash: data.password_hash,
        activity_level: 'moderate',
        goal: 'maintain',
      })
      .returning('*');
    return user;
  },

  /**
   * 根据用户名查找用户
   */
  async findByUsername(username: string): Promise<UserRow | null> {
    const user = await getDb()(TABLE).where({ username }).first();
    return user || null;
  },

  /**
   * 根据 ID 查找用户
   */
  async findById(id: number): Promise<UserRow | null> {
    const user = await getDb()(TABLE).where({ id }).first();
    return user || null;
  },

  /**
   * 更新用户健身档案
   */
  async updateProfile(id: number, profile: UserProfile & DailyQuota): Promise<UserRow> {
    const [updated] = await getDb()(TABLE)
      .where({ id })
      .update({
        gender: profile.gender,
        age: profile.age,
        height_cm: profile.height_cm,
        weight_kg: profile.weight_kg,
        activity_level: profile.activity_level,
        goal: profile.goal,
        daily_calories: profile.daily_calories,
        daily_protein_g: profile.daily_protein_g,
        daily_fat_g: profile.daily_fat_g,
        daily_carb_g: profile.daily_carb_g,
        updated_at: getDb().fn.now(),
      })
      .returning('*');
    return updated;
  },

  /**
   * 更新用户每日营养配额（档案不变，仅更新配额）
   */
  async updateQuota(id: number, quota: DailyQuota): Promise<UserRow> {
    const [updated] = await getDb()(TABLE)
      .where({ id })
      .update({
        daily_calories: quota.daily_calories,
        daily_protein_g: quota.daily_protein_g,
        daily_fat_g: quota.daily_fat_g,
        daily_carb_g: quota.daily_carb_g,
        updated_at: getDb().fn.now(),
      })
      .returning('*');
    return updated;
  },
};

export default UserModel;
