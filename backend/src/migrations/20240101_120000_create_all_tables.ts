/**
 * 数据库初始化迁移 —— 创建全部数据表
 *
 * 表结构：
 *   1. users          —— 用户健身档案表
 *   2. meals          —— 餐次记录表（每次用餐的汇总营养数据）
 *   3. meal_items     —— 餐次食物明细表（AI 识别出的每种食物）
 *   4. ai_chat_logs   —— AI 对话记录表（仅存对话内容，绝不存 APIKey）
 *
 * 兼容 SQLite（开发）与 MySQL（生产）两种方言
 */
import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 判断是否为 SQLite
  const isSQLite = knex.client.config.client === 'sqlite3';

  // ==========================================
  // 1. 用户健身档案表
  // ==========================================
  await knex.schema.createTable('users', (table) => {
    table.increments('id').primary();
    table.string('username', 50).notNullable().unique().comment('用户名');
    table.string('email', 100).unique().comment('邮箱（可选）');
    table.string('password_hash', 255).notNullable().comment('密码哈希');
    // 健身档案字段
    table.enum('gender', ['male', 'female']).comment('性别');
    table.integer('age').unsigned().comment('年龄');
    table.decimal('height_cm', 5, 1).unsigned().comment('身高(cm)');
    table.decimal('weight_kg', 5, 1).unsigned().comment('体重(kg)');
    table.enum('activity_level', [
      'sedentary',      // 久坐不动
      'light',          // 轻度活动
      'moderate',       // 中度活动
      'active',         // 高度活动
      'very_active',    // 极度活动
    ]).defaultTo('moderate').comment('日常活动量等级');
    table.enum('goal', [
      'lose_fat',       // 减脂
      'gain_muscle',    // 增肌
      'maintain',      // 维持
    ]).defaultTo('maintain').comment('健身目标');
    // 系统自动计算的营养配额
    table.decimal('daily_calories', 8, 1).defaultTo(0).comment('每日所需热量(kcal)');
    table.decimal('daily_protein_g', 6, 1).defaultTo(0).comment('每日蛋白质配额(g)');
    table.decimal('daily_fat_g', 6, 1).defaultTo(0).comment('每日脂肪配额(g)');
    table.decimal('daily_carb_g', 6, 1).defaultTo(0).comment('每日碳水配额(g)');
    // 时间戳
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  // ==========================================
  // 2. 餐次记录表（每次用餐的汇总营养数据）
  // ==========================================
  await knex.schema.createTable('meals', (table) => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().notNullable()
      .references('id').inTable('users')
      .onDelete('CASCADE').comment('关联用户ID');
    table.enum('meal_type', [
      'breakfast',  // 早餐
      'lunch',      // 午餐
      'dinner',     // 晚餐
      'snack',      // 加餐
    ]).notNullable().comment('餐次类型');
    table.date('meal_date').notNullable().comment('用餐日期');
    // 汇总营养数据（所有食物总和）
    table.decimal('total_calories', 8, 1).defaultTo(0).comment('总热量(kcal)');
    table.decimal('total_protein_g', 6, 1).defaultTo(0).comment('总蛋白质(g)');
    table.decimal('total_fat_g', 6, 1).defaultTo(0).comment('总脂肪(g)');
    table.decimal('total_carb_g', 6, 1).defaultTo(0).comment('总碳水(g)');
    table.decimal('total_fiber_g', 6, 1).defaultTo(0).comment('总膳食纤维(g)');
    table.decimal('total_cholesterol_mg', 7, 1).defaultTo(0).comment('总胆固醇(mg)');
    table.decimal('total_sodium_mg', 7, 1).defaultTo(0).comment('总钠(mg)');
    table.decimal('total_potassium_mg', 7, 1).defaultTo(0).comment('总钾(mg)');
    table.decimal('total_calcium_mg', 7, 1).defaultTo(0).comment('总钙(mg)');
    table.decimal('total_iron_mg', 6, 2).defaultTo(0).comment('总铁(mg)');
    table.decimal('vitamin_a_ug', 7, 1).defaultTo(0).comment('维生素A(μg)');
    table.decimal('vitamin_c_mg', 6, 1).defaultTo(0).comment('维生素C(mg)');
    table.decimal('vitamin_d_ug', 6, 2).defaultTo(0).comment('维生素D(μg)');
    table.decimal('vitamin_e_mg', 6, 1).defaultTo(0).comment('维生素E(mg)');
    table.decimal('vitamin_b12_ug', 6, 2).defaultTo(0).comment('维生素B12(μg)');
    // 图片与 AI 原始数据
    table.string('image_url', 500).comment('餐食图片URL');
    table.text('ai_raw_response').comment('AI识别原始JSON响应');
    table.text('analysis_summary').comment('AI分析摘要');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  // ==========================================
  // 3. 餐次食物明细表（AI 识别出的每种食物）
  // ==========================================
  await knex.schema.createTable('meal_items', (table) => {
    table.increments('id').primary();
    table.integer('meal_id').unsigned().notNullable()
      .references('id').inTable('meals')
      .onDelete('CASCADE').comment('关联餐次ID');
    table.string('food_name', 100).notNullable().comment('食物名称');
    table.decimal('estimated_weight_g', 7, 1).notNullable().comment('估算重量(g)');
    // 单项营养数据
    table.decimal('calories', 8, 1).defaultTo(0).comment('热量(kcal)');
    table.decimal('protein_g', 6, 1).defaultTo(0).comment('蛋白质(g)');
    table.decimal('fat_g', 6, 1).defaultTo(0).comment('脂肪(g)');
    table.decimal('carb_g', 6, 1).defaultTo(0).comment('碳水(g)');
    table.decimal('fiber_g', 6, 1).defaultTo(0).comment('膳食纤维(g)');
    table.decimal('cholesterol_mg', 7, 1).defaultTo(0).comment('胆固醇(mg)');
    table.decimal('sodium_mg', 7, 1).defaultTo(0).comment('钠(mg)');
    table.decimal('potassium_mg', 7, 1).defaultTo(0).comment('钾(mg)');
    table.decimal('calcium_mg', 7, 1).defaultTo(0).comment('钙(mg)');
    table.decimal('iron_mg', 6, 2).defaultTo(0).comment('铁(mg)');
    table.decimal('vitamin_a_ug', 7, 1).defaultTo(0).comment('维生素A(μg)');
    table.decimal('vitamin_c_mg', 6, 1).defaultTo(0).comment('维生素C(mg)');
    table.decimal('vitamin_d_ug', 6, 2).defaultTo(0).comment('维生素D(μg)');
    table.decimal('vitamin_e_mg', 6, 1).defaultTo(0).comment('维生素E(mg)');
    table.decimal('vitamin_b12_ug', 6, 2).defaultTo(0).comment('维生素B12(μg)');
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });

  // ==========================================
  // 4. AI 对话记录表（仅存对话内容，绝不存 APIKey）
  // ==========================================
  await knex.schema.createTable('ai_chat_logs', (table) => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().notNullable()
      .references('id').inTable('users')
      .onDelete('CASCADE').comment('关联用户ID');
    table.enum('role', ['user', 'assistant']).notNullable().comment('消息角色');
    table.text('content').notNullable().comment('消息内容');
    table.text('context_data').comment('对话时携带的上下文JSON(当日饮食+营养数据+健身目标)');
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });

  // ==========================================
  // 创建索引（优化查询性能，支持高并发）
  // ==========================================
  await knex.schema.alterTable('users', (table) => {
    table.index(['email'], 'idx_users_email');
    table.index(['username'], 'idx_users_username');
  });

  await knex.schema.alterTable('meals', (table) => {
    table.index(['user_id', 'meal_date'], 'idx_meals_user_date');
    table.index(['user_id', 'meal_type'], 'idx_meals_user_type');
    table.index(['meal_date'], 'idx_meals_date');
  });

  await knex.schema.alterTable('meal_items', (table) => {
    table.index(['meal_id'], 'idx_meal_items_meal');
  });

  await knex.schema.alterTable('ai_chat_logs', (table) => {
    table.index(['user_id', 'created_at'], 'idx_chat_user_time');
  });

  console.log('[Migrations] 全部数据表创建完成');
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('ai_chat_logs');
  await knex.schema.dropTableIfExists('meal_items');
  await knex.schema.dropTableIfExists('meals');
  await knex.schema.dropTableIfExists('users');
  console.log('[Migrations] 全部数据表已回滚');
}
