import axiosClient from './axiosClient';
import type { ApiResponse } from '@/types/auth.types';

export interface UserCreatePayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  title?: string;
  address?: string;
  roleName: string;
}

export interface UserUpdatePayload {
  firstName: string;
  lastName: string;
  phone?: string;
  title?: string;
  address?: string;
  bio?: string;
  roleName: string;
}

export interface UserResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  address?: string;
  phone?: string;
  title?: string;
  bio?: string;
  imageUrl?: string;
  enabled: boolean;
  isNotLocked: boolean;
  isUsingMfa: boolean;
  createdAt?: string;
  roleName?: string;
  permissions?: string;
}

export interface RoleResponse {
  id: number;
  name: string;
  description?: string;
}

export interface PermissionItem {
  id: string;
  action: string;
  resource: string;
  description: string;
}

export interface ModuleGroup {
  module: string;
  permissions: PermissionItem[];
}

export interface PermissionMatrixData {
  groups: ModuleGroup[];
  rolePermissions: Record<string, Record<string, boolean>>;
}

export const userService = {
  async getUsers(): Promise<UserResponse[]> {
    const response = await axiosClient.get<ApiResponse<UserResponse[]>>('/api/v1/users');
    return response.data.data || [];
  },

  async getUserById(id: number | string): Promise<UserResponse> {
    const response = await axiosClient.get<ApiResponse<UserResponse>>(`/api/v1/users/${id}`);
    const user = response.data.data;
    if (!user) throw new Error('Không tìm thấy thông tin người dùng');
    return user;
  },

  async createUser(payload: UserCreatePayload): Promise<UserResponse> {
    const response = await axiosClient.post<ApiResponse<UserResponse>>('/api/v1/users', payload);
    const user = response.data.data;
    if (!user) throw new Error(response.data.message);
    return user;
  },

  async updateUser(id: number | string, payload: UserUpdatePayload): Promise<UserResponse> {
    const response = await axiosClient.put<ApiResponse<UserResponse>>(`/api/v1/users/${id}`, payload);
    const user = response.data.data;
    if (!user) throw new Error(response.data.message);
    return user;
  },

  async toggleUserStatus(id: number | string): Promise<UserResponse> {
    const response = await axiosClient.patch<ApiResponse<UserResponse>>(`/api/v1/users/${id}/toggle-status`);
    const user = response.data.data;
    if (!user) throw new Error(response.data.message);
    return user;
  },

  async deleteUser(id: number | string): Promise<void> {
    await axiosClient.delete<ApiResponse<void>>(`/api/v1/users/${id}`);
  },

  async getRoles(): Promise<RoleResponse[]> {
    const response = await axiosClient.get<ApiResponse<RoleResponse[]>>('/api/v1/roles');
    return response.data.data || [];
  },

  async getPermissionMatrix(): Promise<PermissionMatrixData> {
    const response = await axiosClient.get<ApiResponse<PermissionMatrixData>>('/api/v1/roles/permissions-matrix');
    return response.data.data || { groups: [], rolePermissions: {} };
  },

  async updatePermissionMatrix(rolePermissions: Record<string, Record<string, boolean>>): Promise<void> {
    await axiosClient.put<ApiResponse<void>>('/api/v1/roles/permissions-matrix', { rolePermissions });
  },

  async uploadAvatar(file: File): Promise<UserResponse> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosClient.post<ApiResponse<UserResponse>>(
      '/api/v1/users/me/avatar',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    const user = response.data.data;
    if (!user) throw new Error(response.data.message || 'Tải ảnh đại diện thất bại');
    return user;
  }
};

export default userService;
