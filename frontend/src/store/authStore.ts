/**
 * 认证状态管理 —— 登录/注册/登出/用户信息
 * Token 持久化到 LocalStorage
 */
import { create } from 'zustand';
import { authApi } from '../services/api';
import { STORAGE_KEYS } from '../utils/constants';
import type { User } from '../types';

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, email?: string) => Promise<void>;
  logout: () => void;
  fetchUser: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: localStorage.getItem(STORAGE_KEYS.TOKEN),
  user: null,
  isAuthenticated: !!localStorage.getItem(STORAGE_KEYS.TOKEN),
  loading: false,
  error: null,

  login: async (username: string, password: string) => {
    set({ loading: true, error: null });
    try {
      const data = await authApi.login(username, password) as unknown as { token: string; user: User };
      localStorage.setItem(STORAGE_KEYS.TOKEN, data.token);
      set({
        token: data.token,
        user: data.user,
        isAuthenticated: true,
        loading: false,
      });
    } catch (err: any) {
      set({ loading: false, error: err.message || '登录失败' });
      throw err;
    }
  },

  register: async (username: string, password: string, email?: string) => {
    set({ loading: true, error: null });
    try {
      const data = await authApi.register(username, password, email) as unknown as { token: string; user: User };
      localStorage.setItem(STORAGE_KEYS.TOKEN, data.token);
      set({
        token: data.token,
        user: data.user,
        isAuthenticated: true,
        loading: false,
      });
    } catch (err: any) {
      set({ loading: false, error: err.message || '注册失败' });
      throw err;
    }
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    set({ token: null, user: null, isAuthenticated: false });
  },

  fetchUser: async () => {
    if (!get().token) return;
    try {
      const user = await authApi.getMe() as unknown as User;
      set({ user });
    } catch (err: any) {
      // Token 失效，清除登录状态
      get().logout();
    }
  },

  clearError: () => set({ error: null }),
}));
