/**
 * AI 配置本地管理 —— 用户自有 APIKey 的 LocalStorage 加密存储
 *
 * 安全规则（严格执行）：
 *   1. APIKey 仅存储在浏览器 LocalStorage，绝不上传后端
 *   2. 使用 Base64 + 简单 XOR 加密（非高强度加密，但防止明文存储）
 *   3. 每次调用 AI 接口时从 LocalStorage 解密读取，通过 HTTPS 请求体传递给后端代理
 *   4. 后端代理转发后不保留 APIKey
 */

// 简单 XOR 加密密钥（每个用户不同更安全，这里使用固定密钥演示）
const ENCRYPTION_KEY = 'fitnutri-ai-2024';

/** 简单加密：Base64 + XOR */
function encrypt(text: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ ENCRYPTION_KEY.charCodeAt(i % ENCRYPTION_KEY.length));
  }
  return btoa(unescape(encodeURIComponent(result)));
}

/** 简单解密：XOR + Base64 */
function decrypt(encrypted: string): string {
  try {
    const text = decodeURIComponent(escape(atob(encrypted)));
    let result = '';
    for (let i = 0; i < text.length; i++) {
      result += String.fromCharCode(text.charCodeAt(i) ^ ENCRYPTION_KEY.charCodeAt(i % ENCRYPTION_KEY.length));
    }
    return result;
  } catch {
    return '';
  }
}

export interface AIConfig {
  apiKey: string;
  apiUrl: string;
  modelName: string;
}

/** 保存 AI 配置到 LocalStorage（加密存储） */
export function saveAIConfig(config: AIConfig): void {
  const storage = {
    apiKey: encrypt(config.apiKey),
    apiUrl: config.apiUrl,
    modelName: config.modelName,
  };
  localStorage.setItem('fitnutri-ai-config', JSON.stringify(storage));
}

/** 从 LocalStorage 读取 AI 配置（解密） */
export function loadAIConfig(): AIConfig | null {
  const raw = localStorage.getItem('fitnutri-ai-config');
  if (!raw) return null;

  try {
    const storage = JSON.parse(raw);
    return {
      apiKey: decrypt(storage.apiKey),
      apiUrl: storage.apiUrl || '',
      modelName: storage.modelName || '',
    };
  } catch {
    return null;
  }
}

/** 清除 AI 配置 */
export function clearAIConfig(): void {
  localStorage.removeItem('fitnutri-ai-config');
}

/** 检查是否已配置 AI */
export function hasAIConfig(): boolean {
  const config = loadAIConfig();
  return !!(config && config.apiKey && config.apiUrl && config.modelName);
}
