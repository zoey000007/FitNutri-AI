/**
 * 全局常量定义
 */
import type { MealType, FoodItem } from '../types';

/** API 基础地址 */
export const API_BASE_URL = '/api';

/** LocalStorage 键名 */
export const STORAGE_KEYS = {
  TOKEN: 'fitnutri-token',
  USER: 'fitnutri-user',
  THEME: 'fitnutri-theme',
  AI_CONFIG: 'fitnutri-ai-config', // 用户 AI APIKey 等配置（仅存本地）
} as const;

/** 餐次类型标签 */
export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '加餐',
};

/** 餐次类型图标 emoji */
export const MEAL_TYPE_ICONS: Record<MealType, string> = {
  breakfast: '🌅',
  lunch: '☀️',
  dinner: '🌙',
  snack: '🍎',
};

/** 活动量等级标签 */
export const ACTIVITY_LEVEL_LABELS: Record<string, string> = {
  sedentary: '久坐不动',
  light: '轻度活动',
  moderate: '中度活动',
  active: '高度活动',
  very_active: '极度活动',
};

/** 活动量描述 */
export const ACTIVITY_LEVEL_DESCRIPTIONS: Record<string, string> = {
  sedentary: '办公室工作，无运动习惯',
  light: '每周 1-3 次轻度运动',
  moderate: '每周 3-5 次中等强度运动',
  active: '每周 6-7 次高强度运动',
  very_active: '体力工作或每日两次训练',
};

/** 健身目标标签 */
export const GOAL_LABELS: Record<string, string> = {
  lose_fat: '减脂',
  gain_muscle: '增肌',
  maintain: '维持',
};

/** 性别标签 */
export const GENDER_LABELS: Record<string, string> = {
  male: '男',
  female: '女',
};

/** 图片上传限制 */
export const IMAGE_UPLOAD_LIMITS = {
  MAX_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_SIZE_LABEL: '10MB',
  ACCEPTED_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif'],
  ACCEPTED_EXTENSIONS: '.jpg,.jpeg,.png,.webp,.heic,.heif',
  // 前端压缩后最大宽度
  COMPRESS_MAX_WIDTH: 1920,
  // 前端压缩后质量
  COMPRESS_QUALITY: 0.85,
};

/** 营养素单位与名称映射 */
export const NUTRIENT_LABELS: Record<string, { name: string; unit: string }> = {
  calories: { name: '热量', unit: 'kcal' },
  protein_g: { name: '蛋白质', unit: 'g' },
  fat_g: { name: '脂肪', unit: 'g' },
  carb_g: { name: '碳水', unit: 'g' },
  fiber_g: { name: '膳食纤维', unit: 'g' },
  cholesterol_mg: { name: '胆固醇', unit: 'mg' },
  sodium_mg: { name: '钠', unit: 'mg' },
  potassium_mg: { name: '钾', unit: 'mg' },
  calcium_mg: { name: '钙', unit: 'mg' },
  iron_mg: { name: '铁', unit: 'mg' },
  vitamin_a_ug: { name: '维生素A', unit: 'μg' },
  vitamin_c_mg: { name: '维生素C', unit: 'mg' },
  vitamin_d_ug: { name: '维生素D', unit: 'μg' },
  vitamin_e_mg: { name: '维生素E', unit: 'mg' },
  vitamin_b12_ug: { name: '维生素B12', unit: 'μg' },
};

/** 营养素每日推荐摄入量参考值 */
export const NUTRIENT_DRI: Record<string, number> = {
  fiber_g: 25,
  cholesterol_mg: 300,
  sodium_mg: 2000,
  potassium_mg: 2000,
  calcium_mg: 800,
  iron_mg: 15,
  vitamin_a_ug: 800,
  vitamin_c_mg: 100,
  vitamin_d_ug: 10,
  vitamin_e_mg: 14,
  vitamin_b12_ug: 2.4,
};

/**
 * 常见食物营养数据库（每100g含量）
 * 用于手动添加食物时快速选择
 */
