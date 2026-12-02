import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input, Button, message, Alert } from 'antd';
import { SafetyCertificateOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useAuth } from '@/context/AuthContext';
import './auth.css';

export default function MfaVerificationView() {
  const navigate = useNavigate();
  const { verifyMfa } = useAuth();
  const [loading, setLoading] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const email = sessionStorage.getItem('mfa_email') || '';

  const handleVerify = async () => {
    if (!email) {
      message.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
      navigate('/login');
      return;
    }

    if (otpCode.trim().length !== 6) {
      message.error('Vui lòng nhập đầy đủ mã OTP 6 chữ số!');
      return;
    }

    setLoading(true);
    try {
      await verifyMfa(email, otpCode.trim());
      sessionStorage.removeItem('mfa_email');
      message.success('Xác thực 2 bước thành công!');
      navigate('/dashboard');
    } catch (error: any) {
      console.error('MFA verify error:', error);
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.reason ||
        error.message ||
        'Mã OTP không chính xác hoặc đã hết hạn!';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card mfa-page">
      <div className="auth-header">
        <div className="icon-circle">
          <SafetyCertificateOutlined />
        </div>
        <h2>Xác thực bảo mật 2FA</h2>
        <p>Vui lòng nhập mã OTP 6 chữ số đã được gửi tới Email và Số điện thoại (SMS) của bạn.</p>
      </div>

      {!email ? (
        <Alert
          message="Chưa có thông tin tài khoản"
          description="Vui lòng quay lại trang Đăng nhập để bắt đầu phiên xác thực."
          type="warning"
          showIcon
          style={{ marginBottom: 20 }}
        />
      ) : (
        <>
          <div style={{ marginBottom: 12, textAlign: 'center', fontSize: 13, color: '#595959' }}>
            Tài khoản xác thực: <strong>{email}</strong>
          </div>
          <Alert
            message="Chế độ phát triển (Dev Mode)"
            description="Mã OTP được gửi qua Email & SMS. Trong môi trường Dev (khi chưa kích hoạt Twilio), bạn có thể lấy mã OTP trực tiếp tại Terminal Backend Console."
            type="info"
            showIcon
            style={{ marginBottom: 16, fontSize: 12 }}
          />
        </>
      )}

      <div className="mfa-content">
        <Input
          value={otpCode}
          onChange={(e) => setOtpCode(e.target.value)}
          className="otp-input"
          size="large"
          placeholder="••••••"
          maxLength={6}
          disabled={!email}
          onPressEnter={handleVerify}
          style={{ letterSpacing: 8, textAlign: 'center', fontSize: 24, fontWeight: 'bold' }}
        />

        <Button
          type="primary"
          size="large"
          block
          className="submit-btn"
          loading={loading}
          disabled={!email || otpCode.length !== 6}
          onClick={handleVerify}
          style={{ marginTop: 16 }}
        >
          Xác nhận đăng nhập
        </Button>
      </div>

      <div className="auth-navigation" style={{ marginTop: 24 }}>
        <Link to="/login" className="back-to-login">
          <ArrowLeftOutlined /> Quay lại Đăng nhập
        </Link>
      </div>
    </div>
  );
}
