import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Form, Input, Button, message, Alert } from 'antd';
import { LockOutlined, ArrowLeftOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { authService } from '@/services/api/auth.service';
import './auth.css';

export default function SetPasswordView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const key = searchParams.get('key');
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: any) => {
    if (!key) {
      message.error('Mã kích hoạt không tồn tại hoặc liên kết không hợp lệ.');
      return;
    }

    setLoading(true);
    try {
      await authService.setInitialPassword({
        key,
        newPassword: values.password,
        confirmPassword: values.confirmPassword,
      });

      message.success('Thiết lập mật khẩu thành công! Tài khoản của bạn đã được kích hoạt.');
      navigate('/login');
    } catch (error: any) {
      message.error(error.message || 'Thiết lập mật khẩu thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card reset-password-page">
      <div className="auth-header">
        <div className="icon-circle" style={{ backgroundColor: '#f6ffed', color: '#52c41a' }}>
          <CheckCircleOutlined />
        </div>
        <h2>Thiết lập mật khẩu ban đầu</h2>
        <p>Chào mừng bạn tham gia hệ thống BillingHub! Vui lòng tạo mật khẩu để kích hoạt tài khoản của bạn.</p>
      </div>

      {!key && (
        <Alert
          message="Liên kết không hợp lệ"
          description="Không tìm thấy mã xác thực (key) trong đường dẫn. Vui lòng kiểm tra lại liên kết trong email mời."
          type="error"
          showIcon
          style={{ marginBottom: 20 }}
        />
      )}

      <Form
        name="set-password"
        onFinish={onFinish}
        layout="vertical"
      >
        <Form.Item
          label="Mật khẩu mới"
          name="password"
          rules={[
            { required: true, message: 'Vui lòng nhập mật khẩu mới!' },
            { min: 8, message: 'Mật khẩu phải có ít nhất 8 ký tự!' }
          ]}
        >
          <Input.Password size="large" placeholder="Nhập ít nhất 8 ký tự" prefix={<LockOutlined className="icon-gray" />} />
        </Form.Item>

        <Form.Item
          label="Xác nhận mật khẩu mới"
          name="confirmPassword"
          dependencies={['password']}
          rules={[
            { required: true, message: 'Vui lòng xác nhận mật khẩu!' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('password') === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
              },
            }),
          ]}
        >
          <Input.Password size="large" placeholder="Nhập lại mật khẩu" prefix={<LockOutlined className="icon-gray" />} />
        </Form.Item>

        <Form.Item>
          <Button 
            type="primary" 
            htmlType="submit" 
            size="large" 
            block 
            className="submit-btn" 
            loading={loading}
            disabled={!key}
          >
            Kích hoạt tài khoản & Đăng nhập
          </Button>
        </Form.Item>
      </Form>

      <div className="auth-footer text-center">
        <Link to="/login" className="back-link">
          <ArrowLeftOutlined /> Quay lại Đăng nhập
        </Link>
      </div>
    </div>
  );
}