export const COMMON_FOODS: Omit<FoodItem, 'estimated_weight_g'>[] = [
  // 主食类
  { food_name: '白米饭', calories: 116, protein_g: 2.6, fat_g: 0.3, carb_g: 25.9, fiber_g: 0.3, cholesterol_mg: 0, sodium_mg: 2, potassium_mg: 30, calcium_mg: 7, iron_mg: 1.1, vitamin_a_ug: 0, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 0, vitamin_b12_ug: 0 },
  { food_name: '糙米饭', calories: 123, protein_g: 2.6, fat_g: 0.9, carb_g: 25.6, fiber_g: 1.7, cholesterol_mg: 0, sodium_mg: 2, potassium_mg: 103, calcium_mg: 4, iron_mg: 1.4, vitamin_a_ug: 0, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 0.4, vitamin_b12_ug: 0 },
  { food_name: '全麦面包', calories: 250, protein_g: 13, fat_g: 3.6, carb_g: 41, fiber_g: 7, cholesterol_mg: 0, sodium_mg: 400, potassium_mg: 250, calcium_mg: 30, iron_mg: 2.5, vitamin_a_ug: 0, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 0.5, vitamin_b12_ug: 0 },
  { food_name: '白面包', calories: 265, protein_g: 9, fat_g: 3.2, carb_g: 49, fiber_g: 2.7, cholesterol_mg: 0, sodium_mg: 450, potassium_mg: 120, calcium_mg: 25, iron_mg: 2, vitamin_a_ug: 0, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 0.3, vitamin_b12_ug: 0 },
  { food_name: '燕麦片', calories: 389, protein_g: 16.9, fat_g: 6.9, carb_g: 66.3, fiber_g: 10.6, cholesterol_mg: 0, sodium_mg: 2, potassium_mg: 429, calcium_mg: 54, iron_mg: 4.7, vitamin_a_ug: 0, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 0.6, vitamin_b12_ug: 0 },
  { food_name: '红薯', calories: 99, protein_g: 1.1, fat_g: 0.2, carb_g: 24.7, fiber_g: 3, cholesterol_mg: 0, sodium_mg: 8, potassium_mg: 130, calcium_mg: 23, iron_mg: 0.5, vitamin_a_ug: 750, vitamin_c_mg: 26, vitamin_d_ug: 0, vitamin_e_mg: 0.3, vitamin_b12_ug: 0 },
  { food_name: '玉米', calories: 112, protein_g: 4, fat_g: 1.2, carb_g: 22.8, fiber_g: 2.9, cholesterol_mg: 0, sodium_mg: 1, potassium_mg: 238, calcium_mg: 0, iron_mg: 1.1, vitamin_a_ug: 63, vitamin_c_mg: 16, vitamin_d_ug: 0, vitamin_e_mg: 0.4, vitamin_b12_ug: 0 },
  // 肉蛋奶类
  { food_name: '鸡胸肉', calories: 133, protein_g: 19.4, fat_g: 5, carb_g: 2.5, fiber_g: 0, cholesterol_mg: 82, sodium_mg: 64, potassium_mg: 275, calcium_mg: 9, iron_mg: 1.4, vitamin_a_ug: 16, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 0.2, vitamin_b12_ug: 0.3 },
  { food_name: '瘦牛肉', calories: 125, protein_g: 20.2, fat_g: 4.2, carb_g: 1.2, fiber_g: 0, cholesterol_mg: 58, sodium_mg: 57, potassium_mg: 284, calcium_mg: 11, iron_mg: 2.8, vitamin_a_ug: 3, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 0.3, vitamin_b12_ug: 1.5 },
  { food_name: '猪里脊', calories: 155, protein_g: 20.2, fat_g: 7.9, carb_g: 0.7, fiber_g: 0, cholesterol_mg: 55, sodium_mg: 45, potassium_mg: 317, calcium_mg: 6, iron_mg: 1.5, vitamin_a_ug: 5, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 0.3, vitamin_b12_ug: 0.5 },
  { food_name: '三文鱼', calories: 139, protein_g: 17.2, fat_g: 7.8, carb_g: 0, fiber_g: 0, cholesterol_mg: 54, sodium_mg: 59, potassium_mg: 363, calcium_mg: 13, iron_mg: 0.3, vitamin_a_ug: 50, vitamin_c_mg: 0, vitamin_d_ug: 11, vitamin_e_mg: 1.1, vitamin_b12_ug: 3.2 },
  { food_name: '虾', calories: 93, protein_g: 18.6, fat_g: 0.8, carb_g: 2.8, fiber_g: 0, cholesterol_mg: 193, sodium_mg: 138, potassium_mg: 246, calcium_mg: 62, iron_mg: 1.5, vitamin_a_ug: 12, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 0.6, vitamin_b12_ug: 1.1 },
  { food_name: '鸡蛋', calories: 143, protein_g: 12.8, fat_g: 9.9, carb_g: 1.5, fiber_g: 0, cholesterol_mg: 585, sodium_mg: 131, potassium_mg: 121, calcium_mg: 44, iron_mg: 2.3, vitamin_a_ug: 234, vitamin_c_mg: 0, vitamin_d_ug: 2, vitamin_e_mg: 1.8, vitamin_b12_ug: 0.9 },
  { food_name: '牛奶', calories: 54, protein_g: 3, fat_g: 3.2, carb_g: 3.4, fiber_g: 0, cholesterol_mg: 15, sodium_mg: 37, potassium_mg: 109, calcium_mg: 104, iron_mg: 0.1, vitamin_a_ug: 24, vitamin_c_mg: 1, vitamin_d_ug: 0.5, vitamin_e_mg: 0.1, vitamin_b12_ug: 0.4 },
  { food_name: '酸奶', calories: 72, protein_g: 2.5, fat_g: 2.7, carb_g: 9.3, fiber_g: 0, cholesterol_mg: 15, sodium_mg: 39, potassium_mg: 118, calcium_mg: 118, iron_mg: 0.1, vitamin_a_ug: 26, vitamin_c_mg: 1, vitamin_d_ug: 0, vitamin_e_mg: 0.1, vitamin_b12_ug: 0.3 },
  // 豆制品
  { food_name: '豆腐', calories: 81, protein_g: 8.1, fat_g: 3.7, carb_g: 4.2, fiber_g: 0.4, cholesterol_mg: 0, sodium_mg: 7, potassium_mg: 125, calcium_mg: 164, iron_mg: 1.9, vitamin_a_ug: 0, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 2.7, vitamin_b12_ug: 0 },
  { food_name: '豆浆', calories: 54, protein_g: 3, fat_g: 1.8, carb_g: 5.6, fiber_g: 0.3, cholesterol_mg: 0, sodium_mg: 3, potassium_mg: 110, calcium_mg: 10, iron_mg: 0.5, vitamin_a_ug: 0, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 1.2, vitamin_b12_ug: 0 },
  // 蔬菜类
  { food_name: '西兰花', calories: 36, protein_g: 4.1, fat_g: 0.6, carb_g: 4.3, fiber_g: 1.6, cholesterol_mg: 0, sodium_mg: 18, potassium_mg: 179, calcium_mg: 67, iron_mg: 1.1, vitamin_a_ug: 120, vitamin_c_mg: 56, vitamin_d_ug: 0, vitamin_e_mg: 0.9, vitamin_b12_ug: 0 },
  { food_name: '菠菜', calories: 24, protein_g: 2.6, fat_g: 0.3, carb_g: 4.5, fiber_g: 1.7, cholesterol_mg: 0, sodium_mg: 85, potassium_mg: 311, calcium_mg: 66, iron_mg: 2.9, vitamin_a_ug: 487, vitamin_c_mg: 32, vitamin_d_ug: 0, vitamin_e_mg: 1.7, vitamin_b12_ug: 0 },
  { food_name: '生菜', calories: 15, protein_g: 1.4, fat_g: 0.2, carb_g: 2.1, fiber_g: 0.7, cholesterol_mg: 0, sodium_mg: 32, potassium_mg: 170, calcium_mg: 34, iron_mg: 0.9, vitamin_a_ug: 298, vitamin_c_mg: 13, vitamin_d_ug: 0, vitamin_e_mg: 0.8, vitamin_b12_ug: 0 },
  { food_name: '紫甘蓝', calories: 31, protein_g: 1.4, fat_g: 0.2, carb_g: 6.2, fiber_g: 1.6, cholesterol_mg: 0, sodium_mg: 27, potassium_mg: 177, calcium_mg: 42, iron_mg: 0.6, vitamin_a_ug: 15, vitamin_c_mg: 24, vitamin_d_ug: 0, vitamin_e_mg: 0.5, vitamin_b12_ug: 0 },
  { food_name: '黄瓜', calories: 16, protein_g: 0.8, fat_g: 0.2, carb_g: 2.9, fiber_g: 0.5, cholesterol_mg: 0, sodium_mg: 2, potassium_mg: 102, calcium_mg: 24, iron_mg: 0.5, vitamin_a_ug: 15, vitamin_c_mg: 9, vitamin_d_ug: 0, vitamin_e_mg: 0.5, vitamin_b12_ug: 0 },
  { food_name: '番茄', calories: 19, protein_g: 0.9, fat_g: 0.2, carb_g: 4, fiber_g: 0.5, cholesterol_mg: 0, sodium_mg: 9, potassium_mg: 163, calcium_mg: 10, iron_mg: 0.4, vitamin_a_ug: 92, vitamin_c_mg: 19, vitamin_d_ug: 0, vitamin_e_mg: 0.6, vitamin_b12_ug: 0 },
  { food_name: '胡萝卜', calories: 39, protein_g: 1, fat_g: 0.2, carb_g: 8.8, fiber_g: 1.1, cholesterol_mg: 0, sodium_mg: 56, potassium_mg: 119, calcium_mg: 32, iron_mg: 0.5, vitamin_a_ug: 841, vitamin_c_mg: 12, vitamin_d_ug: 0, vitamin_e_mg: 0.5, vitamin_b12_ug: 0 },
  { food_name: '彩椒', calories: 22, protein_g: 0.9, fat_g: 0.2, carb_g: 5.4, fiber_g: 1.4, cholesterol_mg: 0, sodium_mg: 2, potassium_mg: 142, calcium_mg: 10, iron_mg: 0.4, vitamin_a_ug: 18, vitamin_c_mg: 72, vitamin_d_ug: 0, vitamin_e_mg: 0.8, vitamin_b12_ug: 0 },
  // 水果类
  { food_name: '苹果', calories: 52, protein_g: 0.2, fat_g: 0.2, carb_g: 13.8, fiber_g: 2.4, cholesterol_mg: 0, sodium_mg: 1, potassium_mg: 107, calcium_mg: 4, iron_mg: 0.1, vitamin_a_ug: 3, vitamin_c_mg: 4, vitamin_d_ug: 0, vitamin_e_mg: 0.2, vitamin_b12_ug: 0 },
  { food_name: '香蕉', calories: 93, protein_g: 1.4, fat_g: 0.2, carb_g: 22, fiber_g: 1.2, cholesterol_mg: 0, sodium_mg: 1, potassium_mg: 256, calcium_mg: 7, iron_mg: 0.4, vitamin_a_ug: 10, vitamin_c_mg: 8, vitamin_d_ug: 0, vitamin_e_mg: 0.2, vitamin_b12_ug: 0 },
  { food_name: '橙子', calories: 48, protein_g: 0.8, fat_g: 0.2, carb_g: 11.1, fiber_g: 2.4, cholesterol_mg: 0, sodium_mg: 1, potassium_mg: 181, calcium_mg: 20, iron_mg: 0.2, vitamin_a_ug: 27, vitamin_c_mg: 53, vitamin_d_ug: 0, vitamin_e_mg: 0.3, vitamin_b12_ug: 0 },
  // 其他
  { food_name: '牛油果', calories: 161, protein_g: 2, fat_g: 15.3, carb_g: 7.4, fiber_g: 6.7, cholesterol_mg: 0, sodium_mg: 7, potassium_mg: 485, calcium_mg: 12, iron_mg: 0.6, vitamin_a_ug: 7, vitamin_c_mg: 10, vitamin_d_ug: 0, vitamin_e_mg: 2.1, vitamin_b12_ug: 0 },
  { food_name: '坚果（混合）', calories: 607, protein_g: 20, fat_g: 54, carb_g: 20, fiber_g: 10, cholesterol_mg: 0, sodium_mg: 30, potassium_mg: 600, calcium_mg: 200, iron_mg: 5, vitamin_a_ug: 0, vitamin_c_mg: 1, vitamin_d_ug: 0, vitamin_e_mg: 25, vitamin_b12_ug: 0 },
  { food_name: '橄榄油', calories: 884, protein_g: 0, fat_g: 100, carb_g: 0, fiber_g: 0, cholesterol_mg: 0, sodium_mg: 2, potassium_mg: 1, calcium_mg: 0, iron_mg: 0.3, vitamin_a_ug: 0, vitamin_c_mg: 0, vitamin_d_ug: 0, vitamin_e_mg: 14, vitamin_b12_ug: 0 },
];

