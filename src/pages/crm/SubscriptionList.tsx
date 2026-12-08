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
  Row,
  Col,
  Descriptions,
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
import type { ISubscription, ISubscriptionItem, SubscriptionCreatePayload } from '@/types/subscription.types';
import type { ICustomer } from '@/types/customer.types';
import type { IService } from '@/types/service.types';
import { CustomerStatus, SubscriptionStatus, BillingCycle } from '@/constants/status.constants';

const { Option } = Select;

interface DraftItemRow {
  serviceId?: number | string;
  quantity?: number;
  unitPrice?: number;
}

export default function SubscriptionListView() {
  const [form] = Form.useForm();
  const watchedItems: DraftItemRow[] = Form.useWatch('items', form) || [];
  const watchedStartDate: string | undefined = Form.useWatch('startDate', form);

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
  const [submitting, setSubmitting] = useState(false);
  const [totalPreview, setTotalPreview] = useState(0);

  // --- HELPERS ---
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value || 0);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('vi-VN');
    } catch {
      return dateStr;
    }
  };

  const getCycleLabel = (cycle: BillingCycle) => {
    if (cycle === BillingCycle.MONTHLY) return 'Hàng tháng';
    if (cycle === BillingCycle.QUARTERLY) return 'Hàng quý';
    return 'Hàng năm';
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

  const loadDropdownOptions = async () => {
    setLoadingDropdowns(true);
    try {
      const [custRes, srvRes] = await Promise.all([
        customerService.getCustomers(0, 500),
        catalogService.getServices(0, 500, undefined, true),
      ]);
      // Ẩn khách hàng đang bị tạm ngưng (SUSPENDED) do nợ quá hạn; giữ LEAD/ACTIVE/CHURNED (hỗ trợ Win-back)
      setCustomers(custRes.content.filter(c => c.status !== CustomerStatus.SUSPENDED));
      setServices(srvRes.content);
    } catch {
      message.error('Không thể tải danh sách khách hàng và dịch vụ');
    } finally {
      setLoadingDropdowns(false);
    }
  };

  const recalcTotal = () => {
    const items: DraftItemRow[] = form.getFieldValue('items') || [];
    const total = items.reduce((sum, item) => {
      const qty = Number(item?.quantity) || 0;
      const price = Number(item?.unitPrice) || 0;
      return sum + qty * price;
    }, 0);
    setTotalPreview(total);
  };

  // --- COMPUTED: Filtered Data ---
  const filteredSubscriptions = useMemo(() => {
    return subscriptions.filter(sub => {
      const query = searchQuery.toLowerCase().trim();
      const matchCustomer = sub.customerName?.toLowerCase().includes(query) ?? false;
      const matchService =
        (sub.serviceName?.toLowerCase().includes(query) ?? false) ||
        sub.items.some(it => it.serviceName.toLowerCase().includes(query));
      const matchSearch = !query || matchCustomer || matchService;
      const matchStatus = !filterStatus || sub.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [subscriptions, searchQuery, filterStatus]);

  const excelData = useMemo(() => {
    return filteredSubscriptions.map(s => ({
      'Khách hàng': s.customerName,
      'Dịch vụ (Gói x SL)': s.items.length > 0
        ? s.items.map(it => `${it.serviceName} (x${it.quantity})`).join('; ')
        : s.serviceName,
      'Chu kỳ': getCycleLabel(s.cycle),
      'Tổng cước/kỳ': s.contractedPrice,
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
    setTotalPreview(0);
    form.resetFields();

    const today = new Date().toISOString().split('T')[0];
    form.setFieldsValue({
      customerId: undefined,
      cycle: BillingCycle.MONTHLY,
      startDate: today,
      endDate: undefined,
      items: [{ serviceId: undefined, quantity: 1, unitPrice: 0 }],
    });

    setIsModalVisible(true);
    loadDropdownOptions();
  };

  const handleView = (record: ISubscription) => {
    setIsViewMode(true);
    setViewingRecord(record);
    setIsModalVisible(true);
  };

  const closeModal = () => {
    setIsModalVisible(false);
    setIsViewMode(false);
    setViewingRecord(null);
  };

  const handleSelectItemService = (serviceId: string | number, index: number) => {
    const selected = services.find(s => String(s.id) === String(serviceId));
    if (selected) {
      const items: DraftItemRow[] = [...(form.getFieldValue('items') || [])];
      items[index] = {
        ...items[index],
        serviceId: selected.id,
        quantity: items[index]?.quantity || 1,
        unitPrice: Number(selected.price) || 0,
      };
      form.setFieldsValue({ items });
      recalcTotal();
    }
  };

  const nextStep = async () => {
    try {
      if (currentStep === 0) {
        await form.validateFields(['customerId', 'cycle', 'startDate']);
      } else if (currentStep === 1) {
        await form.validateFields();
        const items: DraftItemRow[] = form.getFieldValue('items') || [];
        if (items.length === 0) {
          message.warning('Vui lòng thêm ít nhất 1 dịch vụ!');
          return;
        }
        recalcTotal();
      }
      setCurrentStep(prev => Math.min(prev + 1, 2));
    } catch {
      // Validation errors highlighted by Ant Design
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  const handleSave = async () => {
    try {
      await form.validateFields();
      const values = form.getFieldsValue(true);
      const rawItems: DraftItemRow[] = values.items || [];

      if (rawItems.length === 0) {
        message.error('Thuê bao phải có ít nhất 1 dịch vụ!');
        return;
      }

      setSubmitting(true);
      const payload: SubscriptionCreatePayload = {
        customerId: Number(values.customerId),
        billingCycle: values.cycle as BillingCycle,
        startDate: values.startDate || new Date().toISOString().split('T')[0],
        endDate: values.endDate || undefined,
        items: rawItems.map(it => ({
          serviceId: Number(it.serviceId),
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unitPrice) || 0,
        })),
      };

      await subscriptionService.createSubscription(payload);
      message.success('Đăng ký thuê bao dịch vụ mới thành công!');
      closeModal();
      fetchSubscriptions();
    } catch (err: any) {
      message.error(err.response?.data?.message || err.message || 'Đăng ký thuê bao thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmCancel = (record: ISubscription) => {
    Modal.confirm({
      title: 'Xác nhận hủy thuê bao',
      icon: <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />,
      content: `Bạn có chắc chắn muốn hủy hợp đồng thuê bao của khách hàng "${record.customerName}"? Thao tác này sẽ ngừng phát sinh cước trong các kỳ tiếp theo.`,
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
          message.error(err.response?.data?.message || err.message || 'Không thể hủy thuê bao');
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
      width: '22%',
      render: (text: string) => <span style={{ fontWeight: 600, color: '#1890ff' }}>{text}</span>
    },
    {
      title: 'Dịch vụ trong hợp đồng',
      key: 'services',
      width: '26%',
      render: (_: any, record: ISubscription) => {
        const items = record.items || [];
        if (items.length === 0) {
          return <span style={{ fontWeight: 500 }}>{record.serviceName}</span>;
        }
        const first = items[0];
        const extraCount = items.length - 1;
        const tooltipContent = (
          <div>
            {items.map((it, idx) => (
              <div key={idx}>
                • {it.serviceName} × {it.quantity} ({formatCurrency(it.amount)})
              </div>
            ))}
          </div>
        );
        return (
          <Tooltip title={items.length > 1 ? tooltipContent : undefined}>
            <div>
              <span style={{ fontWeight: 500, color: '#262626' }}>{first.serviceName}</span>
              {first.quantity > 1 && (
                <Tag color="cyan" style={{ marginLeft: 6 }}>×{first.quantity}</Tag>
              )}
              {extraCount > 0 && (
                <Tag color="geekblue" style={{ marginLeft: 6 }}>+{extraCount} dịch vụ khác</Tag>
              )}
            </div>
          </Tooltip>
        );
      }
    },
    {
      title: 'Chu kỳ cước',
      dataIndex: 'cycle',
      key: 'cycle',
      width: '11%',
      align: 'center' as const,
      render: (cycle: BillingCycle) => {
        if (cycle === BillingCycle.MONTHLY) return <Tag color="blue">Hàng tháng</Tag>;
        if (cycle === BillingCycle.QUARTERLY) return <Tag color="purple">Hàng quý</Tag>;
        return <Tag color="magenta">Hàng năm</Tag>;
      }
    },
    {
      title: 'Tổng cước / kỳ',
      dataIndex: 'contractedPrice',
      key: 'price',
      width: '13%',
      align: 'right' as const,
      render: (val: number) => (
        <span style={{ fontWeight: 600, color: '#f5222d' }}>{formatCurrency(val)}</span>
      )
    },
    {
      title: 'Bắt đầu',
      dataIndex: 'startDate',
      key: 'startDate',
      width: '9%',
      render: (d: string) => formatDate(d)
    },
    {
      title: 'Chốt cước tiếp',
      dataIndex: 'nextBillDate',
      key: 'nextBillDate',
      width: '9%',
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
          <Tooltip title="Xem chi tiết hợp đồng">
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

  const wizardSteps = [
    { title: 'Khách hàng & Chu kỳ' },
    { title: 'Dịch vụ & Số lượng' },
    { title: 'Xác nhận' }
  ];

  const detailItemColumns = [
    { title: 'Dịch vụ', dataIndex: 'serviceName', key: 'serviceName', render: (v: string) => <strong>{v}</strong> },
    { title: 'SL', dataIndex: 'quantity', key: 'quantity', align: 'center' as const, width: 65 },
    { title: 'Đơn giá', dataIndex: 'unitPrice', key: 'unitPrice', align: 'right' as const, render: (v: number) => formatCurrency(v) },
    { title: 'Thành tiền', dataIndex: 'amount', key: 'amount', align: 'right' as const, render: (v: number) => <strong style={{ color: '#f5222d' }}>{formatCurrency(v)}</strong> },
  ];

  // Build summary rows for Step 3 confirmation
  const draftAllValues = form.getFieldsValue(true);
  const draftItems: ISubscriptionItem[] = (draftAllValues.items || []).map((it: DraftItemRow, idx: number) => {
    const svc = services.find(s => String(s.id) === String(it?.serviceId));
    const qty = Number(it?.quantity) || 1;
    const unitPrice = Number(it?.unitPrice) || 0;
    return {
      id: String(idx),
      serviceId: Number(it?.serviceId) || 0,
      serviceName: svc?.name || 'Chưa chọn',
      quantity: qty,
      unitPrice,
      amount: qty * unitPrice,
    };
  });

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
            columnWidths={[{ wch: 28 }, { wch: 36 }, { wch: 15 }, { wch: 18 }, { wch: 15 }, { wch: 18 }, { wch: 15 }]}
          />
          <Button type="primary" onClick={showModal} icon={<PlusOutlined />}>
            Đăng ký thuê bao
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
          scroll={{ x: 1050 }}
        />
      </Card>

      {/* Modal Đăng ký / Xem chi tiết Thuê bao */}
      <Modal
        open={isModalVisible}
        title={isViewMode ? `Chi tiết Hợp đồng Thuê bao #${viewingRecord?.id || ''}` : 'Đăng ký Hợp đồng Thuê bao mới'}
        width={760}
        centered
        onCancel={closeModal}
        footer={
          <div style={{ textAlign: 'right', paddingTop: 10 }}>
            {isViewMode ? (
              <Button type="primary" onClick={closeModal}>Đóng</Button>
            ) : (
              <Space>
                <Button onClick={closeModal}>Hủy</Button>
                {currentStep > 0 && <Button onClick={prevStep}>Quay lại</Button>}
                {currentStep < 2 ? (
                  <Button type="primary" onClick={nextStep}>Tiếp tục</Button>
                ) : (
                  <Button
                    type="primary"
                    onClick={handleSave}
                    loading={submitting}
                  >
                    Hoàn tất đăng ký
                  </Button>
                )}
              </Space>
            )}
          </div>
        }
      >
        {isViewMode && viewingRecord ? (
          <div>
            <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Khách hàng" span={2}>
                <strong style={{ color: '#1890ff' }}>{viewingRecord.customerName}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Chu kỳ cước">
                <Tag color="blue">{getCycleLabel(viewingRecord.cycle)}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Tag color={getStatusColor(viewingRecord.status)}>{getStatusLabel(viewingRecord.status)}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Ngày bắt đầu">{formatDate(viewingRecord.startDate)}</Descriptions.Item>
              <Descriptions.Item label="Chốt cước tiếp theo">
                <strong>{formatDate(viewingRecord.nextBillDate)}</strong>
              </Descriptions.Item>
              {viewingRecord.endDate && (
                <Descriptions.Item label="Ngày kết thúc" span={2}>
                  {formatDate(viewingRecord.endDate)}
                </Descriptions.Item>
              )}
            </Descriptions>

            <h4 style={{ marginBottom: 8 }}>Danh sách dịch vụ đăng ký ({viewingRecord.items.length} dòng):</h4>
            <Table
              columns={detailItemColumns}
              dataSource={viewingRecord.items}
              rowKey={(r, idx) => r.id || String(idx)}
              pagination={false}
              size="small"
            />
            <div style={{ textAlign: 'right', marginTop: 12, fontSize: 15 }}>
              Tổng cước mỗi kỳ:{' '}
              <strong style={{ color: '#f5222d', fontSize: 17 }}>
                {formatCurrency(viewingRecord.contractedPrice)}
              </strong>
            </div>
          </div>
        ) : (
          <>
            <Steps
              current={currentStep}
              size="small"
              style={{ marginBottom: 24, padding: '0 16px' }}
              items={wizardSteps}
            />

            <Spin spinning={loadingDropdowns}>
              <Form
                form={form}
                layout="vertical"
                onValuesChange={recalcTotal}
              >
                {/* Step 1: Khách hàng & Chu kỳ */}
                {currentStep === 0 && (
                  <>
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
                        {customers.map(c => {
                          const contact = c.email ? ` (${c.email})` : (c.phone ? ` (${c.phone})` : '');
                          const badge =
                            c.status === CustomerStatus.LEAD
                              ? ' [Tiềm năng]'
                              : c.status === CustomerStatus.CHURNED
                                ? ' [Đã rời bỏ - Tái kích hoạt]'
                                : '';
                          return (
                            <Option key={c.id} value={c.id}>
                              {`${c.name}${contact}${badge}`}
                            </Option>
                          );
                        })}
                      </Select>
                    </Form.Item>

                    <Form.Item
                      label="Chu kỳ tính cước chung cho hợp đồng"
                      name="cycle"
                      rules={[{ required: true, message: 'Vui lòng chọn chu kỳ!' }]}
                    >
                      <Radio.Group>
                        <Radio.Button value={BillingCycle.MONTHLY}>Hàng tháng</Radio.Button>
                        <Radio.Button value={BillingCycle.QUARTERLY}>Hàng quý</Radio.Button>
                        <Radio.Button value={BillingCycle.YEARLY}>Hàng năm</Radio.Button>
                      </Radio.Group>
                    </Form.Item>

                    <Row gutter={16}>
                      <Col xs={24} sm={12}>
                        <Form.Item
                          label="Ngày bắt đầu hiệu lực"
                          name="startDate"
                          rules={[{ required: true, message: 'Vui lòng chọn ngày bắt đầu!' }]}
                        >
                          <Input type="date" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12}>
                        <Form.Item
                          label="Ngày hết hạn hợp đồng (tùy chọn)"
                          name="endDate"
                          dependencies={['startDate']}
                          rules={[
                            ({ getFieldValue }) => ({
                              validator(_, value) {
                                const start = getFieldValue('startDate');
                                if (!value || !start || value >= start) {
                                  return Promise.resolve();
                                }
                                return Promise.reject(new Error('Ngày hết hạn phải lớn hơn hoặc bằng ngày bắt đầu!'));
                              },
                            }),
                          ]}
                        >
                          <Input type="date" min={watchedStartDate} />
                        </Form.Item>
                      </Col>
                    </Row>
                  </>
                )}

                {/* Step 2: Nhiều dịch vụ x Số lượng x Đơn giá */}
                {currentStep === 1 && (
                  <>
                    <div style={{ marginBottom: 12, color: '#595959', fontSize: 13 }}>
                      Bạn có thể gắn <strong>nhiều dịch vụ cùng chu kỳ</strong> và số lượng vào chung một hợp đồng thuê bao. Khi đến kỳ chốt cước, hệ thống sẽ gom toàn bộ vào <strong>1 hóa đơn duy nhất</strong>.
                    </div>

                    <Row gutter={8} style={{ fontWeight: 600, fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>
                      <Col span={11}>Dịch vụ đang kinh doanh</Col>
                      <Col span={4}>Số lượng</Col>
                      <Col span={7}>Đơn giá ký kết (VNĐ)</Col>
                      <Col span={2}></Col>
                    </Row>

                    <Form.List name="items">
                      {(fields, { add, remove }) => (
                        <>
                          {fields.map(({ key, name, ...restField }, idx) => {
                            const otherSelectedIds = new Set(
                              watchedItems
                                .filter((_, i) => i !== name)
                                .map(it => (it?.serviceId != null ? String(it.serviceId) : ''))
                                .filter(Boolean)
                            );
                            const availableServices = services.filter(
                              s => !otherSelectedIds.has(String(s.id))
                            );

                            return (
                              <Row gutter={8} key={key} align="middle" style={{ marginBottom: 10 }}>
                                <Col span={11}>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'serviceId']}
                                    rules={[{ required: true, message: 'Chọn dịch vụ!' }]}
                                    style={{ margin: 0 }}
                                  >
                                    <Select
                                      showSearch
                                      placeholder="Chọn gói dịch vụ..."
                                      onChange={(val) => handleSelectItemService(val, idx)}
                                      filterOption={(input, option) =>
                                        (option?.children as unknown as string || '').toLowerCase().includes(input.toLowerCase())
                                      }
                                    >
                                      {availableServices.map(s => (
                                        <Option key={s.id} value={s.id}>
                                          {`${s.name} (${formatCurrency(s.price)})`}
                                        </Option>
                                      ))}
                                    </Select>
                                  </Form.Item>
                                </Col>
                                <Col span={4}>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'quantity']}
                                    rules={[{ required: true, message: 'Nhập SL!' }]}
                                    style={{ margin: 0 }}
                                  >
                                    <InputNumber min={1} style={{ width: '100%' }} placeholder="SL" />
                                  </Form.Item>
                                </Col>
                                <Col span={7}>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'unitPrice']}
                                    rules={[{ required: true, message: 'Nhập đơn giá!' }]}
                                    style={{ margin: 0 }}
                                  >
                                    <InputNumber
                                      min={0}
                                      style={{ width: '100%' }}
                                      formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                      parser={(v) => (v ? Number(v.replace(/[^\d]/g, '')) : 0) as any}
                                      placeholder="Đơn giá"
                                    />
                                  </Form.Item>
                                </Col>
                                <Col span={2} style={{ textAlign: 'center' }}>
                                  {fields.length > 1 && (
                                    <Button
                                      type="text"
                                      danger
                                      icon={<DeleteOutlined />}
                                      onClick={() => {
                                        remove(name);
                                        setTimeout(recalcTotal, 0);
                                      }}
                                    />
                                  )}
                                </Col>
                              </Row>
                            );
                          })}
                          <Tooltip
                            title={
                              services.length > 0 && fields.length >= services.length
                                ? 'Đã chọn hết toàn bộ dịch vụ đang kinh doanh'
                                : undefined
                            }
                          >
                            <Button
                              type="dashed"
                              block
                              icon={<PlusOutlined />}
                              disabled={services.length > 0 && fields.length >= services.length}
                              onClick={() => add({ serviceId: undefined, quantity: 1, unitPrice: 0 })}
                              style={{ marginTop: 4 }}
                            >
                              Thêm dịch vụ vào thuê bao
                            </Button>
                          </Tooltip>
                        </>
                      )}
                    </Form.List>

                    <div
                      style={{
                        marginTop: 16,
                        padding: '12px 16px',
                        backgroundColor: '#fafafa',
                        border: '1px solid #f0f0f0',
                        borderRadius: 6,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <span style={{ fontWeight: 500 }}>Tổng cước định kỳ (chưa VAT):</span>
                      <strong style={{ color: '#f5222d', fontSize: 17 }}>{formatCurrency(totalPreview)}</strong>
                    </div>
                  </>
                )}

                {/* Step 3: Xác nhận */}
                {currentStep === 2 && (
                  <div>
                    <div style={{ backgroundColor: '#f6ffed', border: '1px solid #b7eb8f', padding: 14, borderRadius: 6, marginBottom: 14 }}>
                      <h4 style={{ margin: '0 0 8px 0', color: '#52c41a' }}>Xác nhận thông tin Hợp đồng Thuê bao</h4>
                      <Row gutter={[16, 6]}>
                        <Col xs={24} sm={12}>
                          Khách hàng:{' '}
                          <strong>
                            {customers.find(c => String(c.id) === String(draftAllValues.customerId))?.name || '-'}
                          </strong>
                        </Col>
                        <Col xs={24} sm={12}>
                          Chu kỳ cước: <Tag color="blue">{getCycleLabel(draftAllValues.cycle)}</Tag>
                        </Col>
                        <Col xs={24} sm={12}>
                          Ngày bắt đầu: <strong>{formatDate(draftAllValues.startDate)}</strong>
                        </Col>
                        {draftAllValues.endDate && (
                          <Col xs={24} sm={12}>
                            Ngày hết hạn: <strong>{formatDate(draftAllValues.endDate)}</strong>
                          </Col>
                        )}
                      </Row>
                    </div>

                    <Table
                      columns={detailItemColumns}
                      dataSource={draftItems}
                      rowKey="id"
                      pagination={false}
                      size="small"
                    />

                    <div style={{ textAlign: 'right', marginTop: 12, fontSize: 15 }}>
                      Tổng cước mỗi kỳ:{' '}
                      <strong style={{ color: '#f5222d', fontSize: 18 }}>{formatCurrency(totalPreview)}</strong>
                    </div>
                  </div>
                )}
              </Form>
            </Spin>
          </>
        )}
      </Modal>
    </div>
  );
}
