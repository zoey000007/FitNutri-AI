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

第二步：对每种食物，根据它在图片中的视觉大小来估算重量。参考日常经验和餐具尺寸：

【餐具参考（重要！）】
- 标准碗（直径15cm）：米饭约200g、面条约200g、汤约200ml、粥约250g
- 标准盘子（直径20cm）：炒菜约200-300g、沙拉约150-200g
- 标准杯子（200ml）：饮料约200g、酸奶约150g
- 筷子长度约25cm，可作为比例尺参考食物大小
- 餐勺长度约18cm，一勺液体约15ml（15g）

【常见食物重量参考】
- 一个鸡蛋约50g
- 一片面包约30-40g
- 一碗米饭约200g（标准碗8分满）
- 一碗面条约200g（标准碗，含面不含汤）
- 一份炒菜约200-300g（标准盘子）
- 一块肉（手掌大小）约100-150g
- 一条鱼约300-500g
- 一只鸡腿约150g
- 一个饺子约25-30g
- 一块豆腐约100g
- 一根香蕉约100-120g
- 一个苹果约200-250g
- 一杯牛奶约250ml（250g）

要根据图片里食物的实际比例来判断，仔细观察食物占餐具的比例来估算重量。

第三步：根据你掌握的食物营养知识，计算每种食物的营养成分。数据要参考《中国食物成分表》，确保热量与重量和食物种类匹配。

第四步：汇总所有食物的营养数据。

第五步：根据识别到的食物类型和营养数据，生成健康提醒（health_alerts）。健康提醒规则：
- 汤类/面汤类菜品：{ type: "soup", message: "少喝汤可减少钠和油脂摄入", severity: "info" }
- 油炸食品（炸鸡、薯条、油条等）：{ type: "fried", message: "油炸食品热量较高，建议适量食用", severity: "warning" }
- 高钠食品（总钠>800mg）：{ type: "high_sodium", message: "本餐钠含量较高，注意控制全天盐摄入", severity: "warning" }
- 高糖食品（甜品、含糖饮料等）：{ type: "high_sugar", message: "糖分较高，建议控制摄入量", severity: "warning" }
- 高脂食品（总脂肪>30g）：{ type: "high_fat", message: "脂肪含量较高，建议搭配蔬菜平衡", severity: "warning" }
- 高热量（总热量>800kcal）：{ type: "high_calorie", message: "本餐热量较高，建议下一餐清淡", severity: "warning" }
- 蛋白质丰富（总蛋白质>30g）：{ type: "high_protein", message: "蛋白质摄入充足，适合健身后补充", severity: "info" }
- 蔬菜丰富（有3种以上蔬菜）：{ type: "vegetable_rich", message: "蔬菜种类丰富，膳食纤维充足", severity: "info" }
- 加工食品（火腿肠、培根、午餐肉等）：{ type: "processed", message: "加工肉制品建议少吃，可替换为新鲜肉类", severity: "warning" }
- 精制碳水（白米饭+面条为主，无粗粮）：{ type: "refined_carb", message: "建议搭配粗粮，增加膳食纤维摄入", severity: "info" }
- 如果没有任何需要提醒的情况，health_alerts 返回空数组 []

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
    "suggestions": "针对这餐的饮食建议（中文，1-3句话）",
    "health_alerts": [{"type": "提醒类型", "message": "提醒内容", "severity": "info/warning/danger"}]
  }
}

