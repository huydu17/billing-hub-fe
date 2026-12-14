import { useState, useEffect, useCallback } from 'react';
import { 
  Breadcrumb, 
  Card, 
  Row, 
  Col, 
  Avatar, 
  Tag, 
  Divider, 
  Tabs, 
  Form, 
  Input, 
  Switch, 
  Button, 
  Spin,
  Upload,
  message 
} from 'antd';
import { 
  UserOutlined, 
  LockOutlined, 
  SafetyCertificateOutlined, 
  CheckCircleOutlined,
  UploadOutlined
} from '@ant-design/icons';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/services/api/auth.service';
import userService from '@/services/api/user.service';
import type { UserResponse } from '@/types/auth.types';
import './system.css';

export default function UserProfileView() {
  const { user: authUser, refreshProfile } = useAuth();
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [activeTab, setActiveTab] = useState('basic');

  const [currentUser, setCurrentUser] = useState<UserResponse | null>(authUser);
  const [loading, setLoading] = useState(false);
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [togglingMfa, setTogglingMfa] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const u = await authService.getProfile();
      setCurrentUser(u);
      
      const fullName = `${u.lastName || ''} ${u.firstName || ''}`.trim();
      profileForm.setFieldsValue({
        fullName,
        email: u.email,
        phone: u.phone || '',
        title: u.title || '',
        address: u.address || '',
        bio: u.bio || ''
      });
    } catch (err: any) {
      console.error('Fetch profile failed:', err);
    } finally {
      setLoading(false);
    }
  }, [profileForm]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleUpdateProfile = async () => {
    try {
      const values = await profileForm.validateFields();
      if (!currentUser?.id) return;
      setUpdatingProfile(true);

      const parts = values.fullName.trim().split(' ');
      const firstName = parts.length > 1 ? parts.pop()! : parts[0];
      const lastName = parts.length > 0 ? parts.join(' ') : '';

      await userService.updateUser(currentUser.id, {
        firstName,
        lastName,
        phone: values.phone || '',
        title: values.title || '',
        address: values.address || '',
        bio: values.bio || '',
        roleName: currentUser.roleName || 'ADMIN'
      });

      await refreshProfile();
      message.success('Cập nhật thông tin hồ sơ thành công!');
      fetchProfile();
    } catch (err: any) {
      message.error(err.message || 'Cập nhật hồ sơ thất bại');
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleUpdatePassword = async () => {
    try {
      const values = await passwordForm.validateFields();
      setUpdatingPassword(true);

      await authService.updatePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmNewPassword: values.confirmPassword
      });

      message.success('Đổi mật khẩu thành công! Vui lòng ghi nhớ mật khẩu mới.');
      passwordForm.resetFields();
    } catch (err: any) {
      message.error(err.response?.data?.message || err.message || 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu hiện tại!');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleToggleMfa = async (checked: boolean) => {
    setTogglingMfa(true);
    try {
      const updatedUser = await authService.toggleMfa();
      setCurrentUser(updatedUser);
      await refreshProfile();
      message.success(
        updatedUser.isUsingMfa 
          ? 'Đã bật bảo mật 2 lớp (2FA)! Lần đăng nhập sau bạn sẽ cần nhập mã OTP gửi qua Email & SMS.' 
          : 'Đã tắt bảo mật 2 lớp (2FA) thành công.'
      );
    } catch (err: any) {
      message.error(err.message || 'Thay đổi cấu hình 2FA thất bại');
    } finally {
      setTogglingMfa(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      message.error('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP!');
      return false;
    }
    if (file.size / 1024 / 1024 > 5) {
      message.error('Dung lượng ảnh tối đa là 5MB!');
      return false;
    }

    setUploadingAvatar(true);
    try {
      const updatedUser = await userService.uploadAvatar(file);
      setCurrentUser((prev) =>
        prev
          ? { ...prev, ...updatedUser, createdAt: updatedUser.createdAt ?? prev.createdAt }
          : (updatedUser as UserResponse)
      );
      await refreshProfile();
      message.success('Cập nhật ảnh đại diện thành công!');
    } catch (err: any) {
      message.error(err.response?.data?.message || err.message || 'Tải ảnh đại diện thất bại');
    } finally {
      setUploadingAvatar(false);
    }
    return false;
  };

  const userFullName = currentUser 
    ? `${currentUser.lastName || ''} ${currentUser.firstName || ''}`.trim() || currentUser.email 
    : 'Người dùng';

  const tabItems = [
    {
      key: 'basic',
      label: 'Thông tin cơ bản',
      children: (
        <Form 
          form={profileForm} 
          layout="vertical" 
          className="profile-form"
          style={{ maxWidth: 600 }}
        >
          <Form.Item 
            label="Họ và tên" 
            name="fullName" 
            rules={[{ required: true, message: 'Vui lòng nhập họ và tên!' }]}
          >
            <Input size="large" placeholder="Nguyễn Văn A" />
          </Form.Item>

          <Form.Item label="Địa chỉ email" name="email">
            <Input size="large" disabled style={{ backgroundColor: '#f5f5f5' }} />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Số điện thoại"
                name="phone"
                rules={[
                  {
                    pattern: /^(03|05|07|08|09)[0-9]{8}$/,
                    message: 'SĐT phải gồm 10 chữ số, bắt đầu bằng 03, 05, 07, 08 hoặc 09',
                  },
                ]}
              >
                <Input size="large" maxLength={10} placeholder="0912345678" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Chức danh / vị trí" name="title">
                <Input size="large" placeholder="Trưởng phòng, Chuyên viên..." />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Địa chỉ văn phòng / nhà" name="address">
            <Input size="large" placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố..." />
          </Form.Item>

          <Button 
            type="primary" 
            size="large"
            loading={updatingProfile}
            onClick={handleUpdateProfile}
            style={{ backgroundColor: '#1890ff', marginTop: 8 }}
          >
            Lưu thay đổi
          </Button>
        </Form>
      )
    },
    {
      key: 'security',
      label: 'Bảo mật & Mật khẩu',
      children: (
        <div className="security-section" style={{ maxWidth: 500 }}>
          <h4 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16, color: '#262626' }}>
            <LockOutlined style={{ marginRight: 8, color: '#1890ff' }} />
            Đổi mật khẩu tài khoản
          </h4>

          <Form form={passwordForm} layout="vertical">
            <Form.Item 
              label="Mật khẩu hiện tại" 
              name="currentPassword"
              rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại!' }]}
            >
              <Input.Password size="large" placeholder="Nhập mật khẩu cũ" />
            </Form.Item>

            <Form.Item 
              label="Mật khẩu mới" 
              name="newPassword"
              rules={[
                { required: true, message: 'Vui lòng nhập mật khẩu mới!' },
                { min: 8, message: 'Mật khẩu phải có ít nhất 8 ký tự!' }
              ]}
            >
              <Input.Password size="large" placeholder="Ít nhất 8 ký tự" />
            </Form.Item>

            <Form.Item 
              label="Xác nhận mật khẩu mới" 
              name="confirmPassword"
              dependencies={['newPassword']}
              rules={[
                { required: true, message: 'Vui lòng xác nhận mật khẩu!' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('newPassword') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
                  },
                }),
              ]}
            >
              <Input.Password size="large" placeholder="Nhập lại mật khẩu mới" />
            </Form.Item>

            <Button 
              type="primary" 
              size="large"
              loading={updatingPassword}
              onClick={handleUpdatePassword}
              style={{ backgroundColor: '#1890ff' }}
            >
              Cập nhật mật khẩu mới
            </Button>
          </Form>
          
          <Divider style={{ margin: '28px 0' }} />
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fafafa', padding: 16, borderRadius: 8, border: '1px solid #f0f0f0' }}>
            <div>
              <h4 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 4px 0', color: '#262626' }}>
                <SafetyCertificateOutlined style={{ marginRight: 6, color: '#52c41a' }} />
                Xác thực 2 lớp qua Email & SMS (2FA)
              </h4>
              <p style={{ color: '#8c8c8c', fontSize: 13, margin: 0 }}>
                {currentUser?.isUsingMfa 
                  ? 'Tài khoản của bạn đang được bảo vệ bởi mã OTP (Email & SMS) mỗi khi đăng nhập.'
                  : 'Bật tính năng này để yêu cầu nhập mã OTP gửi qua Email hoặc SMS mỗi khi đăng nhập.'}
              </p>
            </div>
            <Switch 
              checked={currentUser?.isUsingMfa ?? false} 
              loading={togglingMfa}
              onChange={handleToggleMfa} 
            />
          </div>
        </div>
      )
    }
  ];

  return (
    <div className="page-container">
      {/* Breadcrumb */}
      <Breadcrumb className="page-breadcrumb">
        <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
        <Breadcrumb.Item>Hệ thống</Breadcrumb.Item>
        <Breadcrumb.Item>Hồ sơ cá nhân</Breadcrumb.Item>
      </Breadcrumb>

      <div className="page-header">
        <h2 className="page-title">Hồ sơ cá nhân & cài đặt bảo mật</h2>
      </div>

      <Spin spinning={loading}>
        <Row gutter={24}>
          {/* Cột trái: Thông tin tổng quan */}
          <Col xs={24} md={8}>
            <Card bordered={false} style={{ textAlign: 'center', borderRadius: 12, boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
              <div style={{ padding: '12px 0' }}>
                <Avatar 
                  size={100} 
                  src={currentUser?.imageUrl}
                  icon={<UserOutlined />} 
                  style={{ backgroundColor: '#1890ff', marginBottom: 12 }} 
                />
                <div style={{ marginBottom: 14 }}>
                  <Upload
                    showUploadList={false}
                    accept="image/png,image/jpeg,image/webp"
                    beforeUpload={(file) => handleAvatarUpload(file as File)}
                  >
                    <Button size="small" icon={<UploadOutlined />} loading={uploadingAvatar}>
                      Đổi ảnh đại diện
                    </Button>
                  </Upload>
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: '#262626', margin: '0 0 4px 0' }}>
                  {userFullName}
                </h3>
                <p style={{ color: '#8c8c8c', marginBottom: 10 }}>
                  {currentUser?.email}
                </p>
                <Tag color={currentUser?.roleName?.includes('ADMIN') ? 'purple' : 'blue'}>
                  {currentUser?.roleName || 'Thành viên'}
                </Tag>
              </div>

              <Divider style={{ margin: '16px 0' }} />

              <div style={{ textAlign: 'left', fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ color: '#8c8c8c' }}>Chức vụ:</span>
                  <strong style={{ color: '#262626' }}>{currentUser?.title || 'Nhân viên'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ color: '#8c8c8c' }}>Trạng thái:</span>
                  <span style={{ color: '#52c41a', fontWeight: 600 }}>
                    <CheckCircleOutlined /> Đang hoạt động
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#8c8c8c' }}>Bảo mật 2FA:</span>
                  <Tag color={currentUser?.isUsingMfa ? 'green' : 'default'}>
                    {currentUser?.isUsingMfa ? 'Đang bật' : 'Đang tắt'}
                  </Tag>
                </div>
              </div>
            </Card>
          </Col>

          {/* Cột phải: Tabs cấu hình */}
          <Col xs={24} md={16}>
            <Card bordered={false} style={{ borderRadius: 12, minHeight: 480 }}>
              <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
            </Card>
          </Col>
        </Row>
      </Spin>
    </div>
  );
}
