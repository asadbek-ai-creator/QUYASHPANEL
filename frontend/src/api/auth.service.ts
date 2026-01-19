import { api } from './mockClient';
import type { LoginCredentials, LoginResponse, MeResponse, User } from '../types/auth';

export const authService = {
  async login(credentials: LoginCredentials): Promise<{ user: User; accessToken: string; refreshToken: string }> {
    const response = await api.post<LoginResponse>('/auth/login', credentials);

    if (!response.data.success) {
      throw new Error('Login failed');
    }

    return {
      user: response.data.data.user,
      accessToken: response.data.data.accessToken,
      refreshToken: response.data.data.refreshToken,
    };
  },

  async getCurrentUser(): Promise<User> {
    const response = await api.get<MeResponse>('/auth/me');

    if (!response.data.success) {
      throw new Error('Failed to get current user');
    }

    return response.data.data;
  },

  async refreshToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    const response = await api.post<{
      success: boolean;
      data: { accessToken: string; refreshToken: string };
    }>('/auth/refresh', { refreshToken });

    if (!response.data.success) {
      throw new Error('Token refresh failed');
    }

    return response.data.data;
  },
};
