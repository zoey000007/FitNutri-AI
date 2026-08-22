/**
 * 应用根组件 —— 路由配置
 */
import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import MealAnalysis from './pages/MealAnalysis';
import Profile from './pages/Profile';
import AIChat from './pages/AIChat';
import Settings from './pages/Settings';
import History from './pages/History';
import Login from './pages/Login';
import { useAuthStore } from './store/authStore';

export default function App() {
  const { token, fetchUser } = useAuthStore();

  // 应用启动时如果有 Token 则获取用户信息
  useEffect(() => {
    if (token) {
      fetchUser();
    }
  }, [token]);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/recognize" element={<MealAnalysis />} />
        <Route path="/history" element={<History />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/chat" element={<AIChat />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      {/* 不需要布局的页面 */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Login />} />
    </Routes>
  );
}
