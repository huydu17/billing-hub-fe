import React, { useState } from 'react';
import { Badge, Dropdown, Avatar, Input, message, List, Typography, Space } from 'antd';
import {
  BellOutlined,
  DownOutlined,
  UserOutlined,
  LogoutOutlined,
  SearchOutlined,
  CheckCircleOutlined,
  AlertOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import '@/layouts/layouts.css';

const { Text } = Typography;

export default function HeaderActions() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [searchValue, setSearchValue] = useState('');
  const [unreadCount, setUnreadCount] = useState(2);

  const notifications = [
    {
      id: 1,
      title: 'Quét cước Dunning Job',
      description: 'Đã hoàn thành tiến trình kiểm tra công nợ tự động lúc 00:00.',
      time: 'Hôm nay',
      icon: <CheckCircleOutlined style={{ color: '#52c41a' }} />
    },
    {
      id: 2,
      title: 'Cảnh báo nợ quá hạn',
      description: 'Hóa đơn quá hạn cần gửi thư nhắc nợ đối soát.',
      time: 'Hôm qua',
      icon: <AlertOutlined style={{ color: '#faad14' }} />
    },
    {
      id: 3,
      title: 'Cập nhật hệ thống v1.2.4',
      description: 'Phiên bản mới với tính năng phân quyền RBAC và kiểm toán tự động.',
      time: '2 ngày trước',
      icon: <InfoCircleOutlined style={{ color: '#1890ff' }} />
    }
  ];

  const handleProfile = () => {
    navigate('/system/profile');
  };

  const handleLogout = async () => {
    try {
      await logout();
      message.success('Đăng xuất thành công!');
    } catch {
      // ignore
    } finally {
      navigate('/login');
    }
  };

  const handleSearch = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (trimmed.toUpperCase().startsWith('INV') || !isNaN(Number(trimmed))) {
      navigate(`/billing/invoices?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate(`/crm/customers?search=${encodeURIComponent(trimmed)}`);
    }
    setSearchValue('');
  };

  const menuItems = [
    {
      key: 'profile',
      label: 'Hồ sơ cá nhân',
      icon: <UserOutlined />,
      onClick: handleProfile,
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      label: 'Đăng xuất',
      icon: <LogoutOutlined />,
      onClick: handleLogout,
      danger: true,
    },
  ];

  const notificationContent = (
    <div style={{ width: 320, padding: 8, background: '#fff', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #f0f0f0' }}>
        <strong>Thông báo hệ thống</strong>
        {unreadCount > 0 && (
          <a style={{ fontSize: 12 }} onClick={() => setUnreadCount(0)}>Đánh dấu đã đọc</a>
        )}
      </div>
      <List
        size="small"
        itemLayout="horizontal"
        dataSource={notifications}
        renderItem={item => (
          <List.Item style={{ padding: '8px 12px' }}>
            <List.Item.Meta
              avatar={item.icon}
              title={<span style={{ fontSize: 13, fontWeight: 600 }}>{item.title}</span>}
              description={
                <div>
                  <div style={{ fontSize: 12, color: '#595959' }}>{item.description}</div>
                  <Text type="secondary" style={{ fontSize: 11 }}>{item.time}</Text>
                </div>
              }
            />
          </List.Item>
        )}
      />
    </div>
  );

  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
    : 'Quản trị viên';
  const roleName = user?.roleName || 'Quản trị hệ thống';
  const avatarUrl = user?.imageUrl || 'https://api.dicebear.com/7.x/miniavs/svg?seed=8';

  return (
    <div className="header-actions">
      {/* Global Search */}
      <div className="search-container">
        <Input
          placeholder="Tìm kiếm khách hàng, hóa đơn (Enter để tìm)..."
          className="global-search"
          value={searchValue}
          onChange={e => setSearchValue(e.target.value)}
          onPressEnter={e => handleSearch((e.target as HTMLInputElement).value)}
          prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
          allowClear
        />
      </div>

      {/* Right Actions */}
      <div className="right-actions">
        {/* Notifications */}
        <Dropdown dropdownRender={() => notificationContent} trigger={['click']} placement="bottomRight">
          <span style={{ cursor: 'pointer' }}>
            <Badge count={unreadCount} className="action-item" overflowCount={99}>
              <BellOutlined className="icon-action" />
            </Badge>
          </span>
        </Dropdown>

        {/* User Profile */}
        <Dropdown menu={{ items: menuItems }} placement="bottomRight" trigger={['click']}>
          <div className="user-profile action-item">
            <Avatar src={avatarUrl} />
            <div className="user-info">
              <span className="user-name">{displayName}</span>
              <span className="user-role">{roleName}</span>
            </div>
            <DownOutlined className="dropdown-icon" />
          </div>
        </Dropdown>
      </div>
    </div>
  );
}
