/**
 * AI 饮食问答页面
 *
 * 特点：
 *   1. 用户自有 APIKey（从 LocalStorage 读取，加密存储）
 *   2. 携带当日饮食记录、营养数据、健身目标作为上下文
 *   3. 实现个性化饮食答疑，而非通用闲聊
 *   4. 对话历史持久化（后端存储对话内容，不含 APIKey）
 */
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageCircle,
  Send,
  Trash2,
  Bot,
  User as UserIcon,
  Settings as SettingsIcon,
} from 'lucide-react';
import { aiApi } from '../services/api';
import { hasAIConfig, loadAIConfig } from '../services/aiConfig';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import type { ChatMessage } from '../types';
import clsx from 'clsx';
import dayjs from 'dayjs';

export default function AIChat() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 滚动到底部
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 加载对话历史
  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const data = await aiApi.getHistory(20) as unknown as ChatMessage[];
      setMessages(data || []);
    } catch {
      // 静默失败
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    // 检查 AI 配置
    if (!hasAIConfig()) {
      navigate('/settings');
      return;
    }

    const config = loadAIConfig();
    if (!config) {
      navigate('/settings');
      return;
    }

    const userMessage: ChatMessage = {
      role: 'user',
      content: input.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await aiApi.chat(
        userMessage.content,
        config.apiKey,
        config.apiUrl,
        config.modelName
      ) as unknown as ChatMessage;
      setMessages((prev) => [...prev, response]);
    } catch (err: any) {
      // 添加错误消息
      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: `抱歉，AI 回答失败：${err.message || '请检查 API Key 配置'}`,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm('确定清空所有对话历史吗？')) return;
    try {
      await aiApi.clearHistory();
      setMessages([]);
    } catch {
      // 静默
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // 检查配置
  const configured = hasAIConfig();

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] md:h-[calc(100vh-7rem)] animate-fade-in">
      {/* 标题 */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-dark-800 dark:text-white flex items-center gap-2">
            <MessageCircle className="h-6 w-6 text-mint-500" />
            私人饮食顾问
          </h1>
          <p className="text-sm text-dark-400 dark:text-dark-500 mt-1">
            你的专属AI营养师，随时解答饮食疑问
          </p>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={handleClearHistory}>
            <Trash2 className="h-4 w-4" />
            清空
          </Button>
        )}
      </div>

      {/* 未配置提示 */}
      {!configured && (
        <Card padding="md" className="mb-4 bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SettingsIcon className="h-5 w-5 text-amber-500" />
              <p className="text-sm text-amber-700 dark:text-amber-300">
                请先在设置页配置 API Key
              </p>
            </div>
            <Button size="sm" onClick={() => navigate('/settings')}>
              去配置
            </Button>
          </div>
        </Card>
      )}

      {/* 对话区域 */}
      <div className="flex-1 card overflow-hidden flex flex-col">
        {/* 消息列表 */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {historyLoading ? (
            <div className="flex items-center justify-center h-full">
              <LoadingSpinner text="加载对话历史..." />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 rounded-2xl bg-mint-100 dark:bg-mint-900/30 flex items-center justify-center mb-4">
                <Bot className="h-8 w-8 text-mint-600 dark:text-mint-400" />
              </div>
              <h3 className="text-lg font-bold text-dark-700 dark:text-dark-200 mb-1">
                你好，我是你的私人饮食顾问
              </h3>
              <p className="text-sm text-dark-400 max-w-sm">
                我了解你今天的饮食记录和健身目标，可以为你提供个性化的营养建议，有什么想问的吗？
              </p>
              <div className="mt-6 flex flex-col gap-2 max-w-sm w-full">
                {[
                  { q: '今天还可以吃什么来补充蛋白质？', icon: 'protein' },
                  { q: '我的钠摄入是否超标？', icon: 'sodium' },
                  { q: '增肌期晚餐推荐什么？', icon: 'dinner' },
                  { q: '今天吃了多少热量？', icon: 'calories' },
                  { q: '推荐一个低脂加餐', icon: 'snack' },
                ].map((item) => (
                  <button
                    key={item.q}
                    onClick={() => setInput(item.q)}
                    className="text-left px-4 py-2.5 rounded-xl bg-dark-50 dark:bg-dark-850 hover:bg-mint-50 dark:hover:bg-mint-900/20 text-sm text-dark-600 dark:text-dark-300 transition-all hover:translate-x-1 flex items-center gap-2 group"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-mint-400 group-hover:bg-mint-500 transition-colors" />
                    {item.q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={clsx(
                  'flex gap-3',
                  msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                )}
              >
                {/* 头像 */}
                <div
                  className={clsx(
                    'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
                    msg.role === 'user'
                      ? 'bg-dark-200 dark:bg-dark-700'
                      : 'bg-mint-500'
                  )}
                >
                  {msg.role === 'user' ? (
                    <UserIcon className="h-4 w-4 text-dark-600 dark:text-dark-300" />
                  ) : (
                    <Bot className="h-4 w-4 text-white" />
                  )}
                </div>
                {/* 消息内容 */}
                <div
                  className={clsx(
                    'max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed',
                    msg.role === 'user'
                      ? 'bg-mint-500 text-white rounded-tr-sm'
                      : 'bg-dark-100 dark:bg-dark-800 text-dark-700 dark:text-dark-200 rounded-tl-sm'
                  )}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  {msg.created_at && (
                    <p className={clsx(
                      'text-[10px] mt-1.5',
                      msg.role === 'user' ? 'text-white/70' : 'text-dark-400'
                    )}>
                      {dayjs(msg.created_at).format('HH:mm')}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}

          {/* 加载中 */}
          {loading && (
            <div className="flex gap-3 flex-row">
              <div className="w-8 h-8 rounded-lg bg-mint-500 flex items-center justify-center flex-shrink-0">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div className="bg-dark-100 dark:bg-dark-800 rounded-2xl rounded-tl-sm px-4 py-4 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-mint-500 animate-typing-dot" style={{ animationDelay: '0s' }} />
                <span className="w-2 h-2 rounded-full bg-mint-500 animate-typing-dot" style={{ animationDelay: '0.2s' }} />
                <span className="w-2 h-2 rounded-full bg-mint-500 animate-typing-dot" style={{ animationDelay: '0.4s' }} />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 输入区域 */}
        <div className="border-t border-dark-100 dark:border-dark-800 p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入你的饮食问题..."
              disabled={loading}
              className="input-base flex-1"
            />
            <Button
              onClick={handleSend}
              loading={loading}
              disabled={!input.trim()}
              size="md"
              className="px-4"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
