import axiosClient from './axiosClient';
import type { ApiResponse, LoginData, LoginRequest, RegisterRequest, UserResponse } from '@/types/auth.types';

export interface SetInitialPasswordPayload {
  key: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ResetPasswordPayload {
  key: string;
  newPassword: string;
  confirmPassword: string;
}

export const authService = {
  async login(body: LoginRequest): Promise<LoginData> {
    const response = await axiosClient.post<ApiResponse<LoginData>>('/auth/login', body);
    const data = response.data.data;
    if (!data) {
      throw new Error(response.data.message || 'Đăng nhập thất bại');
    }
    return data;
  },

  async verifyTwoFactorCode(email: string, code: string): Promise<LoginData> {
    const response = await axiosClient.post<ApiResponse<LoginData>>('/auth/verify/code', { email, code });
    const data = response.data.data;
    if (!data) {
      throw new Error(response.data.message || 'Mã xác thực không chính xác');
    }
    return data;
  },

  async setInitialPassword(body: SetInitialPasswordPayload): Promise<UserResponse> {
    const response = await axiosClient.post<ApiResponse<UserResponse>>('/auth/set-password', body);
    const user = response.data.data;
    if (!user) {
      throw new Error(response.data.message || 'Thiết lập mật khẩu thất bại');
    }
    return user;
  },

  async forgotPassword(email: string): Promise<void> {
    await axiosClient.post<ApiResponse<void>>('/auth/forgot-password', { email });
  },

  async resetPassword(body: ResetPasswordPayload): Promise<void> {
    await axiosClient.post<ApiResponse<void>>('/auth/reset-password', body);
  },

  async register(body: RegisterRequest): Promise<UserResponse> {
    const response = await axiosClient.post<ApiResponse<UserResponse>>('/auth/register', body);
    const user = response.data.data;
    if (!user) {
      throw new Error(response.data.message || 'Registration failed');
    }
    return user;
  },

  async getProfile(): Promise<UserResponse> {
    const response = await axiosClient.get<ApiResponse<UserResponse>>('/auth/profile');
    const user = response.data.data;
    if (!user) {
      throw new Error(response.data.message || 'Profile fetch failed');
    }
    return user;
  },

  async updatePassword(body: { currentPassword: string; newPassword: string; confirmNewPassword: string }): Promise<void> {
    await axiosClient.patch('/auth/update-password', body);
  },

  async toggleMfa(): Promise<UserResponse> {
    const response = await axiosClient.patch<ApiResponse<UserResponse>>('/auth/togglemfa');
    const user = response.data.data;
    if (user) {
      localStorage.setItem('userInfo', JSON.stringify(user));
    }
    return user as UserResponse;
  },

  async getUserEvents(): Promise<any[]> {
    const response = await axiosClient.get<ApiResponse<any[]>>('/auth/events');
    return response.data.data || [];
  },

  async refreshToken(refreshToken: string): Promise<LoginData> {
    const response = await axiosClient.post<ApiResponse<LoginData>>('/auth/refresh-token', { refreshToken });
    const data = response.data.data;
    if (!data) {
      throw new Error('Refresh token failed');
    }
    return data;
  },

  async logout(): Promise<void> {
    try {
      await axiosClient.post('/auth/logout');
    } catch (error) {
      console.warn('Backend logout call failed or token already invalid:', error);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('userInfo');
    }
  },

  getCurrentUser(): UserResponse | null {
    const stored = localStorage.getItem('userInfo');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return null;
      }
    }
    return null;
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem('accessToken');
  },
};
