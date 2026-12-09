import React, { useState } from 'react';
import { Row, Col, Form, Input, Button, Checkbox, message } from 'antd';
import { UserOutlined, LockOutlined, CheckCircleFilled } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { LoginRequest } from '@/types/auth.types';
import './auth.css';

export default function LoginView() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: LoginRequest) => {
    setLoading(true);
    try {
      const res = await login(values);
      if (res.mfa_required) {
        sessionStorage.setItem('mfa_email', values.email.trim());
        message.info('Tài khoản đã bật bảo mật 2 lớp. Vui lòng nhập mã OTP để tiếp tục.');
        navigate('/mfa-verification');
      } else {
        message.success('Đăng nhập thành công!');
        navigate('/dashboard');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      const errorMessage =
        error.response?.data?.reason ||
        error.response?.data?.message ||
        error.message ||
        'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin!';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <Row className="h-full">
        {/* Left Side - Branding */}
        <Col xs={0} lg={14} className="left-panel">
          <div className="branding-content">
            <div className="logo-box">
              <span className="logo-txt">B</span>
            </div>
            <h1 className="branding-title">Billing Hub</h1>
            <p className="branding-subtitle">Giải pháp quản trị cước tập trung và tự động hóa doanh nghiệp.</p>
            <div className="feature-list">
              <div className="feature-item">
                <CheckCircleFilled className="feature-icon" />
                <span>Quản lý khách hàng &amp; thuê bao tập trung</span>
              </div>
              <div className="feature-item">
                <CheckCircleFilled className="feature-icon" />
                <span>Tự động hóa phát hành hóa đơn chu kỳ</span>
              </div>
              <div className="feature-item">
                <CheckCircleFilled className="feature-icon" />
                <span>Báo cáo doanh thu & Công nợ thời gian thực</span>
              </div>
            </div>
          </div>
        </Col>

        {/* Right Side - Form */}
        <Col xs={24} lg={10} className="right-panel">
          <div className="form-wrapper">
            <div className="mobile-brand-header">
              <div className="mobile-brand-icon">B</div>
              <span className="mobile-brand-name">BILLING HUB</span>
            </div>
            <div className="form-header">
              <h2>Đăng nhập</h2>
              <p>Vui lòng đăng nhập để tiếp tục quản trị hệ thống.</p>
            </div>

            <Form
              name="login"
              onFinish={onFinish}
              layout="vertical"
              initialValues={{ remember: true }}
            >
              <Form.Item
                label="Email"
                name="email"
                rules={[
                  { required: true, message: 'Vui lòng nhập email!' },
                  { type: 'email', message: 'Email không hợp lệ!' }
                ]}
              >
                <Input size="large" placeholder="admin@billinghub.vn" prefix={<UserOutlined className="icon-gray" />} />
              </Form.Item>

              <Form.Item
                label="Mật khẩu"
                name="password"
                rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
              >
                <Input.Password size="large" placeholder="Nhập mật khẩu" prefix={<LockOutlined className="icon-gray" />} />
              </Form.Item>

              <div className="form-options">
                <Form.Item name="remember" valuePropName="checked" noStyle>
                  <Checkbox>Ghi nhớ</Checkbox>
                </Form.Item>
                <Link to="/forgot-password" className="forgot-link">Quên mật khẩu?</Link>
              </div>

              <Form.Item>
                <Button type="primary" htmlType="submit" size="large" block className="submit-btn" loading={loading}>
                  Đăng nhập
                </Button>
              </Form.Item>
            </Form>
          </div>
        </Col>
      </Row>
    </div>
  );
}
