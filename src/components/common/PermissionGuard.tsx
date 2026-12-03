import React from 'react';
import { Result, Button } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

interface PermissionGuardProps {
  roles?: string | string[];
  permissions?: string | string[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
  showForbiddenPage?: boolean;
}

export const PermissionGuard: React.FC<PermissionGuardProps> = ({
  roles,
  permissions,
  children,
  fallback = null,
  showForbiddenPage = false,
}) => {
  const { hasRole, hasPermission } = useAuth();
  const navigate = useNavigate();

  const roleOk = roles ? hasRole(roles) : true;
  const permOk = permissions ? hasPermission(permissions) : true;

  if (roleOk && permOk) {
    return <>{children}</>;
  }

  if (showForbiddenPage) {
    return (
      <Result
        status="403"
        title="403 - Không có quyền truy cập"
        subTitle="Tài khoản của bạn không được cấp quyền thực hiện chức năng này."
        extra={
          <Button type="primary" onClick={() => navigate('/')}>
            Về trang chủ
          </Button>
        }
      />
    );
  }

  return <>{fallback}</>;
};

export default PermissionGuard;
