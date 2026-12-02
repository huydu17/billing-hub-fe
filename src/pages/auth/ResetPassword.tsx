import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Form, Input, Button, message, Alert } from 'antd';
import { LockOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { authService } from '@/services/api/auth.service';
import './auth.css';

export default function ResetPasswordView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const key = searchParams.get('key');
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: any) => {
    if (!key) {
      message.error('Mã xác thực đặt lại mật khẩu không tồn tại hoặc đã hết hạn.');
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword({
        key,
        newPassword: values.password,
        confirmPassword: values.confirmPassword,
      });

      message.success('Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.');
      navigate('/login');
    } catch (error: any) {
      console.error('Reset password error:', error);
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.reason ||
        error.message ||
        'Không thể đặt lại mật khẩu. Vui lòng thử lại!';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card reset-password-page">
      <div className="auth-header">
        <div className="icon-circle">
          <LockOutlined />
        </div>
        <h2>Đặt lại mật khẩu</h2>
        <p>Vui lòng nhập mật khẩu mới an toàn cho tài khoản của bạn.</p>
      </div>

      {!key && (
        <Alert
          message="Liên kết không hợp lệ"
          description="Không tìm thấy mã xác thực (key) trong đường dẫn. Vui lòng yêu cầu lại liên kết mới từ trang Quên mật khẩu."
          type="error"
          showIcon
          style={{ marginBottom: 20 }}
        />
      )}

      <Form
        name="reset-password"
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
          label="Xác nhận mật khẩu"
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
          <Input.Password size="large" placeholder="Nhập lại mật khẩu mới" prefix={<LockOutlined className="icon-gray" />} />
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
            Cập nhật mật khẩu mới
          </Button>
        </Form.Item>
      </Form>

      <div className="auth-navigation">
        <Link to="/login" className="back-to-login">
          <ArrowLeftOutlined /> Quay lại Đăng nhập
        </Link>
      </div>
    </div>
  );
}
