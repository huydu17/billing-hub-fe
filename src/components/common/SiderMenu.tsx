import React from 'react';
import { Menu } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  DashboardOutlined,
  TeamOutlined,
  ContactsOutlined,
  FileProtectOutlined,
  HistoryOutlined,
  FileTextOutlined,
  ProfileOutlined,
  DollarCircleOutlined,
  AccountBookOutlined,
  AppstoreOutlined,
  UsergroupAddOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  ControlOutlined
} from '@ant-design/icons';
import { useAuth } from '@/context/AuthContext';
import '@/layouts/layouts.css';

interface SiderMenuProps {
  onNavigate?: () => void;
}

export default function SiderMenu({ onNavigate }: SiderMenuProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, hasPermission } = useAuth();

  const roleName = (user?.roleName || '').toUpperCase();
  const isAdmin = roleName === 'ADMIN' || roleName === 'SYSADMIN' || roleName === 'ROLE_ADMIN';
  const isSale = roleName === 'SALE';
  const isAccountant = roleName === 'ACCOUNTANT';
  const isManager = roleName === 'MANAGER';

  const currentPath = location.pathname.startsWith('/') 
    ? location.pathname.substring(1) 
    : location.pathname;
    
  let selectedKey = currentPath || 'dashboard';
  if (currentPath.startsWith('billing/invoices/')) {
    selectedKey = 'billing/invoices';
  }

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate('/' + key);
    onNavigate?.();
  };

  // Xây dựng danh sách menu theo vai trò người dùng (RBAC chuẩn)
  const menuItems: any[] = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: 'Bảng điều khiển',
    },
    {
      key: 'crm',
      icon: <TeamOutlined />,
      label: 'Khách hàng',
      children: [
        {
          key: 'crm/customers',
          icon: <ContactsOutlined />,
          label: 'Quản lý khách hàng',
        },
        {
          key: 'crm/subscriptions',
          icon: <FileProtectOutlined />,
          label: 'Quản lý thuê bao',
        },
        // Kế toán không cần xem lịch sử tương tác chăm sóc khách hàng
        !isAccountant ? {
          key: 'crm/interactions',
          icon: <HistoryOutlined />,
          label: 'Lịch sử tương tác',
        } : null,
      ].filter(Boolean),
    },
    {
      key: 'billing',
      icon: <FileTextOutlined />,
      label: 'Tài chính & cước',
      children: [
        {
          key: 'billing/invoices',
          icon: <ProfileOutlined />,
          label: 'Quản lý hóa đơn',
        },
        // Sale không cần can thiệp xác nhận thanh toán tiền về
        !isSale ? {
          key: 'billing/payments',
          icon: <DollarCircleOutlined />,
          label: 'Quản lý thanh toán',
        } : null,
        {
          key: 'billing/debts',
          icon: <AccountBookOutlined />,
          label: 'Báo cáo công nợ',
        },
      ].filter(Boolean),
    },
    {
      key: 'catalog/services',
      icon: <AppstoreOutlined />,
      label: 'Quản lý dịch vụ',
    },
    // Khối menu Hệ thống: Hiển thị dựa trên quyền từ Backend (hoặc ADMIN / MANAGER)
    (isAdmin || isManager || hasPermission(['sys_audit', 'AUDIT:SYSTEM']) || hasPermission(['sys_setting', 'SETTING:SYSTEM'])) ? {
      key: 'system',
      icon: <SettingOutlined />,
      label: 'Hệ thống',
      children: [
        // Duy nhất ADMIN mới có quyền truy cập Nhân viên & Phân quyền
        isAdmin ? {
          key: 'system/users',
          icon: <UsergroupAddOutlined />,
          label: 'Nhân viên & phân quyền',
        } : null,
        (isAdmin || isManager || hasPermission(['sys_audit', 'AUDIT:SYSTEM'])) ? {
          key: 'system/audit-logs',
          icon: <SafetyCertificateOutlined />,
          label: 'Nhật ký hoạt động',
        } : null,
        (isAdmin || hasPermission(['sys_setting', 'SETTING:SYSTEM'])) ? {
          key: 'system/settings',
          icon: <ControlOutlined />,
          label: 'Cấu hình hệ thống',
        } : null,
      ].filter(Boolean),
    } : null,
  ].filter(Boolean);

  return (
    <div className="sider-wrapper">
      <div className="menu-content">
        <Menu
          selectedKeys={[selectedKey]}
          defaultOpenKeys={['crm', 'billing', 'system']}
          mode="inline"
          theme="light"
          className="sider-menu"
          onClick={handleMenuClick}
          items={menuItems}
        />
      </div>

      <div className="sider-footer">
        <div className="footer-divider"></div>
        <div className="footer-content">
          <span className="version-text">v1.2.4</span>
        </div>
      </div>
    </div>
  );
}
