/**
 * AI 服务层 —— VLM 食物图片识别 + 大模型饮食问答
 *
 * 核心能力：
 *   1. recognizeFood(imageBuffer) —— 调用 VLM 视觉模型识别食物
 *   2. chatWithAI(request) —— 代理用户自有 APIKey 进行饮食问答
 *
 * 生产级保障：
 *   - 指数退避重试（最多 MAX_RETRIES 次）
 *   - 识别结果缓存（避免相同图片重复请求 AI）
 *   - 超时控制与优雅降级
 *   - 结构化 JSON 输出（严格格式约束）
 *   - 完整日志记录
 */
import axios from 'axios';
import crypto from 'crypto';
import config from '../config';
import logger from '../utils/logger';
import cache from '../utils/cache';
import { AppError } from '../utils/AppError';
import type { AIRecognitionResult, AIChatRequest } from '../types';

/**
 * VLM 食物识别系统提示词
 * 约束 AI 输出严格的结构化 JSON 格式
 */
const FOOD_RECOGNITION_SYSTEM_PROMPT = `你是一位专业的营养分析师和食物识别专家。请像专业营养师一样，仔细观察图片，逐一分析每种食物。

【分析步骤（请认真执行）】
第一步：观察图片，列出所有能看到的食物。注意混合食物要拆开看，比如酸奶上面撒了麦片就要分别识别，沙拉要看出里面有哪些蔬菜。

第二步：对每种食物，根据它在图片中的视觉大小来估算重量。参考日常经验：
- 一个鸡蛋大概50g
- 一片面包大概30-40g
- 一碗酸奶大概150g
- 一份蔬菜大概100-150g
- 一块肉大概100g
要根据图片里食物的实际比例来判断，不要一律填50g或100g。

第三步：根据你掌握的食物营养知识，计算每种食物的营养成分。数据要参考《中国食物成分表》，确保热量与重量和食物种类匹配。

第四步：汇总所有食物的营养数据。

请严格按照以下 JSON 格式输出，不要输出任何其他内容：

{
  "foods": [
    {
      "food_name": "食物名称（中文）",
      "estimated_weight_g": 估算重量（克，数字）,
      "calories": 热量（kcal，数字）,
      "protein_g": 蛋白质（克，数字）,
      "fat_g": 脂肪（克，数字）,
      "carb_g": 碳水化合物（克，数字）,
      "fiber_g": 膳食纤维（克，数字）,
      "sodium_mg": 钠（毫克，数字）,
      "potassium_mg": 钾（毫克，数字）,
      "calcium_mg": 钙（毫克，数字）,
      "iron_mg": 铁（毫克，数字）,
      "vitamin_a_ug": 维生素A（微克，数字）,
      "vitamin_c_mg": 维生素C（毫克，数字）,
      "vitamin_d_ug": 维生素D（微克，数字）,
      "vitamin_e_mg": 维生素E（毫克，数字）,
      "vitamin_b12_ug": 维生素B12（微克，数字）
    }
  ],
  "total_nutrition": {
    "calories": 总热量,
    "protein_g": 总蛋白质,
    "fat_g": 总脂肪,
    "carb_g": 总碳水,
    "fiber_g": 总纤维,
    "sodium_mg": 总钠,
    "potassium_mg": 总钾,
    "calcium_mg": 总钙,
    "iron_mg": 总铁,
    "vitamin_a_ug": 总维生素A,
    "vitamin_c_mg": 总维生素C,
    "vitamin_d_ug": 总维生素D,
    "vitamin_e_mg": 总维生素E,
    "vitamin_b12_ug": 总维生素B12
  },
  "analysis": {
    "is_balanced": 营养是否均衡（布尔值）,
    "excess_nutrients": ["超标营养素列表"],
    "lacking_nutrients": ["缺乏营养素列表"],
    "suggestions": "针对这餐的饮食建议（中文，1-3句话）"
  }
}

注意：
1. 根据图片中食物的实际大小估算重量，不要一律填50g或100g
2. 营养数据参考《中国食物成分表》，确保热量与重量和食物种类匹配
3. 如果图片中没有食物或无法识别，返回 {"foods": [], "total_nutrition": {}, "analysis": {"is_balanced": false, "excess_nutrients": [], "lacking_nutrients": [], "suggestions": "未识别到食物"}}
4. 只输出 JSON，不要输出 markdown 代码块标记
5. 只识别明确可见的食物，不要猜测图片外的内容`;

