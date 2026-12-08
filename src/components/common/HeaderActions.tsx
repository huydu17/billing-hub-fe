import React, { useState, useEffect, useCallback } from 'react';
import { Badge, Dropdown, Avatar, Input, message, List, Typography, Empty, Spin } from 'antd';
import {
  BellOutlined,
  DownOutlined,
  UserOutlined,
  LogoutOutlined,
  SearchOutlined,
  CheckCircleOutlined,
  AlertOutlined,
  InfoCircleOutlined,
  FileTextOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import dashboardService from '@/services/api/dashboard.service';
import customerService from '@/services/api/customer.service';
import '@/layouts/layouts.css';

const { Text } = Typography;

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  targetPath: string;
  icon: React.ReactNode;
}

const NOTIF_READ_IDS_KEY = 'billinghub_notif_read_ids';

const loadReadIds = (): Set<string> => {
  try {
    const raw = localStorage.getItem(NOTIF_READ_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
};

const saveReadIds = (ids: Set<string>) => {
  try {
    // Giữ tối đa 100 ID gần nhất tránh phình localStorage
    const trimmed = Array.from(ids).slice(-100);
    localStorage.setItem(NOTIF_READ_IDS_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
};

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);

const formatRelativeTime = (iso?: string) => {
  if (!iso) return 'Vừa xong';
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Vừa xong';
    if (mins < 60) return `${mins} phút trước`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} giờ trước`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} ngày trước`;
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  } catch {
    return '';
  }
};

const ACTION_META: Record<string, { title: string; color: string }> = {
  AUTO_INVOICE_GENERATED: { title: 'Chốt cước tự động', color: '#1890ff' },
  DUNNING_REMINDER: { title: 'Nhắc nợ tự động', color: '#faad14' },
  AUTO_SUSPENDED_OVERDUE: { title: 'Tự động tạm khóa KH', color: '#f5222d' },
  AUTO_REACTIVATED_PAID: { title: 'Mở khóa sau thanh toán', color: '#52c41a' },
  AUTO_CHURNED_NO_ACTIVE_SUB: { title: 'Khách hàng ngừng sử dụng', color: '#8c8c8c' },
  CUSTOMER_REACTIVATED: { title: 'Khách hàng quay lại', color: '#52c41a' },
  SUBSCRIPTION_CREATED: { title: 'Đăng ký thuê bao mới', color: '#52c41a' },
  SUBSCRIPTION_CANCELLED: { title: 'Hủy hợp đồng thuê bao', color: '#ff4d4f' },
};

export default function HeaderActions() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [searchValue, setSearchValue] = useState('');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadIds());
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoadingNotifs(true);
    try {
      const [stats, actRes] = await Promise.all([
        dashboardService.getStats().catch(() => null),
        customerService.getAllActivities(0, 10).catch(() => ({ content: [] }))
      ]);

      const items: NotificationItem[] = [];

      if (stats && stats.overdueInvoicesCount > 0) {
        items.push({
          id: `overdue-${stats.overdueInvoicesCount}-${stats.totalOverdueAmount}`,
          title: `Cảnh báo ${stats.overdueInvoicesCount} hóa đơn quá hạn`,
          description: `Tổng công nợ quá hạn: ${formatCurrency(stats.totalOverdueAmount)}. Bấm để xem Báo cáo Công nợ.`,
          time: 'Cần xử lý',
          targetPath: '/billing/debts',
          icon: <AlertOutlined style={{ color: '#f5222d', fontSize: 16 }} />
        });
      }

      if (stats && stats.pendingInvoicesCount > 0) {
        items.push({
          id: `pending-${stats.pendingInvoicesCount}`,
          title: `${stats.pendingInvoicesCount} hóa đơn đang chờ thanh toán`,
          description: 'Các hóa đơn đã phát hành đang trong hạn thanh toán.',
          time: 'Đang theo dõi',
          targetPath: '/billing/invoices',
          icon: <FileTextOutlined style={{ color: '#1890ff', fontSize: 16 }} />
        });
      }

      const recentActivities = (actRes.content || [])
        .filter(act => ACTION_META[act.action])
        .slice(0, 4);

      recentActivities.forEach(act => {
        const meta = ACTION_META[act.action];
        items.push({
          id: `act-${act.id}`,
          title: meta.title,
          description: `${act.customer?.name ? act.customer.name + ' — ' : ''}${act.notes || ''}`,
          time: formatRelativeTime(act.createdAt),
          targetPath: '/crm/interactions',
          icon:
            meta.color === '#52c41a' ? (
              <CheckCircleOutlined style={{ color: meta.color, fontSize: 16 }} />
            ) : meta.color === '#f5222d' || meta.color === '#ff4d4f' || meta.color === '#faad14' ? (
              <AlertOutlined style={{ color: meta.color, fontSize: 16 }} />
            ) : (
              <InfoCircleOutlined style={{ color: meta.color, fontSize: 16 }} />
            )
        });
      });

      setNotifications(items);
    } finally {
      setLoadingNotifs(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const unreadCount = notifications.filter(item => !readIds.has(item.id)).length;

  const markItemRead = (id: string) => {
    setReadIds(prev => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      saveReadIds(next);
      return next;
    });
  };

  const handleMarkAllRead = () => {
    setReadIds(prev => {
      const next = new Set(prev);
      notifications.forEach(item => next.add(item.id));
      saveReadIds(next);
      return next;
    });
  };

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
    <div
      style={{
        width: 'min(340px, calc(100vw - 24px))',
        padding: 8,
        background: '#fff',
        borderRadius: 8,
        boxShadow: '0 6px 16px rgba(0,0,0,0.12)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderBottom: '1px solid #f0f0f0' }}>
        <strong>Thông báo hệ thống</strong>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {unreadCount > 0 && (
            <a
              style={{ fontSize: 12 }}
              onClick={(e) => {
                e.stopPropagation();
                handleMarkAllRead();
              }}
            >
              Đánh dấu đã đọc
            </a>
          )}
          <ReloadOutlined
            style={{ fontSize: 13, color: '#8c8c8c', cursor: 'pointer' }}
            title="Làm mới thông báo"
            onClick={(e) => {
              e.stopPropagation();
              fetchNotifications();
            }}
          />
        </div>
      </div>
      <Spin spinning={loadingNotifs}>
        {notifications.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Không có thông báo mới"
            style={{ margin: '20px 0' }}
          />
        ) : (
          <List
            size="small"
            itemLayout="horizontal"
            dataSource={notifications}
            style={{ maxHeight: 360, overflowY: 'auto' }}
            renderItem={item => {
              const isUnread = !readIds.has(item.id);
              return (
                <List.Item
                  style={{
                    padding: '10px 12px',
                    cursor: 'pointer',
                    borderRadius: 6,
                    backgroundColor: isUnread ? '#f0f7ff' : 'transparent',
                    marginBottom: 4
                  }}
                  onClick={() => {
                    markItemRead(item.id);
                    setNotifOpen(false);
                    navigate(item.targetPath);
                  }}
                >
                  <List.Item.Meta
                    avatar={item.icon}
                    title={
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: isUnread ? 600 : 500 }}>{item.title}</span>
                        {isUnread && (
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: '50%',
                              backgroundColor: '#1890ff',
                              flexShrink: 0
                            }}
                          />
                        )}
                      </div>
                    }
                    description={
                      <div>
                        <div style={{ fontSize: 12, color: '#595959', lineHeight: 1.4 }}>{item.description}</div>
                        <Text type="secondary" style={{ fontSize: 11 }}>{item.time}</Text>
                      </div>
                    }
                  />
                </List.Item>
              );
            }}
          />
        )}
      </Spin>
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
        <Dropdown
          open={notifOpen}
          onOpenChange={open => {
            setNotifOpen(open);
            if (open) fetchNotifications();
          }}
          dropdownRender={() => notificationContent}
          trigger={['click']}
          placement="bottomRight"
        >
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
