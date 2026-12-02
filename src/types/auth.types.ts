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
  createdAt: string;
  roleName?: string;
  permissions?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ApiResponse<T = any> {
  status: number;
  message: string;
  data?: T;
  timestamp?: string;
  error?: string;
  path?: string;
}

export interface LoginData {
  user?: UserResponse;
  access_token?: string;
  refresh_token?: string;
  mfa_required?: boolean;
  email?: string;
}
