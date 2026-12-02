import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Form, Input, Button, message, Alert } from 'antd';
import { MailOutlined, KeyOutlined, ArrowLeftOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { authService } from '@/services/api/auth.service';
import './auth.css';

export default function ForgotPasswordView() {
  const [loading, setLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [sentEmail, setSentEmail] = useState('');

  const onFinish = async (values: { email: string }) => {
    setLoading(true);
    try {
      await authService.forgotPassword(values.email.trim());
      setSentEmail(values.email.trim());
      setIsSent(true);
      message.success('Liên kết đặt lại mật khẩu đã được gửi đến email của bạn!');
    } catch (error: any) {
      console.error('Forgot password error:', error);
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.reason ||
        error.message ||
        'Không thể gửi yêu cầu đặt lại mật khẩu. Vui lòng thử lại!';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <div className="auth-header">
        <div className="icon-circle">
          <KeyOutlined />
        </div>
        <h2>Quên mật khẩu?</h2>
        <p>Đừng lo lắng, hãy nhập email tài khoản của bạn để nhận liên kết thiết lập lại mật khẩu.</p>
      </div>

      {isSent ? (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <Alert
            message="Đã gửi email thành công"
            description={
              <div>
                Hệ thống đã gửi liên kết đặt lại mật khẩu đến email <strong>{sentEmail}</strong>. Vui lòng kiểm tra hộp thư của bạn (bao gồm cả thư mục Spam/Quảng cáo).
              </div>
            }
            type="success"
            showIcon
            icon={<CheckCircleOutlined />}
            style={{ marginBottom: 24, textAlign: 'left' }}
          />

          <Button type="primary" size="large" block onClick={() => setIsSent(false)}>
            Gửi lại cho email khác
          </Button>
        </div>
      ) : (
        <Form name="forgot-password" onFinish={onFinish} layout="vertical">
          <Form.Item
            label="Email tài khoản"
            name="email"
            rules={[
              { required: true, message: 'Vui lòng nhập email!' },
              { type: 'email', message: 'Email không hợp lệ!' }
            ]}
          >
            <Input size="large" placeholder="admin@billinghub.vn" prefix={<MailOutlined className="icon-gray" />} />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" size="large" block className="submit-btn" loading={loading}>
              Gửi yêu cầu đặt lại mật khẩu
            </Button>
          </Form.Item>
        </Form>
      )}

      <div className="auth-navigation" style={{ marginTop: 20 }}>
        <Link to="/login" className="back-to-login">
          <ArrowLeftOutlined /> Quay lại Đăng nhập
        </Link>
      </div>
    </div>
  );
}