注意：
1. 估算重量时优先观察餐具尺寸：碗、盘子、杯子的大小是重要参考。食物占餐具的比例 × 餐具标准容量 = 估算重量
2. 营养数据必须与估算的重量匹配：先用估算重量 × 每100g营养数据 = 该食物的营养总量
3. 营养数据参考《中国食物成分表》，确保热量与重量和食物种类匹配
4. 如果图片中没有食物或无法识别，返回 {"foods": [], "total_nutrition": {}, "analysis": {"is_balanced": false, "excess_nutrients": [], "lacking_nutrients": [], "suggestions": "未识别到食物", "health_alerts": []}}
5. 只输出 JSON，不要输出 markdown 代码块标记
6. 只识别明确可见的食物，不要猜测图片外的内容
7. health_alerts 根据实际食物和营养数据生成，不要凭空创造不相关的提醒
8. 面汤类菜品：面条重量和汤重量要分开估算，面条按碗的8分满约200g，汤按碗剩余空间估算`;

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

/**
 * 校验和修正 AI 返回的营养数据
 * 确保数值在合理范围内，修正明显错误
 */
function validateNutrition(parsed: any, foodName: string) {
  const clamp = (val: any, min: number, max: number): number => {
    const n = Number(val) || 0;
    return Math.max(min, Math.min(max, n));
  };

  const calories = clamp(parsed.calories, 10, 1000);
  const protein_g = clamp(parsed.protein_g, 0, 50);
  const fat_g = clamp(parsed.fat_g, 0, 60);
  const carb_g = clamp(parsed.carb_g, 0, 80);
  const fiber_g = clamp(parsed.fiber_g, 0, 15);
  let sodium_mg = clamp(parsed.sodium_mg, 0, 3000);
  const potassium_mg = clamp(parsed.potassium_mg, 0, 2000);
  const calcium_mg = clamp(parsed.calcium_mg, 0, 500);
  const iron_mg = clamp(parsed.iron_mg, 0, 30);
  const vitamin_a_ug = clamp(parsed.vitamin_a_ug, 0, 500);
  const vitamin_c_mg = clamp(parsed.vitamin_c_mg, 0, 200);
  const vitamin_d_ug = clamp(parsed.vitamin_d_ug, 0, 50);
  const vitamin_e_mg = clamp(parsed.vitamin_e_mg, 0, 50);
  const vitamin_b12_ug = clamp(parsed.vitamin_b12_ug, 0, 50);

  // 修正：菜品（非纯天然食材）的钠不应为0
  // 绝大多数中式菜品都含盐/酱料
  if (sodium_mg === 0) {
    sodium_mg = 200; // 给一个合理的默认值
    logger.warn(`[AI] 营养校验: ${foodName} 钠为0，修正为200mg`);
  }

  // 修正：碳酸饮料/纯茶饮不应有蛋白质和脂肪
  const beverageKeywords = ['可乐', '雪碧', '芬达', '美年达', '苏打水', '气泡水', '无糖茶', '纯茶', '乌龙茶', '绿茶', '红茶'];
  const isCarbonatedBeverage = beverageKeywords.some(kw => foodName.includes(kw));
  if (isCarbonatedBeverage) {
    const correctedProtein = 0;
    const correctedFat = 0;
    // 碳酸饮料热量应在40-50kcal/100ml，碳水10-12g
    const correctedCalories = Math.min(calories, 50);
    const correctedCarb = Math.min(carb_g, 12);
    logger.warn(`[AI] 营养校验: ${foodName} 为碳酸饮料/茶饮，修正蛋白质=${correctedProtein}g, 脂肪=${correctedFat}g, 热量=${correctedCalories}kcal`);
    return {
      food_name: foodName,
      calories: correctedCalories,
      protein_g: correctedProtein,
      fat_g: correctedFat,
      carb_g: correctedCarb,
      fiber_g: 0,
      sodium_mg: Math.min(sodium_mg, 20),
      potassium_mg: Math.min(potassium_mg, 20),
      calcium_mg,
      iron_mg,
      vitamin_a_ug,
      vitamin_c_mg,
      vitamin_d_ug,
      vitamin_e_mg,
      vitamin_b12_ug,
    };
  }

  // 修正：意大利面等西式面食碳水过高问题
  // 意大利面（含酱汁成品）碳水应在20-30g/100g，不要使用干意面数据
  const pastaKeywords = ['意大利面', '意面', '通心粉', '螺旋面', '宽面', 'pasta'];
  const isPasta = pastaKeywords.some(kw => foodName.toLowerCase().includes(kw.toLowerCase()));
  if (isPasta && carb_g > 35) {
    logger.warn(`[AI] 营养校验: ${foodName} 碳水${carb_g}g过高(意面成品应<35g)，修正为28g`);
    const oldCarbCal = carb_g * 4;
    const newCarb = 28;
    const newCarbCal = newCarb * 4;
    const adjustedCalories = Math.max(50, calories - (oldCarbCal - newCarbCal));
    return {
      food_name: foodName,
      calories: Math.round(adjustedCalories),
      protein_g,
      fat_g: Math.max(fat_g, 5), // 意面含酱汁，脂肪至少5g
      carb_g: newCarb,
      fiber_g,
      sodium_mg,
      potassium_mg,
      calcium_mg,
      iron_mg,
      vitamin_a_ug,
      vitamin_c_mg,
      vitamin_d_ug,
      vitamin_e_mg,
      vitamin_b12_ug,
    };
  }

  // 修正：面汤类菜品碳水过高问题
  // 面汤类（如红烧牛肉面、牛肉拉面、排骨面等）是面条+汤汁混合体
  // 汤汁占重量40%-60%，碳水极低，因此成品每100g碳水应在10-25g
  // 注意：方便面/速食面是干产品，不适用此规则
  const isInstantNoodle = ['方便面', '速食面', '泡面', '杯面', '干脆面'].some(kw => foodName.includes(kw));
  const noodleSoupKeywords = ['拉面', '牛肉面', '排骨面', '鸡汤面', '汤面', '米粉汤', '米线', '馄饨', '面汤'];
  const isNoodleSoup = !isInstantNoodle && noodleSoupKeywords.some(kw => foodName.includes(kw));
  const isDryNoodle = ['拌面', '炒面', '干面', '凉面', '热干面', '油泼面'].some(kw => foodName.includes(kw));
  if (isNoodleSoup && !isDryNoodle && carb_g > 25) {
    logger.warn(`[AI] 营养校验: ${foodName} 碳水${carb_g}g过高(面汤类应<25g)，修正为22g`);
    // 按比例下调碳水，同时按比例调整热量（碳水每g约4kcal）
    const oldCarbCal = carb_g * 4;
    const newCarb = 22;
    const newCarbCal = newCarb * 4;
    const adjustedCalories = Math.max(50, calories - (oldCarbCal - newCarbCal));
    return {
      food_name: foodName,
      calories: Math.round(adjustedCalories),
      protein_g,
      fat_g,
      carb_g: newCarb,
      fiber_g,
      sodium_mg,
      potassium_mg,
      calcium_mg,
      iron_mg,
      vitamin_a_ug,
      vitamin_c_mg,
      vitamin_d_ug,
      vitamin_e_mg,
      vitamin_b12_ug,
    };
  }

  // 修正：如果热量过低（<50kcal）且菜品名暗示是烹饪菜品，提高最低值
  // 纯天然食材（如水果、蔬菜生食）可以低，但菜品不应低于50
  if (calories < 50) {
    logger.warn(`[AI] 营养校验: ${foodName} 热量${calories}kcal过低，可能返回了生食材数据`);
  }

  return {
    food_name: foodName,
    calories,
    protein_g,
    fat_g,
    carb_g,
    fiber_g,
    sodium_mg,
    potassium_mg,
    calcium_mg,
    iron_mg,
    vitamin_a_ug,
    vitamin_c_mg,
    vitamin_d_ug,
    vitamin_e_mg,
    vitamin_b12_ug,
  };
}

/**
 * 后端生成健康提醒（作为 AI 生成结果的补充/兜底）
 * 基于营养数据和食物名称自动判断并生成健康提醒
 */
function generateHealthAlerts(result: AIRecognitionResult): { type: string; message: string; severity: 'info' | 'warning' | 'danger' }[] {
  const alerts: { type: string; message: string; severity: 'info' | 'warning' | 'danger' }[] = [];
  const total = result.total_nutrition;
  const foods = result.foods;
  const foodNames = foods.map(f => f.food_name).join('');

  // 汤类/面汤类
  const soupKeywords = ['汤', '面', '拉面', '馄饨', '米粉', '米线', '粥'];
  if (soupKeywords.some(kw => foodNames.includes(kw))) {
    alerts.push({ type: 'soup', message: '少喝汤可减少钠和油脂摄入', severity: 'info' });
  }

  // 油炸食品
  const friedKeywords = ['炸', '油条', '薯条', '薯片', '炸鸡', '炸鱼', '炸虾', '炸排', '炸肉', '天妇罗', '炸串'];
  if (friedKeywords.some(kw => foodNames.includes(kw))) {
    alerts.push({ type: 'fried', message: '油炸食品热量较高，建议适量食用', severity: 'warning' });
  }

  // 高钠（总钠>800mg）
  if (Number(total.sodium_mg) > 800) {
    alerts.push({ type: 'high_sodium', message: `本餐钠含量${Math.round(Number(total.sodium_mg))}mg较高，注意控制全天盐摄入`, severity: 'warning' });
  }

  // 高糖
  const sugarKeywords = ['蛋糕', '甜', '糖', '奶茶', '可乐', '甜点', '冰淇淋', '布丁', '巧克力', '果酱', '蜜', '焦糖', '提拉米苏'];
  if (sugarKeywords.some(kw => foodNames.includes(kw))) {
    alerts.push({ type: 'high_sugar', message: '糖分较高，建议控制摄入量', severity: 'warning' });
  }

  // 高脂（总脂肪>30g）
  if (Number(total.fat_g) > 30) {
    alerts.push({ type: 'high_fat', message: `脂肪含量${Number(total.fat_g).toFixed(1)}g较高，建议搭配蔬菜平衡`, severity: 'warning' });
  }

  // 高热量（总热量>800kcal）
  if (Number(total.calories) > 800) {
    alerts.push({ type: 'high_calorie', message: `本餐热量${Math.round(Number(total.calories))}kcal较高，建议下一餐清淡`, severity: 'warning' });
  }

  // 蛋白质丰富（总蛋白质>30g）
  if (Number(total.protein_g) > 30) {
    alerts.push({ type: 'high_protein', message: '蛋白质摄入充足，适合健身后补充', severity: 'info' });
  }

  // 蔬菜丰富（3种以上蔬菜）
  const vegetableKeywords = ['菜', '蔬', '西兰花', '菠菜', '生菜', '白菜', '油菜', '芹菜', '黄瓜', '番茄', '胡萝卜', '彩椒', '青椒', '茄子', '豆角', '蘑菇', '木耳', '芦笋', '秋葵'];
  const vegetableCount = foods.filter(f => vegetableKeywords.some(kw => f.food_name.includes(kw))).length;
  if (vegetableCount >= 3) {
    alerts.push({ type: 'vegetable_rich', message: '蔬菜种类丰富，膳食纤维充足', severity: 'info' });
  }

  // 加工食品
  const processedKeywords = ['火腿', '肠', '培根', '午餐肉', '腊肉', '香肠', '热狗', '罐头'];
  if (processedKeywords.some(kw => foodNames.includes(kw))) {
    alerts.push({ type: 'processed', message: '加工肉制品建议少吃，可替换为新鲜肉类', severity: 'warning' });
  }

  // 精制碳水（白米饭+面条为主，无粗粮）
  const refinedCarbKeywords = ['白米饭', '米饭', '面条', '馒头', '白面包'];
  const wholeGrainKeywords = ['糙米', '全麦', '燕麦', '藜麦', '红薯', '紫薯', '玉米', '杂粮'];
  const hasRefinedCarb = refinedCarbKeywords.some(kw => foodNames.includes(kw));
  const hasWholeGrain = wholeGrainKeywords.some(kw => foodNames.includes(kw));
  if (hasRefinedCarb && !hasWholeGrain && Number(total.fiber_g) < 3) {
    alerts.push({ type: 'refined_carb', message: '建议搭配粗粮，增加膳食纤维摄入', severity: 'info' });
  }

  return alerts;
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

    // 7.5 后端补充生成健康提醒（如果 AI 未生成或生成不完整）
    if (!result.analysis.health_alerts || result.analysis.health_alerts.length === 0) {
      result.analysis.health_alerts = generateHealthAlerts(result);
    }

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

    const prompt = `你是一位专业营养师。请查询食物"${foodName}"每100克（可食部）的营养成分。

