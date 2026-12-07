import { useState, useMemo, useEffect, useCallback } from 'react';
import { 
  Breadcrumb, 
  Input, 
  Select, 
  Button, 
  Card, 
  Table, 
  Tag, 
  Space, 
  Tooltip, 
  Modal, 
  Form, 
  Steps, 
  InputNumber, 
  Radio, 
  message,
  Spin
} from 'antd';
import { 
  SearchOutlined, 
  PlusOutlined, 
  EyeOutlined, 
  DeleteOutlined, 
  ExclamationCircleOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import ExcelExportButton from '@/components/common/ExcelExportButton';
import subscriptionService from '@/services/api/subscription.service';
import customerService from '@/services/api/customer.service';
import catalogService from '@/services/api/catalog.service';
import type { ISubscription, SubscriptionCreatePayload } from '@/types/subscription.types';
import type { ICustomer } from '@/types/customer.types';
import type { IService } from '@/types/service.types';
import { SubscriptionStatus, BillingCycle } from '@/constants/status.constants';

const { Option } = Select;

export default function SubscriptionListView() {
  const [form] = Form.useForm();
  
  // --- STATE: Filters & Data ---
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [subscriptions, setSubscriptions] = useState<ISubscription[]>([]);
  const [loading, setLoading] = useState(false);

  // --- STATE: Dropdown data for Modal ---
  const [customers, setCustomers] = useState<ICustomer[]>([]);
  const [services, setServices] = useState<IService[]>([]);
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);

  // --- STATE: Modal & Steps ---
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);
  const [viewingRecord, setViewingRecord] = useState<ISubscription | null>(null);
  const [currentStep, setCurrentStep] = useState(0);

  // For real-time updates inside wizard
  const [contractedPrice, setContractedPrice] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // --- HELPERS ---
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value || 0);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('vi-VN');
    } catch {
      return dateStr;
    }
  };

  const getStatusColor = (status: SubscriptionStatus) => {
    const colorMap: Record<SubscriptionStatus, string> = {
      [SubscriptionStatus.ACTIVE]: 'green',
      [SubscriptionStatus.EXPIRING]: 'orange',
      [SubscriptionStatus.CANCELLED]: 'default'
    };
    return colorMap[status] || 'default';
  };

  const getStatusLabel = (status: SubscriptionStatus) => {
    const labelMap: Record<SubscriptionStatus, string> = {
      [SubscriptionStatus.ACTIVE]: 'Đang hoạt động',
      [SubscriptionStatus.EXPIRING]: 'Sắp hết hạn',
      [SubscriptionStatus.CANCELLED]: 'Đã hủy'
    };
    return labelMap[status] || status;
  };

  // --- FETCH SUBSCRIPTIONS ---
  const fetchSubscriptions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await subscriptionService.getSubscriptions(0, 500);
      setSubscriptions(res.content);
    } catch (err: any) {
      message.error(err.message || 'Không thể tải danh sách thuê bao');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  // Load Customers & Services when opening Modal
  const loadDropdownOptions = async () => {
    setLoadingDropdowns(true);
    try {
      const [custRes, srvRes] = await Promise.all([
        customerService.getCustomers(0, 500),
        catalogService.getServices(0, 500),
      ]);
      setCustomers(custRes.content);
      setServices(srvRes.content);
    } catch (err: any) {
      message.error('Không thể tải danh sách khách hàng và dịch vụ');
    } finally {
      setLoadingDropdowns(false);
    }
  };

  // --- COMPUTED: Filtered Data ---
  const filteredSubscriptions = useMemo(() => {
    return subscriptions.filter(sub => {
      const query = searchQuery.toLowerCase().trim();
      const matchSearch = !query || 
        (sub.customerName?.toLowerCase().includes(query) ?? false) || 
        (sub.serviceName?.toLowerCase().includes(query) ?? false);
        
      const matchStatus = !filterStatus || sub.status === filterStatus;
      
      return matchSearch && matchStatus;
    });
  }, [subscriptions, searchQuery, filterStatus]);

  // Excel export data
  const excelData = useMemo(() => {
    return filteredSubscriptions.map(s => ({
      'Khách hàng': s.customerName,
      'Dịch vụ': s.serviceName,
      'Chu kỳ': s.cycle === BillingCycle.MONTHLY ? 'Hàng tháng' : (s.cycle === BillingCycle.QUARTERLY ? 'Hàng quý' : 'Hàng năm'),
      'Giá thỏa thuận': s.contractedPrice,
      'Ngày bắt đầu': s.startDate,
      'Chốt cước tiếp theo': s.nextBillDate,
      'Trạng thái': getStatusLabel(s.status),
    }));
  }, [filteredSubscriptions]);

  // --- ACTIONS ---
  const showModal = () => {
    setIsViewMode(false);
    setViewingRecord(null);
    setCurrentStep(0);
    setContractedPrice(0);
    form.resetFields();
    
    // Default today date format YYYY-MM-DD
    const today = new Date().toISOString().split('T')[0];
    form.setFieldsValue({
      customerId: undefined,
      serviceId: undefined,
      contractedPrice: 0,
      cycle: BillingCycle.MONTHLY,
      startDate: today,
    });
    
    setIsModalVisible(true);
    loadDropdownOptions();
  };

  const handleView = (record: ISubscription) => {
    setIsViewMode(true);
    setViewingRecord(record);
    form.setFieldsValue({
      customerId: record.customerId,
      serviceId: record.serviceId,
      contractedPrice: record.contractedPrice,
      cycle: record.cycle,
      startDate: record.startDate,
    });
    setContractedPrice(record.contractedPrice);
    setIsModalVisible(true);
  };

  const closeModal = () => {
    setIsModalVisible(false);
    setIsViewMode(false);
    setViewingRecord(null);
  };

  const handleSelectService = (serviceId: string) => {
    const selected = services.find(s => String(s.id) === String(serviceId));
    if (selected) {
      const price = Number(selected.price) || 0;
      setContractedPrice(price);
      form.setFieldsValue({ contractedPrice: price });
    }
  };

  const nextStep = () => {
    let fieldsToValidate: string[] = [];
    if (currentStep === 0) fieldsToValidate = ['customerId'];
    if (currentStep === 1) fieldsToValidate = ['serviceId'];
    if (currentStep === 2) fieldsToValidate = ['contractedPrice', 'cycle'];

    form.validateFields(fieldsToValidate).then(() => {
      if (currentStep < 3) {
        setCurrentStep(prev => prev + 1);
      }
    }).catch(() => {
      // Form validation failed - Ant Design highlights invalid fields automatically
    });
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSave = async () => {
    try {
      await form.validateFields();
      const values = form.getFieldsValue(true);
      setSubmitting(true);

      const payload: SubscriptionCreatePayload = {
        customerId: Number(values.customerId),
        serviceId: Number(values.serviceId),
        billingCycle: values.cycle as BillingCycle,
        contractedPrice: Number(values.contractedPrice ?? contractedPrice),
        startDate: values.startDate || new Date().toISOString().split('T')[0],
      };

      await subscriptionService.createSubscription(payload);
      message.success('Đăng ký thuê bao dịch vụ mới thành công!');
      closeModal();
      fetchSubscriptions();
    } catch (err: any) {
      message.error(err.message || 'Đăng ký thuê bao thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmCancel = (record: ISubscription) => {
    Modal.confirm({
      title: 'Xác nhận hủy thuê bao',
      icon: <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />,
      content: `Bạn có chắc chắn muốn hủy gói thuê bao "${record.serviceName}" của khách hàng "${record.customerName}"? Thao tác này sẽ ngừng phát sinh cước trong các kỳ tiếp theo.`,
      okText: 'Hủy thuê bao',
      okType: 'danger',
      cancelText: 'Đóng',
      onOk: async () => {
        try {
          if (!record.id) return;
          await subscriptionService.cancelSubscription(record.id);
          message.success('Đã hủy gói thuê bao thành công!');
          fetchSubscriptions();
        } catch (err: any) {
          message.error(err.message || 'Không thể hủy thuê bao');
        }
      },
    });
  };

  // --- TABLE COLUMNS ---
  const columns = [
    { 
      title: 'Khách hàng', 
      dataIndex: 'customerName', 
      key: 'customer', 
      width: '25%',
      render: (text: string) => <span style={{ fontWeight: 600, color: '#1890ff' }}>{text}</span>
    },
    { 
      title: 'Dịch vụ', 
      dataIndex: 'serviceName', 
      key: 'service', 
      width: '20%',
      render: (text: string) => <span style={{ fontWeight: 500, color: '#262626' }}>{text}</span>
    },
    { 
      title: 'Chu kỳ cước', 
      dataIndex: 'cycle', 
      key: 'cycle', 
      width: '12%', 
      align: 'center' as const,
      render: (cycle: BillingCycle) => {
        if (cycle === BillingCycle.MONTHLY) return <Tag color="blue">Hàng tháng</Tag>;
        if (cycle === BillingCycle.QUARTERLY) return <Tag color="purple">Hàng quý</Tag>;
        return <Tag color="magenta">Hàng năm</Tag>;
      }
    },
    { 
      title: 'Giá thỏa thuận', 
      dataIndex: 'contractedPrice', 
      key: 'price', 
      width: '15%', 
      align: 'right' as const,
      render: (val: number) => (
        <span style={{ fontWeight: 600, color: '#f5222d' }}>{formatCurrency(val)}</span>
      )
    },
    { 
      title: 'Bắt đầu', 
      dataIndex: 'startDate', 
      key: 'startDate', 
      width: '10%',
      render: (d: string) => formatDate(d)
    },
    { 
      title: 'Chốt cước tiếp', 
      dataIndex: 'nextBillDate', 
      key: 'nextBillDate', 
      width: '10%',
      render: (d: string) => formatDate(d)
    },
    { 
      title: 'Trạng thái', 
      dataIndex: 'status', 
      key: 'status', 
      width: '10%', 
      align: 'center' as const,
      render: (status: SubscriptionStatus) => (
        <Tag color={getStatusColor(status)}>
          {getStatusLabel(status)}
        </Tag>
      )
    },
    { 
      title: 'Thao tác', 
      key: 'actions', 
      width: '8%', 
      align: 'center' as const,
      render: (_: any, record: ISubscription) => (
        <Space size="small">
          <Tooltip title="Xem chi tiết">
            <Button type="text" size="small" onClick={() => handleView(record)} style={{ color: '#1890ff' }}>
              <EyeOutlined />
            </Button>
          </Tooltip>
          <Tooltip title={record.status !== SubscriptionStatus.CANCELLED ? 'Hủy thuê bao' : 'Thuê bao này đã bị hủy'}>
            <Button 
              type="text" 
              size="small" 
              disabled={record.status === SubscriptionStatus.CANCELLED}
              onClick={() => confirmCancel(record)}
              style={{ color: record.status !== SubscriptionStatus.CANCELLED ? '#f5222d' : undefined }}
            >
              <DeleteOutlined />
            </Button>
          </Tooltip>
        </Space>
      )
    }
  ];

  const wizardItems = [
    { title: 'Khách hàng' },
    { title: 'Dịch vụ' },
    { title: 'Cước phí' },
    { title: 'Thời gian' }
  ];

  return (
    <div className="page-container">
      {/* Breadcrumb */}
      <Breadcrumb className="page-breadcrumb">
        <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
        <Breadcrumb.Item>Khách hàng (CRM)</Breadcrumb.Item>
        <Breadcrumb.Item>Quản lý Thuê bao</Breadcrumb.Item>
      </Breadcrumb>

      {/* Page Header Area */}
      <div className="page-header">
        <h2 className="page-title">Quản lý Hợp đồng & Thuê bao Dịch vụ</h2>
        
        <div className="filter-actions" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên KH, dịch vụ..."
            style={{ width: 260 }}
            allowClear
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
          />

          <Select
            value={filterStatus}
            onChange={val => setFilterStatus(val)}
            placeholder="Trạng thái"
            style={{ width: 170 }}
            allowClear
          >
            <Option value="">Tất cả trạng thái</Option>
            <Option value="ACTIVE">Đang hoạt động</Option>
            <Option value="EXPIRING">Sắp hết hạn</Option>
            <Option value="CANCELLED">Đã hủy</Option>
          </Select>

          <Button icon={<ReloadOutlined />} onClick={fetchSubscriptions}>Làm mới</Button>
          <ExcelExportButton 
            data={excelData} 
            filename="Danh_sach_thue_bao" 
            sheetName="Thuê bao"
            columnWidths={[{ wch: 30 }, { wch: 25 }, { wch: 15 }, { wch: 18 }, { wch: 15 }, { wch: 18 }, { wch: 15 }]}
          />
          <Button type="primary" onClick={showModal} icon={<PlusOutlined />}>
            Đăng ký dịch vụ
          </Button>
        </div>
      </div>

      {/* Data Table */}
      <Card bordered={false} className="table-card">
        <Table
          columns={columns}
          dataSource={filteredSubscriptions}
          rowKey={(record) => record.id || Math.random().toString()}
          loading={loading}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 1000 }}
        />
      </Card>

      {/* Modal Đăng ký Thuê bao */}
      <Modal
        open={isModalVisible}
        title={isViewMode ? 'Chi tiết Thuê bao dịch vụ' : 'Đăng ký Thuê bao mới'}
        width={680}
        centered
        onCancel={closeModal}
        footer={
          <div style={{ textAlign: 'right', paddingTop: 10 }}>
            {isViewMode ? (
              <Button onClick={closeModal}>Đóng</Button>
            ) : (
              <Space>
                <Button onClick={closeModal}>Hủy</Button>
                {currentStep > 0 && <Button onClick={prevStep}>Quay lại</Button>}
                {currentStep < 3 ? (
                  <Button type="primary" onClick={nextStep}>Tiếp tục</Button>
                ) : (
                  <Button 
                    type="primary" 
                    onClick={handleSave} 
                    loading={submitting}
                    style={{ backgroundColor: '#1890ff' }}
                  >
                    Hoàn tất đăng ký
                  </Button>
                )}
              </Space>
            )}
          </div>
        }
      >
        {!isViewMode && (
          <Steps 
            current={currentStep} 
            size="small" 
            style={{ marginBottom: 32, padding: '0 16px' }}
            items={wizardItems}
          />
        )}

        <Spin spinning={loadingDropdowns}>
          <Form 
            form={form} 
            layout="vertical" 
            disabled={isViewMode}
          >
            {/* Step 1: Chọn Khách hàng */}
            {(isViewMode || currentStep === 0) && (
              <Form.Item 
                label="Chọn Khách hàng" 
                name="customerId" 
                rules={[{ required: true, message: 'Vui lòng chọn khách hàng!' }]}
              >
                <Select 
                  showSearch 
                  placeholder="Tìm và chọn khách hàng..."
                  filterOption={(input, option) =>
                    (option?.children as unknown as string || '').toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {customers.map(c => (
                    <Option key={c.id} value={c.id}>
                      {c.name} {c.email ? `(${c.email})` : (c.phone ? `(${c.phone})` : '')}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            )}

            {/* Step 2: Chọn Dịch vụ */}
            {(isViewMode || currentStep === 1) && (
              <Form.Item 
                label="Chọn Gói Dịch vụ" 
                name="serviceId" 
                rules={[{ required: true, message: 'Vui lòng chọn dịch vụ!' }]}
              >
                <Select 
                  showSearch 
                  placeholder="Tìm và chọn dịch vụ..."
                  onChange={(val) => handleSelectService(String(val))}
                  filterOption={(input, option) =>
                    (option?.children as unknown as string || '').toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {services.map(s => (
                    <Option key={s.id} value={s.id}>
                      {s.name} - {formatCurrency(s.price)}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            )}

            {/* Step 3: Thiết lập cước */}
            {(isViewMode || currentStep === 2) && (
              <>
                <Form.Item 
                  label="Giá thỏa thuận theo hợp đồng (VNĐ)" 
                  name="contractedPrice" 
                  rules={[{ required: true, message: 'Vui lòng nhập giá cước thỏa thuận!' }]}
                >
                  <InputNumber 
                    style={{ width: '100%' }}
                    formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value ? Number(value.replace(/\$\s?|(,*)/g, '')) : 0}
                    onChange={(val) => setContractedPrice(Number(val) || 0)}
                  />
                </Form.Item>
                {!isViewMode && (
                  <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: -16, marginBottom: 16 }}>
                    Hệ thống tự động điền giá gốc của dịch vụ, bạn có thể điều chỉnh nếu có chiết khấu riêng.
                  </div>
                )}
                
                <Form.Item 
                  label="Chu kỳ tính cước" 
                  name="cycle"
                  rules={[{ required: true, message: 'Vui lòng chọn chu kỳ!' }]}
                >
                  <Radio.Group>
                    <Radio.Button value="MONTHLY">Hàng tháng</Radio.Button>
                    <Radio.Button value="QUARTERLY">Hàng quý</Radio.Button>
                    <Radio.Button value="YEARLY">Hàng năm</Radio.Button>
                  </Radio.Group>
                </Form.Item>
              </>
            )}

            {/* Step 4: Thiết lập thời gian */}
            {(isViewMode || currentStep === 3) && (
              <>
                <Form.Item 
                  label="Ngày bắt đầu hiệu lực (YYYY-MM-DD)" 
                  name="startDate" 
                  rules={[{ required: true, message: 'Vui lòng chọn ngày bắt đầu!' }]}
                >
                  <Input type="date" style={{ width: '100%' }} />
                </Form.Item>
                <div style={{ backgroundColor: '#f6ffed', border: '1px solid #b7eb8f', padding: 16, borderRadius: 6, marginTop: 16 }}>
                  <h4 style={{ margin: '0 0 10px 0', color: '#52c41a' }}>Tóm tắt gói đăng ký:</h4>
                  <p style={{ marginBottom: 6 }}>
                    Khách hàng: <strong>{customers.find(c => String(c.id) === String(form.getFieldValue('customerId')))?.name || viewingRecord?.customerName || '-'}</strong>
                  </p>
                  <p style={{ marginBottom: 6 }}>
                    Dịch vụ: <strong>{services.find(s => String(s.id) === String(form.getFieldValue('serviceId')))?.name || viewingRecord?.serviceName || '-'}</strong>
                  </p>
                  <p style={{ margin: 0 }}>
                    Cước mỗi kỳ: <strong style={{ color: '#f5222d', fontSize: 16 }}>{formatCurrency(contractedPrice || 0)}</strong>
                  </p>
                </div>
              </>
            )}
          </Form>
        </Spin>
      </Modal>
    </div>
  );
}
