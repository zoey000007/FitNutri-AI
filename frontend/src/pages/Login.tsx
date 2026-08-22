/**
 * 登录/注册页面
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Mail, Lock, User as UserIcon } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { Sun, Moon } from 'lucide-react';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

export default function Login() {
  const navigate = useNavigate();
  const { login, register, loading } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();

  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isLogin) {
        await login(username, password);
        toast.success('登录成功');
        navigate('/');
      } else {
        await register(username, password, email || undefined);
        toast.success('注册成功，欢迎使用 FitNutri-AI');
        navigate('/profile');
      }
    } catch {
      // 错误已由拦截器处理
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-50 dark:bg-dark-950 p-4 relative">
      {/* 主题切换按钮 */}
      <button
        onClick={toggleTheme}
        className="absolute top-6 right-6 p-2.5 rounded-xl bg-white dark:bg-dark-900 border border-dark-100 dark:border-dark-800 text-dark-500 dark:text-dark-400 hover:scale-105 transition-transform"
      >
        {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
      </button>

      {/* 背景装饰 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-mint-400/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-mint-500/5 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-2xl bg-gradient-mint items-center justify-center mb-4 shadow-lg shadow-mint-500/20">
            <Activity className="h-8 w-8 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-3xl font-bold text-dark-800 dark:text-white">
            FitNutri<span className="text-mint-500">-AI</span>
          </h1>
          <p className="mt-2 text-sm text-dark-400 dark:text-dark-500">
            智能营养膳食分析系统
          </p>
        </div>

        {/* 表单卡片 */}
        <div className="card p-7 animate-scale-in">
          {/* 切换登录/注册 */}
          <div className="flex gap-1 p-1 bg-dark-100 dark:bg-dark-800 rounded-xl mb-6">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                isLogin
                  ? 'bg-white dark:bg-dark-900 text-mint-600 dark:text-mint-400 shadow-sm'
                  : 'text-dark-400'
              }`}
            >
              登录
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                !isLogin
                  ? 'bg-white dark:bg-dark-900 text-mint-600 dark:text-mint-400 shadow-sm'
                  : 'text-dark-400'
              }`}
            >
              注册
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 用户名 */}
            <div>
              <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-1.5">
                用户名
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-dark-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入用户名"
                  className="input-base pl-11"
                  required
                  minLength={2}
                />
              </div>
            </div>

            {/* 邮箱（仅注册） */}
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-1.5">
                  邮箱（选填）
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-dark-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="input-base pl-11"
                  />
                </div>
              </div>
            )}

            {/* 密码 */}
            <div>
              <label className="block text-sm font-medium text-dark-600 dark:text-dark-300 mb-1.5">
                密码
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-dark-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  className="input-base pl-11"
                  required
                  minLength={6}
                />
              </div>
            </div>

            {/* 提交按钮 */}
            <Button
              type="submit"
              loading={loading}
              className="w-full"
              size="lg"
            >
              {isLogin ? '登录' : '注册'}
            </Button>
          </form>

          {/* 切换提示 */}
          <p className="mt-5 text-center text-sm text-dark-400">
            {isLogin ? '还没有账号？' : '已有账号？'}
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="ml-1 text-mint-600 dark:text-mint-400 font-medium hover:underline"
            >
              {isLogin ? '去注册' : '去登录'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