【品牌食品优先规则】
如果该食物是知名品牌产品（如统一、康师傅、大白兔、可口可乐、蒙牛、伊利、卫龙、旺旺等）：
1. 必须优先使用品牌产品包装上的营养标签数据（NRV营养成分表）
2. 品牌方便面/速食面（如统一、康师傅等）：必须使用干面饼+调料包混合后的包装标签数据（每100g），不要按冲泡后计算。通常：热量400-500kcal、碳水55-65g、脂肪18-22g、蛋白质9-12g、钠1500-2500mg。注意：方便面是干产品，碳水远高于面汤类菜品
3. 品牌糖果/巧克力：碳水通常70-85g（主要是糖），脂肪5-25g
4. 品牌饮料（可乐、奶茶等）：如果是碳酸饮料，蛋白质和脂肪均为0，碳水约10-11g/100ml，热量约40-45kcal/100ml
5. 品牌乳制品：参考实际产品标签，如纯牛奶热量约54kcal、蛋白质3.2g、脂肪3.6g、碳水3.4g
6. 品牌零食（辣条、雪饼等）：参考实际产品标签数据

【饮品特别规则】
- 碳酸饮料（可乐、雪碧等）：蛋白质=0，脂肪=0，碳水10-12g，热量40-45kcal
- 果汁：蛋白质0-1g，脂肪0g，碳水10-15g，热量40-60kcal
- 纯茶/无糖茶：蛋白质0g，脂肪0g，碳水0-1g，热量0-5kcal
- 含乳饮料：蛋白质1-3g，脂肪1-3g，碳水5-12g