/** 预设 AI 模型配置（用户可在设置页直接选择） */
export interface PresetAIModel {
  label: string;
  provider: string;
  apiUrl: string;
  modelName: string;
  isFree: boolean;
  isVision: boolean;
  description: string;
  tag?: string;
}

export const PRESET_AI_MODELS: PresetAIModel[] = [
  // 智谱免费视觉模型（推荐，用于拍照识餐）
  {
    label: '智谱 GLM-4.6V-Flash',
    provider: 'zhipu',
    apiUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    modelName: 'glm-4.6v-flash',
    isFree: true,
    isVision: true,
    description: '最新免费视觉模型，128K上下文，拍照识餐首选',
    tag: '推荐 · 免费',
  },
  {
    label: '智谱 GLM-4V-Flash',
    provider: 'zhipu',
    apiUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    modelName: 'glm-4v-flash',
    isFree: true,
    isVision: true,
    description: '经典免费视觉模型，图像理解能力',
    tag: '免费',
  },
  // 智谱付费模型
  {
    label: '智谱 GLM-4V-Plus',
    provider: 'zhipu',
    apiUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    modelName: 'glm-4v-plus',
    isFree: false,
    isVision: true,
    description: '高阶视觉模型，识别精度更高',
    tag: '付费',
  },
  {
    label: '智谱 GLM-4.7-Flash',
    provider: 'zhipu',
    apiUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    modelName: 'glm-4.7-flash',
    isFree: true,
    isVision: false,
    description: '最新免费文本模型，300亿参数MoE',
    tag: '免费',
  },
  {
    label: '智谱 GLM-4-Flash',
    provider: 'zhipu',
    apiUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    modelName: 'glm-4-flash',
    isFree: true,
    isVision: false,
    description: '经典免费文本模型，快速响应',
    tag: '免费',
  },
  // 其他厂商
  {
    label: '通义千问 Qwen-VL-Plus',
    provider: 'qwen',
    apiUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    modelName: 'qwen-vl-plus',
    isFree: false,
    isVision: true,
    description: '阿里视觉模型，新用户有免费额度',
    tag: '付费',
  },
  {
    label: '通义千问 Qwen-Plus',
    provider: 'qwen',
    apiUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    modelName: 'qwen-plus',
    isFree: false,
    isVision: false,
    description: '阿里文本模型，新用户有免费额度',
    tag: '付费',
  },
  {
    label: '月之暗面 Moonshot-v1-8k',
    provider: 'moonshot',
    apiUrl: 'https://api.moonshot.cn/v1/chat/completions',
    modelName: 'moonshot-v1-8k',
    isFree: false,
    isVision: false,
    description: 'Kimi 背后的模型，长文本能力强',
    tag: '付费',
  },
  {
    label: 'OpenAI GPT-4o-mini',
    provider: 'openai',
    apiUrl: 'https://api.openai.com/v1/chat/completions',
    modelName: 'gpt-4o-mini',
    isFree: false,
    isVision: true,
    description: 'OpenAI 小型多模态模型',
    tag: '付费',
  },
  {
    label: '自定义配置',
    provider: 'custom',
    apiUrl: '',
    modelName: '',
    isFree: false,
    isVision: false,
    description: '手动填写 API 地址和模型名称',
  },
];
