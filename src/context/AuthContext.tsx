import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { UserResponse, LoginRequest, LoginData } from '@/types/auth.types';
import { authService } from '@/services/api/auth.service';

interface AuthContextType {
  user: UserResponse | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (credentials: LoginRequest) => Promise<LoginData>;
  verifyMfa: (email: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  hasRole: (roles: string | string[]) => boolean;
  hasPermission: (permissions: string | string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserResponse | null>(() => authService.getCurrentUser());
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      if (authService.isAuthenticated()) {
        try {
          const profile = await authService.getProfile();
          setUser(profile);
          localStorage.setItem('userInfo', JSON.stringify(profile));
        } catch (error) {
          console.warn('Failed to fetch profile on init, using cached user:', error);
          setUser(authService.getCurrentUser());
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (credentials: LoginRequest): Promise<LoginData> => {
    const data = await authService.login(credentials);
    if (!data.mfa_required && data.access_token && data.refresh_token && data.user) {
      localStorage.setItem('accessToken', data.access_token);
      localStorage.setItem('refreshToken', data.refresh_token);
      localStorage.setItem('userInfo', JSON.stringify(data.user));
      setUser(data.user);
    }
    return data;
  };

  const verifyMfa = async (email: string, code: string) => {
    const data = await authService.verifyTwoFactorCode(email, code);
    if (data.access_token && data.refresh_token && data.user) {
      localStorage.setItem('accessToken', data.access_token);
      localStorage.setItem('refreshToken', data.refresh_token);
      localStorage.setItem('userInfo', JSON.stringify(data.user));
      setUser(data.user);
    }
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  const refreshProfile = async () => {
    try {
      const profile = await authService.getProfile();
      setUser(profile);
      localStorage.setItem('userInfo', JSON.stringify(profile));
    } catch (error) {
      console.error('Refresh profile error:', error);
    }
  };

  const hasRole = (roles: string | string[]): boolean => {
    if (!user?.roleName) return false;
    const userRoles = user.roleName.split(',').map((r) => r.trim().toUpperCase());
    if (userRoles.includes('ADMIN') || userRoles.includes('SYSADMIN')) return true;
    const required = Array.isArray(roles) ? roles : [roles];
    return required.some((role) => userRoles.includes(role.trim().toUpperCase()));
  };

  const hasPermission = (permissions: string | string[]): boolean => {
    if (!user) return false;
    if (hasRole(['ADMIN', 'SYSADMIN'])) return true;
    if (!user.permissions) return false;
    const userPerms = user.permissions.split(',').map((p) => p.trim().toLowerCase());
    const required = Array.isArray(permissions) ? permissions : [permissions];
    return required.some((perm) => userPerms.includes(perm.trim().toLowerCase()));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user && authService.isAuthenticated(),
        loading,
        login,
        verifyMfa,
        logout,
        refreshProfile,
        hasRole,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