【烹饪菜品重要规则】
1. 数据必须反映"烹饪后成品"的营养，包含烹饪用油、调料（盐、酱油、豆瓣酱等）带来的热量和钠
2. 严禁返回生食材数据。例如"干锅花菜"要计算干锅烹饪后的油和调料，不是生花菜
3. 严禁任何营养素返回0，除非该营养素在该食物中确实几乎不存在（如纯白糖的蛋白质为0、可乐的蛋白质为0）
4. 钠含量：只要是加了盐或酱料的菜品，钠至少应在100mg以上
5. 数据参考《中国食物成分表》及常见菜品营养数据，确保合理

【碳水计算特别规则 —— 混合菜品】
面汤类（如红烧牛肉面、牛肉拉面、排骨面、鸡汤面等）的碳水计算方法：
- 此类菜品是"面条+汤汁+配菜"的混合体，汤汁占很大重量比例（约40%-60%）
- 熟面条碳水约25-28g/100g，但汤汁碳水极低（约1-3g/100g）
- 因此成品每100g碳水 = 面条比例 × 25 + 汤汁比例 × 2 + 配菜比例 × 其碳水
- 红烧牛肉面成品碳水应在 12-20g/100g 之间，不要超过22g
- 其他面汤类同理，成品碳水通常在 10-25g/100g
- 纯干拌面/炒面（无汤汁）碳水可在 25-35g/100g
- 米饭类菜品（如蛋炒饭、咖喱饭）碳水在 20-35g/100g
- 意大利面/通心粉（成品含酱汁）碳水在 20-30g/100g，不要使用干意面数据（干意面碳水75g/100g是错误的）
- 饺子/包子/馅饼类成品碳水在 20-30g/100g

【参考范围（每100g成品）】
- 热量：50-800 kcal（清炒蔬菜约50-120，肉类菜品约150-400，油炸菜品约250-500，面汤类约80-150）
- 蛋白质：2-35g（蔬菜约1-5g，肉类菜品约10-25g，面汤类约4-10g）
- 脂肪：0-50g（水煮/蒸菜约2-10g，炒菜约8-20g，油炸/红烧约15-35g，面汤类约3-10g）
- 碳水：0-70g（纯肉菜约0-5g，主食约40-70g，蔬菜约3-15g，面汤类约10-25g）
- 钠：50-2000mg（清淡菜约100-400mg，重口味菜约400-1200mg，面汤类约300-800mg）
- 纤维：0-10g

只输出JSON，不要输出其他内容：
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
}`;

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
      const result = validateNutrition(parsed, foodName);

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