/**
 * 饮食问答系统提示词
 * 约束 AI 作为专业健身营养顾问，基于用户当日饮食数据个性化答疑
 */
const DIET_CHAT_SYSTEM_PROMPT = `你是用户的私人饮食顾问。请以亲切专业的口吻，基于用户提供的当日饮食记录、营养数据和健身目标，给出个性化的饮食建议。

注意事项：
1. 以"你的私人饮食顾问"自称，回答亲切自然
2. 回答必须基于用户当日实际的饮食数据，不要泛泛而谈
3. 如果用户已摄入的营养超标，明确指出需要规避的食物
4. 如果用户营养不足，推荐具体的补充食材和菜品
5. 回答简洁专业，控制在 200 字以内
6. 使用中文回答`;

/**
 * 指数退避重试工具函数
 * @param fn 异步操作函数
 * @param maxRetries 最大重试次数
 * @param retryDelay 初始重试延迟（毫秒）
 */
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number,
  retryDelay: number
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;

      // 4xx 错误（除 429 外）不需要重试
      if (err.response && err.response.status >= 400 && err.response.status < 500 && err.response.status !== 429) {
        logger.warn(`[AI] 请求失败(${err.response.status})，不重试: ${err.message}`);
        throw err;
      }

      if (attempt < maxRetries - 1) {
        // 指数退避：delay * 2^attempt + 随机抖动
        const delay = retryDelay * Math.pow(2, attempt) + Math.random() * 500;
        logger.warn(`[AI] 请求失败，第 ${attempt + 1} 次重试（等待 ${Math.round(delay)}ms）: ${err.message}`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('AI 请求失败');
}

/**
 * 解析 AI 返回的 JSON（兼容可能包含 markdown 代码块的情况）
 */
function parseAIJson(rawContent: string): any {
  let content = rawContent.trim();

  // 去除可能的 markdown 代码块标记
  if (content.startsWith('```')) {
    content = content.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  }

  try {
    return JSON.parse(content);
  } catch (err) {
    // 尝试提取 JSON 部分
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('AI 返回内容无法解析为 JSON');
  }
}

export const aiService = {
  /**
   * VLM 食物图片识别
   *
   * 流程：
   *   1. 计算图片 hash，检查缓存是否已有识别结果
   *   2. 将图片转为 base64，构建 VLM 请求
   *   3. 指数退避重试调用 AI API
   *   4. 解析结构化 JSON 响应
   *   5. 缓存结果（30 分钟）
   *   6. 返回结构化营养数据
   *
   * @param imageBuffer 图片 Buffer
   * @returns AI 识别结果（结构化 JSON）
   */
  async recognizeFood(imageBuffer: Buffer): Promise<AIRecognitionResult> {
    // 0. 检查 API Key 是否已配置
    if (!config.ai.vlmApiKey) {
      logger.warn('[AI] VLM API Key 未配置，无法进行食物识别');
      throw new AppError(
        'AI 识别服务未配置（缺少 API Key），请在后端 .env 文件中设置 AI_VLM_API_KEY',
        503
      );
    }

    // 1. 计算图片 hash 作为缓存键
    const imageHash = crypto.createHash('md5').update(imageBuffer).digest('hex');
    const cacheKey = `ai:food:${imageHash}`;

    // 2. 检查缓存
    const cached = await cache.get<AIRecognitionResult>(cacheKey);
    if (cached) {
      logger.info(`[AI] 食物识别命中缓存 hash=${imageHash.substring(0, 8)}`);
      return cached;
    }

    // 3. 转为 base64
    const base64Image = imageBuffer.toString('base64');
    const mimeType = 'image/jpeg'; // sharp 处理后统一为 jpeg

    // 4. 构建 VLM 请求体（兼容 OpenAI / 智谱 GLM-4V / 通义千问 VL 等格式）
    const requestBody = {
      model: config.ai.vlmModel,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: FOOD_RECOGNITION_SYSTEM_PROMPT,
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`,
              },
            },
          ],
        },
      ],
      temperature: 0.1,  // 低温度保证输出稳定
      max_tokens: 2048,
    };

    // 5. 带重试的 AI 请求
    const response = await withRetry(
      async () => {
        return axios.post(config.ai.vlmApiUrl, requestBody, {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.ai.vlmApiKey}`,
          },
          timeout: config.ai.requestTimeout,
        });
      },
      config.ai.maxRetries,
      config.ai.retryDelay
    );

    // 6. 提取 AI 响应文本
    const rawContent = response.data?.choices?.[0]?.message?.content;
    if (!rawContent) {
      throw new Error('AI 返回内容为空');
    }

    // 7. 解析结构化 JSON
    const parsed = parseAIJson(rawContent);

    // 确保结构完整
    const result: AIRecognitionResult = {
      foods: parsed.foods || [],
      total_nutrition: parsed.total_nutrition || {},
      analysis: parsed.analysis || {
        is_balanced: false,
        excess_nutrients: [],
        lacking_nutrients: [],
        suggestions: '',
      },
    };

    // 8. 缓存结果（30 分钟）
    await cache.set(cacheKey, result, 1800);
    logger.info(`[AI] 食物识别成功 foods=${result.foods.length} cache_key=${imageHash.substring(0, 8)}`);

    return result;
  },

  /**
   * AI 查询食物营养数据（用于校准时手动添加食物）
   *
   * 用户在校准模式输入任意食物名称，后端调用 VLM 获取该食物每100g的营养数据
   * 结果缓存 24 小时，避免重复请求
   *
   * @param foodName 食物名称
   * @returns 单个食物的营养数据（每100g）
   */
  async searchFoodNutrition(foodName: string): Promise<{
    food_name: string;
    calories: number;
    protein_g: number;
    fat_g: number;
    carb_g: number;
    fiber_g: number;
    sodium_mg: number;
    potassium_mg: number;
    calcium_mg: number;
    iron_mg: number;
    vitamin_a_ug: number;
    vitamin_c_mg: number;
    vitamin_d_ug: number;
    vitamin_e_mg: number;
    vitamin_b12_ug: number;
  }> {
    if (!config.ai.vlmApiKey) {
      throw new AppError('AI 服务未配置，无法查询食物营养', 503);
    }

    const cacheKey = `ai:food_nutrition:${foodName}`;
    const cached = await cache.get<any>(cacheKey);
    if (cached) {
      logger.info(`[AI] 食物营养查询命中缓存: ${foodName}`);
      return cached;
    }

    const prompt = `请查询食物"${foodName}"每100克可食部的营养成分。

严格参考《中国食物成分表》标准数据，确保数据准确一致。只输出 JSON：
{
  "food_name": "${foodName}",
  "calories": 热量kcal,
  "protein_g": 蛋白质g,
  "fat_g": 脂肪g,
  "carb_g": 碳水g,
  "fiber_g": 纤维g,
  "sodium_mg": 钠mg,
  "potassium_mg": 钾mg,
  "calcium_mg": 钙mg,
  "iron_mg": 铁mg,
  "vitamin_a_ug": 维生素A μg,
  "vitamin_c_mg": 维生素C mg,
  "vitamin_d_ug": 维生素D μg,
  "vitamin_e_mg": 维生素E mg,
  "vitamin_b12_ug": 维生素B12 μg
}
只输出JSON，不要输出其他内容。`;

    const requestBody = {
      model: config.ai.vlmModel,
      messages: [
        { role: 'user', content: prompt },
      ],
      temperature: 0.1,
      max_tokens: 1024,
    };

    try {
      const response = await withRetry(
        async () => {
          return axios.post(config.ai.vlmApiUrl, requestBody, {
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${config.ai.vlmApiKey}`,
            },
            timeout: config.ai.requestTimeout,
          });
        },
        config.ai.maxRetries,
        config.ai.retryDelay
      );

      const rawContent = response.data?.choices?.[0]?.message?.content;
      if (!rawContent) {
        throw new Error('AI 返回内容为空');
      }

      const parsed = parseAIJson(rawContent);
      const result = {
        food_name: foodName,
        calories: Number(parsed.calories) || 0,
        protein_g: Number(parsed.protein_g) || 0,
        fat_g: Number(parsed.fat_g) || 0,
        carb_g: Number(parsed.carb_g) || 0,
        fiber_g: Number(parsed.fiber_g) || 0,
    sodium_mg: Number(parsed.sodium_mg) || 0,
        potassium_mg: Number(parsed.potassium_mg) || 0,
        calcium_mg: Number(parsed.calcium_mg) || 0,
        iron_mg: Number(parsed.iron_mg) || 0,
        vitamin_a_ug: Number(parsed.vitamin_a_ug) || 0,
        vitamin_c_mg: Number(parsed.vitamin_c_mg) || 0,
        vitamin_d_ug: Number(parsed.vitamin_d_ug) || 0,
        vitamin_e_mg: Number(parsed.vitamin_e_mg) || 0,
        vitamin_b12_ug: Number(parsed.vitamin_b12_ug) || 0,
      };

      await cache.set(cacheKey, result, 86400);
      logger.info(`[AI] 食物营养查询成功: ${foodName} -> ${result.calories}kcal/100g`);

      return result;
    } catch (err: any) {
      logger.error(`[AI] 食物营养查询失败: ${foodName} - ${err.message}`);
      throw new AppError(`查询食物营养失败: ${err.message}`, 500);
    }
  },

  /**
   * 大模型饮食问答（用户自有 APIKey，后端代理转发）
   *
   * 安全说明：
   *   - 用户 APIKey 仅在本次请求中使用，不存储、不记录日志
   *   - 请求完成后 APIKey 立即从内存释放
   *   - 对话内容记录到数据库（不含 APIKey）
   *
   * @param request 包含 message、context、apiKey、apiUrl、modelName
   * @returns AI 回答文本
   */
  async chatWithAI(request: AIChatRequest): Promise<string> {
    const { message, context, apiKey, apiUrl, modelName } = request;

    // 构建上下文描述
    const contextText = [
      context.goal ? `用户健身目标：${context.goal}` : '',
      context.quota ? `每日营养配额：热量 ${context.quota.daily_calories}kcal，蛋白质 ${context.quota.daily_protein_g}g，脂肪 ${context.quota.daily_fat_g}g，碳水 ${context.quota.daily_carb_g}g` : '',
      context.dailySummary
        ? `今日已摄入：热量 ${context.dailySummary.total_calories}kcal，蛋白质 ${context.dailySummary.total_protein_g}g，脂肪 ${context.dailySummary.total_fat_g}g，碳水 ${context.dailySummary.total_carb_g}g`
        : '今日暂无饮食记录',
    ].filter(Boolean).join('\n');

    // 构建请求体（OpenAI 兼容格式）
    const requestBody = {
      model: modelName,
      messages: [
        {
          role: 'system',
          content: `${DIET_CHAT_SYSTEM_PROMPT}\n\n用户上下文信息：\n${contextText}`,
        },
        {
          role: 'user',
          content: message,
        },
      ],
      temperature: 0.7,
      max_tokens: 1024,
    };

    try {
      const response = await axios.post(apiUrl, requestBody, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        timeout: 30000,
      });

      const content = response.data?.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('AI 返回内容为空');
      }

      logger.info('[AI] 饮食问答成功（用户自有 APIKey）');
      return content;
    } catch (err: any) {
      // 不记录 APIKey
      if (err.response) {
        logger.error(`[AI] 饮食问答失败 status=${err.response.status} message=${err.response.data?.error?.message || err.message}`);
        throw new Error(`AI 请求失败: ${err.response.data?.error?.message || err.message}`);
      }
      logger.error(`[AI] 饮食问答异常: ${err.message}`);
      throw new Error(`AI 请求异常: ${err.message}`);
    }
  },
};

export default aiService;
