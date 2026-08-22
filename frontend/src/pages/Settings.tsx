/**
 * 设置页面 —— 用户配置自有 AI APIKey
 *
 * 安全规则：
 *   1. APIKey 仅存储在浏览器 LocalStorage（加密存储）
 *   2. 绝不上传后端、绝不存入数据库
 *   3. 全程前端本地加密使用
 *   4. 页面只显示 Key 的掩码，不回显完整 Key
 */
import { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Key,
  Eye,
  EyeOff,
  Shield,
  Check,
  Info,
  Sparkles,
  Image as ImageIcon,
  MessageSquare,
  Zap,
  Save,
  Trash2,
} from 'lucide-react';
import { saveAIConfig, loadAIConfig, clearAIConfig } from '../services/aiConfig';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { PRESET_AI_MODELS, type PresetAIModel } from '../utils/constants';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function Settings() {
  const [apiKey, setApiKey] = useState('');
  const [apiUrl, setApiUrl] = useState('');
  const [modelName, setModelName] = useState('');
  const [selectedPreset, setSelectedPreset] = useState(0); // 默认选中第一个（推荐的免费视觉模型）
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'vision' | 'text'>('all');

  // 加载已有配置
  useEffect(() => {
    const config = loadAIConfig();
    if (config && config.apiKey) {
      setApiKey(config.apiKey);
      setApiUrl(config.apiUrl);
      setModelName(config.modelName);
      setConfigured(true);

      // 匹配预设
      const presetIdx = PRESET_AI_MODELS.findIndex(
        (p) => p.apiUrl === config.apiUrl && p.modelName === config.modelName
      );
      if (presetIdx >= 0) {
        setSelectedPreset(presetIdx);
      } else {
        // 自定义
        setSelectedPreset(PRESET_AI_MODELS.length - 1);
      }
    } else {
      // 未配置时，默认选中第一个推荐模型
      handlePresetSelect(0);
    }
  }, []);

  // 选择预设模型
  const handlePresetSelect = (idx: number) => {
    const preset = PRESET_AI_MODELS[idx];
    setSelectedPreset(idx);
    if (preset.provider !== 'custom') {
      if (preset.apiUrl) setApiUrl(preset.apiUrl);
      if (preset.modelName) setModelName(preset.modelName);
    }
  };

  const handleSave = () => {
    if (!apiKey.trim()) {
      toast.error('请输入 API Key');
      return;
    }
    if (!apiUrl.trim()) {
      toast.error('请输入 API 地址');
      return;
    }
    if (!modelName.trim()) {
      toast.error('请输入模型名称');
      return;
    }

    setSaving(true);
    try {
      saveAIConfig({
        apiKey: apiKey.trim(),
        apiUrl: apiUrl.trim(),
        modelName: modelName.trim(),
      });
      setConfigured(true);
      toast.success('AI 配置已保存（仅存储在本地浏览器）');
    } catch {
      toast.error('保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleClear = () => {
    if (!confirm('确定清除 AI 配置吗？清除后 AI 问答功能将不可用。')) return;
    clearAIConfig();
    setApiKey('');
    setApiUrl('');
    setModelName('');
    setSelectedPreset(0);
    setConfigured(false);
    toast.success('AI 配置已清除');
  };

  // 筛选后的模型列表
  const filteredModels = PRESET_AI_MODELS.filter((m) => {
    if (m.provider === 'custom') return true; // 自定义始终显示
    if (filterType === 'vision') return m.isVision;
    if (filterType === 'text') return !m.isVision;
    return true;
  });

  // 获取筛选后索引到原索引的映射
  const getOriginalIndex = (filteredIdx: number): number => {
    const model = filteredModels[filteredIdx];
    return PRESET_AI_MODELS.findIndex((m) => m.modelName === model.modelName && m.apiUrl === model.apiUrl);
  };

  const selectedModel = PRESET_AI_MODELS[selectedPreset];
  const isCustom = selectedModel?.provider === 'custom';

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      {/* 标题 */}
      <div>
        <h1 className="text-2xl font-bold text-dark-800 dark:text-white flex items-center gap-2">
          <SettingsIcon className="h-6 w-6 text-mint-500" />
          AI 配置
        </h1>
        <p className="text-sm text-dark-400 dark:text-dark-500 mt-1">
          选择模型并填入你的 API Key，配置后即可使用 AI 问答功能
        </p>
      </div>

      {/* 安全说明 */}
      <Card padding="md" className="bg-mint-50 dark:bg-mint-900/10 border-mint-200 dark:border-mint-800/50">
        <div className="flex items-start gap-3">
          <Shield className="h-5 w-5 text-mint-600 dark:text-mint-400 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-mint-700 dark:text-mint-300 mb-1">
              安全说明
            </h3>
            <ul className="text-xs text-mint-600 dark:text-mint-400 space-y-1">
              <li>API Key 仅存储在浏览器 LocalStorage，采用本地加密</li>
              <li>绝不上传后端服务器、绝不存入数据库</li>
              <li>每次 AI 调用时从本地读取，请求结束后不保留</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* 配置状态 */}
      <div className={clsx(
        'flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium',
        configured
          ? 'bg-mint-100 dark:bg-mint-900/30 text-mint-700 dark:text-mint-300'
          : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
      )}>
        {configured ? <Check className="h-4 w-4" /> : <Info className="h-4 w-4" />}
        {configured ? `已配置：${selectedModel?.label || modelName}` : '尚未配置 AI，请选择模型并填入 API Key'}
      </div>

      {/* 模型选择卡片 */}
      <Card padding="lg">
        <div className="space-y-4">
          {/* 筛选标签 */}
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-dark-800 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-mint-500" />
              选择模型
            </h2>
            <div className="flex gap-1">
              {[
                { key: 'all', label: '全部', icon: Sparkles },
                { key: 'vision', label: '视觉', icon: ImageIcon },
                { key: 'text', label: '文本', icon: MessageSquare },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setFilterType(tab.key as any)}
                  className={clsx(
                    'flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                    filterType === tab.key
                      ? 'bg-mint-500 text-white'
                      : 'bg-dark-100 dark:bg-dark-800 text-dark-500 dark:text-dark-400 hover:bg-dark-200 dark:hover:bg-dark-700'
                  )}
                >
                  <tab.icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 模型卡片列表 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredModels.map((model, filteredIdx) => {
              const originalIdx = getOriginalIndex(filteredIdx);
              const isSelected = selectedPreset === originalIdx;
              return (
                <button
                  key={model.modelName + model.provider}
                  type="button"
                  onClick={() => handlePresetSelect(originalIdx)}
                  className={clsx(
                    'relative p-4 rounded-2xl text-left transition-all border-2',
                    isSelected
                      ? 'bg-mint-50 dark:bg-mint-900/20 border-mint-400 dark:border-mint-600 shadow-lg shadow-mint-500/10'
                      : 'bg-dark-50 dark:bg-dark-850 border-transparent hover:border-dark-200 dark:hover:border-dark-700'
                  )}
                >
                  {/* 选中标记 */}
                  {isSelected && (
                    <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-mint-500 flex items-center justify-center">
                      <Check className="h-3 w-3 text-white" />
                    </div>
                  )}

                  {/* 标签 */}
                  {model.tag && (
                    <span className={clsx(
                      'inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mb-2',
                      model.isFree
                        ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400'
                        : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400'
                    )}>
                      {model.tag}
                    </span>
                  )}

                  {/* 模型名称 */}
                  <h3 className={clsx(
                    'font-bold text-sm mb-1 flex items-center gap-1.5',
                    isSelected
                      ? 'text-mint-700 dark:text-mint-300'
                      : 'text-dark-700 dark:text-dark-200'
                  )}>
                    {model.isVision && <ImageIcon className="h-3.5 w-3.5" />}
                    {!model.isVision && model.provider !== 'custom' && <MessageSquare className="h-3.5 w-3.5" />}
                    {model.label}
                  </h3>

                  {/* 描述 */}
                  <p className="text-xs text-dark-500 dark:text-dark-400 leading-relaxed">
                    {model.description}
                  </p>

                  {/* 模型名称预览 */}
                  {model.provider !== 'custom' && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-dark-400 dark:text-dark-500">
                      <Zap className="h-3 w-3" />
                      <code className="font-mono">{model.modelName}</code>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* API Key 输入 */}
      <Card padding="lg">
        <div className="space-y-4">
          <h2 className="text-base font-bold text-dark-800 dark:text-white flex items-center gap-2">
            <Key className="h-4 w-4 text-mint-500" />
            API Key
          </h2>

          <div>
            <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-2">
              你的 API Key
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="粘贴你的 API Key 到这里"
                className="input-base pr-11"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-600"
              >
                {showKey ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            <p className="text-xs text-dark-400 mt-1.5">
              填入从 {selectedModel?.provider === 'zhipu' ? '智谱开放平台 (bigmodel.cn)' :
                selectedModel?.provider === 'qwen' ? '阿里云百炼 (dashscope.aliyun.com)' :
                selectedModel?.provider === 'moonshot' ? '月之暗面 (platform.moonshot.cn)' :
                selectedModel?.provider === 'openai' ? 'OpenAI (platform.openai.com)' :
                '对应平台'} 获取的 API Key
            </p>
          </div>

          {/* 自定义时显示地址和模型输入 */}
          {isCustom && (
            <>
              <div>
                <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-2">
                  API 地址
                </label>
                <input
                  type="text"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://api.example.com/v1/chat/completions"
                  className="input-base"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-2">
                  模型名称
                </label>
                <input
                  type="text"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder="模型名称，如 gpt-4o-mini"
                  className="input-base"
                />
              </div>
            </>
          )}

          {/* 已选模型信息预览 */}
          {!isCustom && (
            <div className="p-3 rounded-xl bg-dark-50 dark:bg-dark-850 space-y-2">
              <p className="text-xs text-dark-500 dark:text-dark-400">已自动配置：</p>
              <div className="flex items-center justify-between text-xs">
                <span className="text-dark-400">API 地址</span>
                <code className="font-mono text-dark-600 dark:text-dark-300 text-right max-w-[60%] truncate">
                  {apiUrl}
                </code>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-dark-400">模型名称</span>
                <code className="font-mono text-dark-600 dark:text-dark-300">{modelName}</code>
              </div>
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex gap-3 pt-2">
            <Button
              onClick={handleSave}
              loading={saving}
              size="lg"
              className="flex-1"
            >
              <Save className="h-5 w-5" />
              保存配置
            </Button>
            {configured && (
              <Button
                variant="danger"
                size="lg"
                onClick={handleClear}
                className="px-4"
              >
                <Trash2 className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 获取 Key 指引 */}
      <Card padding="md">
        <h3 className="text-sm font-bold text-dark-700 dark:text-dark-200 mb-3">
          如何获取免费 API Key？
        </h3>
        <div className="space-y-3 text-xs text-dark-500 dark:text-dark-400">
          <div className="flex items-start gap-2">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold flex items-center justify-center">1</span>
            <p><span className="font-medium text-dark-700 dark:text-dark-200">智谱 AI（推荐）</span>：注册 bigmodel.cn，GLM-4.6V-Flash、GLM-4V-Flash、GLM-4.7-Flash 永久免费调用</p>
          </div>
          <div className="flex items-start gap-2">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold flex items-center justify-center">2</span>
            <p><span className="font-medium text-dark-700 dark:text-dark-200">通义千问</span>：注册 dashscope.aliyun.com，新用户赠送免费额度</p>
          </div>
          <div className="flex items-start gap-2">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold flex items-center justify-center">3</span>
            <p><span className="font-medium text-dark-700 dark:text-dark-200">月之暗面</span>：注册 platform.moonshot.cn，新用户赠送免费 Token</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
