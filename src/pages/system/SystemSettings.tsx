import React, { useState, useEffect } from 'react';
import {
  Breadcrumb,
  Card,
  Tabs,
  Form,
  Upload,
  Input,
  Row,
  Col,
  Select,
  Checkbox,
  InputNumber,
  Divider,
  Space,
  Button,
  Spin,
  Grid,
  message
} from 'antd';
import { LoadingOutlined, PlusOutlined } from '@ant-design/icons';
import settingService, { type SystemSettingsData } from '@/services/api/setting.service';
import './system.css';

const { Option } = Select;
const { TextArea } = Input;
const { useBreakpoint } = Grid;

export default function SystemSettingsView() {
  const screens = useBreakpoint();
  const isMobile = screens.md === false;
  const [form] = Form.useForm();
  const [activeTab, setActiveTab] = useState('org');
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [settings, setSettings] = useState<SystemSettingsData>({
    companyName: 'CÔNG TY TNHH CÔNG NGHỆ VNPT-IT',
    taxCode: '0101234567',
    address: 'Tòa nhà VNPT, 57 Huỳnh Thúc Kháng, Đống Đa, Hà Nội',
    phone: '1800 1260',
    email: 'support@vnpt.vn',
    logoUrl: '',
    defaultVat: '10',
    currency: 'VND',
    bankInfo: 'Ngân hàng TMCP Ngoại thương (Vietcombank) - STK: 0123456789 - CTK: CÔNG TY TNHH CÔNG NGHỆ VNPT-IT',
    bankAccount: '0123456789',
    bankName: 'Ngân hàng TMCP Ngoại thương Việt Nam (Vietcombank)',
    billingDay: 25,
    autoSendEmail: true,
    autoSuspend: false
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await settingService.getSettings();
      setSettings(data);
      form.setFieldsValue(data);
    } catch {
      message.error('Không thể tải cấu hình hệ thống từ máy chủ');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setIsSaving(true);
      const updated = await settingService.updateSettings(values);
      setSettings(updated);
      form.setFieldsValue(updated);
      message.success('Đã lưu cấu hình hệ thống thành công!');
    } catch {
      message.error('Lưu cấu hình hệ thống thất bại');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    form.setFieldsValue({ ...settings });
    message.info('Đã hoàn tác các thay đổi.');
  };

  const handleLogoUpload = async (file: File) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      message.error('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP!');
      return false;
    }
    if (file.size / 1024 / 1024 > 5) {
      message.error('Dung lượng logo tối đa là 5MB!');
      return false;
    }
    setUploadingLogo(true);
    try {
      const updated = await settingService.uploadCompanyLogo(file);
      setSettings(updated);
      form.setFieldsValue(updated);
      message.success('Cập nhật Logo công ty thành công!');
    } catch (err: any) {
      message.error(err.response?.data?.message || err.message || 'Tải Logo công ty thất bại');
    } finally {
      setUploadingLogo(false);
    }
    return false;
  };

  const tabItems = [
    {
      key: 'org',
      label: 'Thông tin tổ chức',
      children: (
        <div className="tab-content">
          <h3 className="section-title" style={{ fontSize: 18, fontWeight: 600, color: '#262626', marginBottom: 16, marginTop: 0 }}>Thông tin công ty</h3>
          <p className="section-desc" style={{ color: '#8c8c8c', marginBottom: 24 }}>Thông tin này sẽ được in trên các chứng từ và hóa đơn xuất cho khách hàng.</p>

          <div className="settings-form" style={{ maxWidth: 800 }}>
            {/* Upload Logo */}
            <Form.Item label="Logo công ty">
              <Upload
                name="file"
                listType="picture-card"
                className="avatar-uploader"
                showUploadList={false}
                accept="image/png,image/jpeg,image/webp"
                beforeUpload={(file) => handleLogoUpload(file as File)}
              >
                {uploadingLogo ? (
                  <div>
                    <LoadingOutlined />
                    <div style={{ marginTop: 8 }}>Đang tải...</div>
                  </div>
                ) : settings.logoUrl ? (
                  <img src={settings.logoUrl} alt="company logo" className="logo-preview" style={{ maxWidth: '100%', maxHeight: 100, objectFit: 'contain' }} />
                ) : (
                  <div>
                    <PlusOutlined />
                    <div style={{ marginTop: 8 }}>Upload</div>
                  </div>
                )}
              </Upload>
              <div className="help-text" style={{ fontSize: 12, color: '#8c8c8c', marginTop: 4 }}>Khuyến nghị: Định dạng PNG/JPG/WEBP (tối đa 5MB), lưu trữ trên AWS S3.</div>
            </Form.Item>

            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Tên công ty / tổ chức"
                  name="companyName"
                  rules={[{ required: true, message: 'Vui lòng nhập tên công ty!' }]}
                >
                  <Input placeholder="Nhập tên doanh nghiệp" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Mã số thuế"
                  name="taxCode"
                  rules={[{ required: true, message: 'Vui lòng nhập mã số thuế!' }]}
                >
                  <Input placeholder="Nhập mã số thuế" />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="Địa chỉ trụ sở"
              name="address"
              rules={[{ required: true, message: 'Vui lòng nhập địa chỉ!' }]}
            >
              <Input placeholder="Địa chỉ đăng ký kinh doanh" />
            </Form.Item>

            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item label="Tổng đài hỗ trợ" name="phone">
                  <Input placeholder="VD: 1800 1260" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item label="Email liên hệ" name="email">
                  <Input placeholder="support@company.vn" />
                </Form.Item>
              </Col>
            </Row>
          </div>
        </div>
      )
    },
    {
      key: 'finance',
      label: 'Tham số tài chính',
      children: (
        <div className="tab-content">
          <h3 className="section-title" style={{ fontSize: 18, fontWeight: 600, color: '#262626', marginBottom: 16, marginTop: 0 }}>Thiết lập tài chính & kế toán</h3>

          <div className="settings-form" style={{ maxWidth: 800 }}>
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Thuế suất VAT mặc định"
                  name="defaultVat"
                >
                  <Select>
                    <Option value="0">0%</Option>
                    <Option value="5">5%</Option>
                    <Option value="8">8%</Option>
                    <Option value="10">10%</Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item label="Đơn vị tiền tệ">
                  <div style={{ display: 'flex', alignItems: 'center', height: 32 }}>
                    <span
                      style={{
                        display: 'inline-block',
                        backgroundColor: '#f0f5ff',
                        color: '#1d39c4',
                        border: '1px solid #adc6ff',
                        borderRadius: 6,
                        padding: '3px 12px',
                        fontSize: 13,
                        fontWeight: 500,
                      }}
                    >
                      VNĐ — Đồng Việt Nam
                    </span>
                  </div>
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item label="Số tài khoản ngân hàng" name="bankAccount">
                  <Input placeholder="Số tài khoản" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item label="Tên ngân hàng" name="bankName">
                  <Input placeholder="Tên ngân hàng" />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item label="Thông tin tài khoản ngân hàng đầy đủ (in trên hóa đơn)" name="bankInfo">
              <TextArea rows={3} placeholder="VD: Ngân hàng VCB - STK: 001100223344 - CTK: CÔNG TY TNHH VNPT-IT" />
            </Form.Item>
          </div>
        </div>
      )
    },
    {
      key: 'billing',
      label: 'Cơ chế chốt cước',
      children: (
        <div className="tab-content">
          <h3 className="section-title" style={{ fontSize: 18, fontWeight: 600, color: '#262626', marginBottom: 16, marginTop: 0 }}>Cấu hình tự động hóa</h3>
          <p className="section-desc" style={{ color: '#8c8c8c', marginBottom: 24 }}>Thiết lập các tham số để hệ thống tự động quét và sinh hóa đơn chu kỳ.</p>

          <div className="settings-form" style={{ maxWidth: 800 }}>
            <Form.Item label="Ngày chốt cước hàng tháng" name="billingDay">
              <Space>
                <InputNumber min={1} max={28} style={{ width: 150 }} />
                <span className="inline-help" style={{ color: '#8c8c8c' }}> Hệ thống sẽ tự động quét các thuê bao vào ngày này mỗi tháng.</span>
              </Space>
            </Form.Item>

            <Form.Item label="Tự động hóa thông báo">
              <Form.Item name="autoSendEmail" valuePropName="checked" noStyle>
                <Checkbox>
                  Tự động gửi email thông báo cước cho khách hàng sau khi phát hành hóa đơn
                </Checkbox>
              </Form.Item>
              <br />
              <Form.Item name="autoSuspend" valuePropName="checked" noStyle>
                <Checkbox style={{ marginTop: 8 }}>
                  Tự động tạm ngừng dịch vụ nếu nợ cước quá 15 ngày
                </Checkbox>
              </Form.Item>
            </Form.Item>
          </div>
        </div>
      )
    }
  ];

  return (
    <div className="page-container" style={{ paddingBottom: 24 }}>
      <Breadcrumb className="page-breadcrumb">
        <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
        <Breadcrumb.Item>Hệ thống</Breadcrumb.Item>
        <Breadcrumb.Item>Cấu hình hệ thống</Breadcrumb.Item>
      </Breadcrumb>

      <div className="page-header">
        <h2 className="page-title">Cấu hình hệ thống</h2>
      </div>

      <Spin spinning={loading}>
        {/* Tabs Container */}
        <Card bordered={false} className="tabs-card" style={{ minHeight: 500, overflow: 'hidden' }}>
          <Form
            form={form}
            layout="vertical"
            initialValues={settings}
          >
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              tabPosition={isMobile ? 'top' : 'left'}
              tabBarStyle={isMobile ? { padding: '8px 16px 0', marginBottom: 0 } : undefined}
              items={tabItems}
              style={{ minHeight: 400 }}
            />
          </Form>

          <Divider style={{ margin: 0 }} />
          <div className="settings-footer" style={{ padding: '16px 24px', display: 'flex', justifyContent: 'flex-end', background: '#fff' }}>
            <Space>
              <Button onClick={handleCancel}>Hoàn tác</Button>
              <Button type="primary" loading={isSaving} onClick={handleSave}>Lưu cấu hình</Button>
            </Space>
          </div>
        </Card>
      </Spin>
    </div>
  );
}
