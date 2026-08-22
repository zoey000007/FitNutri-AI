/**
 * 主布局组件 —— 导航栏 + 内容区 + 底部
 * 响应式：移动端底部 Tab 栏，PC 端顶部导航
 */
import { useState, useEffect } from 'react';
import { NavLink, useNavigate, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Camera,
  User,
  MessageCircle,
  Settings,
  History,
  Sun,
  Moon,
  LogOut,
  Activity,
} from 'lucide-react';
import { useThemeStore } from '../store/themeStore';
import { useAuthStore } from '../store/authStore';
import clsx from 'clsx';

// 导航项配置
const navItems = [
  { to: '/', label: '仪表盘', icon: LayoutDashboard },
  { to: '/recognize', label: '拍照识餐', icon: Camera },
  { to: '/history', label: '历史记录', icon: History },
  { to: '/profile', label: '健身档案', icon: User },
  { to: '/chat', label: '饮食顾问', icon: MessageCircle },
  { to: '/settings', label: '设置', icon: Settings },
];

export default function Layout() {
  const { theme, toggleTheme } = useThemeStore();
  const { isAuthenticated, user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // 路由变化时关闭移动端菜单
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // 未登录跳转登录页
  useEffect(() => {
    if (!isAuthenticated && location.pathname !== '/login' && location.pathname !== '/register') {
      navigate('/login');
    }
  }, [isAuthenticated, location.pathname, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // 未登录页面（登录/注册）不显示布局
  if (location.pathname === '/login' || location.pathname === '/register') {
    return <Outlet />;
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-dark-50 dark:bg-dark-950 flex flex-col">
      {/* ===== 顶部导航栏 ===== */}
      <header className="sticky top-0 z-40 glass border-b border-dark-100 dark:border-dark-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-mint flex items-center justify-center">
                <Activity className="h-5 w-5 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <h1 className="text-lg font-bold text-dark-800 dark:text-white">
                  FitNutri<span className="text-mint-500">-AI</span>
                </h1>
              </div>
            </div>

            {/* PC 端导航 */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                      isActive
                        ? 'bg-mint-100 text-mint-700 dark:bg-mint-900/30 dark:text-mint-300'
                        : 'text-dark-500 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-800'
                    )
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {/* 右侧操作 */}
            <div className="flex items-center gap-2">
              {/* 主题切换 */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg text-dark-500 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                title="切换主题"
              >
                {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
              </button>

              {/* 用户信息 + 登出 */}
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-dark-100 dark:border-dark-800">
                <span className="text-sm text-dark-600 dark:text-dark-300 font-medium">
                  {user?.username || '用户'}
                </span>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
                  title="退出登录"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>

              {/* 移动端菜单按钮 */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-lg text-dark-500 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-800"
              >
                <div className="space-y-1">
                  <div className={clsx('w-5 h-0.5 bg-current transition-transform', mobileMenuOpen && 'rotate-45 translate-y-1.5')} />
                  <div className={clsx('w-5 h-0.5 bg-current transition-opacity', mobileMenuOpen && 'opacity-0')} />
                  <div className={clsx('w-5 h-0.5 bg-current transition-transform', mobileMenuOpen && '-rotate-45 -translate-y-1.5')} />
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* 移动端下拉菜单 */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-dark-100 dark:border-dark-800 bg-white dark:bg-dark-900 animate-slide-down">
            <div className="px-4 py-3 space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                      isActive
                        ? 'bg-mint-100 text-mint-700 dark:bg-mint-900/30 dark:text-mint-300'
                        : 'text-dark-600 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-800'
                    )
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-dark-600 dark:text-dark-300 hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                退出登录
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* ===== 主内容区 ===== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-6">
        <Outlet />
      </main>

      {/* ===== 移动端底部 Tab 栏 ===== */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass border-t border-dark-100 dark:border-dark-800">
        <div className="flex items-center justify-around h-16">
          {navItems.slice(0, 5).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                clsx(
                  'flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-colors',
                  isActive
                    ? 'text-mint-600 dark:text-mint-400'
                    : 'text-dark-400 dark:text-dark-500'
                )
              }
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
