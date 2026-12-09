import { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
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
  Row, 
  Col, 
  Statistic, 
  Descriptions,
  Form,
  InputNumber,
  Radio,
  message 
} from 'antd';
import { 
  SearchOutlined, 
  ArrowUpOutlined, 
  EyeOutlined, 
  PrinterOutlined, 
  PlusOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import ExcelExportButton from '@/components/common/ExcelExportButton';
import paymentService from '@/services/api/payment.service';
import invoiceService from '@/services/api/invoice.service';
import type { IPayment, PaymentCreatePayload } from '@/types/payment.types';
import type { IInvoice } from '@/types/invoice.types';
import { PaymentMethod, PaymentStatus, InvoiceStatus } from '@/constants/status.constants';

const { Option } = Select;
const { TextArea } = Input;

export default function PaymentListView() {
  const [form] = Form.useForm();
  const watchedAmount = Form.useWatch('amount', form);
  const watchedMethod = Form.useWatch('method', form);

  // --- STATE: Data & Filters ---
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [payments, setPayments] = useState<IPayment[]>([]);
  const [loading, setLoading] = useState(false);

  // --- STATE: Modal Xem biên lai ---
  const [isReceiptModalVisible, setIsReceiptModalVisible] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<IPayment | null>(null);

  // --- STATE: Modal Ghi nhận thanh toán mới ---
  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [unpaidInvoices, setUnpaidInvoices] = useState<IInvoice[]>([]);
  const [selectedInvoiceSummary, setSelectedInvoiceSummary] = useState<{
    totalAmount: number;
    paidAmount: number;
    remainingAmount: number;
  } | null>(null);
  const [loadingInvoiceBalance, setLoadingInvoiceBalance] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // --- HELPERS ---
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleString('vi-VN');
    } catch {
      return iso;
    }
  };

  const getMethodLabel = (method: PaymentMethod | string) => {
    switch (method) {
      case PaymentMethod.BANK_TRANSFER: return 'Chuyển khoản';
      case PaymentMethod.CASH: return 'Tiền mặt';
      case PaymentMethod.CARD: return 'Thẻ tín dụng / ATM';
      default: return 'Khác';
    }
  };

  // --- FETCH PAYMENTS ---
  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await paymentService.getPayments(0, 500, undefined, searchQuery);
      setPayments(res.content);
    } catch (err: any) {
      message.error(err.response?.data?.message || err.message || 'Không thể tải danh sách thanh toán');
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  // Load unpaid invoices for Create Payment Modal
  const loadUnpaidInvoices = async () => {
    try {
      const [issuedRes, overdueRes] = await Promise.all([
        invoiceService.getInvoices(0, 200, InvoiceStatus.ISSUED),
        invoiceService.getInvoices(0, 200, InvoiceStatus.OVERDUE)
      ]);
      setUnpaidInvoices([...issuedRes.content, ...overdueRes.content]);
    } catch (err: any) {
      message.error('Không thể tải danh sách hóa đơn chờ thanh toán');
    }
  };

  const showCreateModal = () => {
    form.resetFields();
    setSelectedInvoiceSummary(null);
    form.setFieldsValue({
      invoiceId: undefined,
      amount: undefined,
      method: PaymentMethod.BANK_TRANSFER,
      referenceCode: '',
      notes: ''
    });
    setIsCreateModalVisible(true);
    loadUnpaidInvoices();
  };

  const handleInvoiceSelect = async (invoiceId: number) => {
    const inv = unpaidInvoices.find(i => Number(i.id) === invoiceId);
    if (!inv) {
      setSelectedInvoiceSummary(null);
      return;
    }
    setLoadingInvoiceBalance(true);
    try {
      const existingPayments = await paymentService.getPaymentsByInvoice(invoiceId);
      const paidAmount = existingPayments
        .filter(p => p.status === PaymentStatus.CONFIRMED)
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const remainingAmount = Math.max(0, inv.totalAmount - paidAmount);
      setSelectedInvoiceSummary({
        totalAmount: inv.totalAmount,
        paidAmount,
        remainingAmount,
      });
      form.setFieldsValue({ amount: remainingAmount });
    } catch {
      setSelectedInvoiceSummary({
        totalAmount: inv.totalAmount,
        paidAmount: 0,
        remainingAmount: inv.totalAmount,
      });
      form.setFieldsValue({ amount: inv.totalAmount });
    } finally {
      setLoadingInvoiceBalance(false);
    }
  };

  const handleCreatePayment = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const payload: PaymentCreatePayload = {
        invoiceId: Number(values.invoiceId),
        amount: Number(values.amount),
        method: values.method as PaymentMethod,
        referenceCode: values.referenceCode ? values.referenceCode.trim() : undefined,
        notes: values.notes ? values.notes.trim() : undefined,
      };

      await paymentService.createPayment(payload);
      message.success('Ghi nhận thanh toán thành công! Hóa đơn đã được tự động đối soát gạch nợ.');
      setIsCreateModalVisible(false);
      fetchPayments();
    } catch (err: any) {
      message.error(err.response?.data?.message || err.message || 'Ghi nhận thanh toán thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewReceipt = (record: IPayment) => {
    setSelectedPayment(record);
    setIsReceiptModalVisible(true);
  };

  const handlePrint = () => {
    window.print();
  };

  // --- STATS COMPUTATION ---
  const stats = useMemo(() => {
    let totalConfirmed = 0;
    let bankCount = 0;
    let cashCount = 0;

    payments.forEach(p => {
      if (p.status === PaymentStatus.CONFIRMED) {
        totalConfirmed += p.amount;
        if (p.method === PaymentMethod.BANK_TRANSFER) bankCount++;
        if (p.method === PaymentMethod.CASH) cashCount++;
      }
    });

    return { totalConfirmed, bankCount, cashCount };
  }, [payments]);

  // --- FILTERED LIST ---
  const filteredPayments = useMemo(() => {
    return payments.filter(item => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || 
        (item.referenceCode?.toLowerCase().includes(q) ?? false) || 
        (item.invoiceNumber?.toLowerCase().includes(q) ?? false) ||
        (item.customerName?.toLowerCase().includes(q) ?? false);

      const matchMethod = !filterMethod || item.method === filterMethod;
      return matchSearch && matchMethod;
    });
  }, [payments, searchQuery, filterMethod]);

  const excelData = useMemo(() => {
    return filteredPayments.map(item => ({
      'Mã chứng từ': item.referenceCode || `PAY-${item.id}`,
      'Số hóa đơn': item.invoiceNumber,
      'Khách hàng': item.customerName,
      'Số tiền': item.amount,
      'Hình thức': getMethodLabel(item.method),
      'Thời gian': formatDate(item.paidAt),
      'Trạng thái': item.status === PaymentStatus.CONFIRMED ? 'Thành công' : (item.status === PaymentStatus.REJECTED ? 'Từ chối' : 'Đang xử lý')
    }));
  }, [filteredPayments]);

  const columns = [
    { 
      title: 'Mã giao dịch / UNC', 
      dataIndex: 'referenceCode', 
      key: 'referenceCode', 
      width: '16%',
      render: (text: string, r: IPayment) => (
        <span style={{ fontFamily: 'monospace', background: '#f5f5f5', padding: '2px 8px', borderRadius: 4, color: '#262626', fontWeight: 600 }}>
          {text || `PAY-${r.id}`}
        </span>
      )
    },
    { 
      title: 'Hóa đơn', 
      dataIndex: 'invoiceNumber', 
      key: 'invoiceNumber', 
      width: '14%',
      render: (text: string, record: IPayment) => (
        <Link to={`/billing/invoices/${record.invoiceId}`} style={{ fontWeight: 600, color: '#1890ff' }}>
          {text}
        </Link>
      )
    },
    { 
      title: 'Khách hàng', 
      dataIndex: 'customerName', 
      key: 'customerName', 
      width: '20%',
      render: (t: string) => <span style={{ fontWeight: 500 }}>{t}</span>
    },
    { 
      title: 'Số tiền thực thu', 
      dataIndex: 'amount', 
      key: 'amount', 
      width: '15%', 
      align: 'right' as const,
      render: (val: number) => (
        <span style={{ fontWeight: 700, color: '#52c41a', fontSize: 14 }}>
          {formatCurrency(val)}
        </span>
      )
    },
    { 
      title: 'Hình thức', 
      dataIndex: 'method', 
      key: 'method', 
      width: '12%', 
      align: 'center' as const,
      render: (method: PaymentMethod) => (
        <Tag color={method === PaymentMethod.BANK_TRANSFER ? 'blue' : (method === PaymentMethod.CASH ? 'orange' : 'purple')}>
          {getMethodLabel(method)}
        </Tag>
      )
    },
    { 
      title: 'Thời gian thu', 
      dataIndex: 'paidAt', 
      key: 'paidAt', 
      width: '15%', 
      align: 'center' as const,
      render: (d: string) => formatDate(d)
    },
    { 
      title: 'Thao tác', 
      key: 'actions', 
      width: '8%', 
      align: 'center' as const,
      render: (_: any, record: IPayment) => (
        <Space size="small">
          <Tooltip title="Xem phiếu thu">
            <Button type="text" size="small" onClick={() => handleViewReceipt(record)} style={{ color: '#1890ff' }}>
              <EyeOutlined />
            </Button>
          </Tooltip>
        </Space>
      )
    }
  ];

  return (
    <div className="page-container">
      {/* Breadcrumb */}
      <Breadcrumb className="page-breadcrumb">
        <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
        <Breadcrumb.Item>Tài chính & cước</Breadcrumb.Item>
        <Breadcrumb.Item>Quản lý thanh toán</Breadcrumb.Item>
      </Breadcrumb>

      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">Quản lý phiếu thu & lịch sử thanh toán</h2>
        
        <div className="filter-actions" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            onPressEnter={fetchPayments}
            placeholder="Tìm theo Mã GD, HĐ, Khách hàng..."
            style={{ width: 260 }}
            allowClear
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
          />

          <Select 
            value={filterMethod} 
            onChange={val => setFilterMethod(val)} 
            placeholder="Phương thức" 
            style={{ width: 180 }} 
            allowClear
          >
            <Option value="">Tất cả hình thức</Option>
            <Option value="BANK_TRANSFER">Chuyển khoản</Option>
            <Option value="CASH">Tiền mặt</Option>
            <Option value="CARD">Thẻ ngân hàng / Visa</Option>
          </Select>

          <Button icon={<ReloadOutlined />} onClick={fetchPayments}>Làm mới</Button>
          <ExcelExportButton 
            data={excelData} 
            filename="Danh_sach_thanh_toan" 
            sheetName="Thanh toán"
            columnWidths={[{ wch: 18 }, { wch: 15 }, { wch: 25 }, { wch: 18 }, { wch: 15 }, { wch: 20 }, { wch: 15 }]}
          />
          <Button type="primary" onClick={showCreateModal} icon={<PlusOutlined />} style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}>
            Ghi nhận thanh toán
          </Button>
        </div>
      </div>

      {/* Thống kê nhanh */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} md={8}>
          <Card bordered={false} style={{ height: '100%' }}>
            <Statistic 
              title="Tổng thực thu" 
              value={stats.totalConfirmed} 
              formatter={(v) => formatCurrency(Number(v))}
              valueStyle={{ color: '#52c41a', fontWeight: 700 }}
              prefix={<ArrowUpOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card bordered={false} style={{ height: '100%' }}>
            <Statistic 
              title="Chuyển khoản ngân hàng" 
              value={stats.bankCount} 
              suffix="Giao dịch" 
              valueStyle={{ color: '#1890ff', fontWeight: 600 }} 
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card bordered={false} style={{ height: '100%' }}>
            <Statistic 
              title="Tiền mặt tại quầy" 
              value={stats.cashCount} 
              suffix="Giao dịch" 
              valueStyle={{ color: '#faad14', fontWeight: 600 }} 
            />
          </Card>
        </Col>
      </Row>

      {/* Data Table */}
      <Card bordered={false} className="table-card">
        <Table
          columns={columns}
          dataSource={filteredPayments}
          rowKey={(record) => record.id}
          loading={loading}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 1000 }}
        />
      </Card>

      {/* Modal Ghi nhận thanh toán mới */}
      <Modal
        open={isCreateModalVisible}
        title="Ghi nhận phiếu thu / thanh toán mới"
        width={600}
        onCancel={() => setIsCreateModalVisible(false)}
        footer={[
          <Button key="back" onClick={() => setIsCreateModalVisible(false)}>
            Hủy
          </Button>,
          <Button 
            key="submit" 
            type="primary" 
            loading={submitting} 
            onClick={handleCreatePayment}
            style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
          >
            Xác nhận thu tiền & Gạch nợ
          </Button>
        ]}
      >
        <Form form={form} layout="vertical">
          <Form.Item 
            label="Chọn hóa đơn cần thu tiền" 
            name="invoiceId" 
            rules={[{ required: true, message: 'Vui lòng chọn hóa đơn!' }]}
          >
            <Select 
              showSearch 
              placeholder="Chọn hóa đơn đang phát hành hoặc quá hạn..."
              onChange={(val) => handleInvoiceSelect(Number(val))}
              filterOption={(input, option) =>
                (option?.children as unknown as string || '').toLowerCase().includes(input.toLowerCase())
              }
            >
              {unpaidInvoices.map(inv => {
                const statusTag = inv.status === InvoiceStatus.OVERDUE ? ' [QUÁ HẠN]' : ' [Đã phát hành]';
                return (
                  <Option key={inv.id} value={Number(inv.id)}>
                    {`[${inv.invoiceNumber}]${statusTag} - ${inv.customerName} (${formatCurrency(inv.totalAmount)})`}
                  </Option>
                );
              })}
            </Select>
          </Form.Item>

          {selectedInvoiceSummary && (
            <div
              style={{
                backgroundColor: '#fafafa',
                border: '1px solid #f0f0f0',
                borderRadius: 6,
                padding: '10px 14px',
                marginBottom: 16,
                fontSize: 13,
              }}
            >
              <Row gutter={12}>
                <Col span={8}>
                  <div style={{ color: '#8c8c8c', fontSize: 12 }}>Tổng hóa đơn</div>
                  <strong>{formatCurrency(selectedInvoiceSummary.totalAmount)}</strong>
                </Col>
                <Col span={8}>
                  <div style={{ color: '#8c8c8c', fontSize: 12 }}>Đã thu trước đó</div>
                  <strong style={{ color: '#52c41a' }}>{formatCurrency(selectedInvoiceSummary.paidAmount)}</strong>
                </Col>
                <Col span={8}>
                  <div style={{ color: '#8c8c8c', fontSize: 12 }}>Còn phải thu</div>
                  <strong style={{ color: '#f5222d' }}>
                    {loadingInvoiceBalance ? 'Đang tải...' : formatCurrency(selectedInvoiceSummary.remainingAmount)}
                  </strong>
                </Col>
              </Row>
            </div>
          )}

          <Row gutter={16}>
            <Col xs={24} sm={14}>
              <Form.Item 
                label="Số tiền thu (VNĐ)" 
                name="amount" 
                rules={[
                  { required: true, message: 'Nhập số tiền thu!' },
                  {
                    validator: (_, value) => {
                      if (value === undefined || value === null || value === '') return Promise.resolve();
                      const num = Number(value);
                      if (num <= 0) return Promise.reject(new Error('Số tiền thu phải lớn hơn 0!'));
                      if (selectedInvoiceSummary && num > selectedInvoiceSummary.remainingAmount) {
                        return Promise.reject(
                          new Error(`Vượt quá số tiền còn nợ (${formatCurrency(selectedInvoiceSummary.remainingAmount)})!`)
                        );
                      }
                      return Promise.resolve();
                    }
                  }
                ]}
                extra={
                  selectedInvoiceSummary && Number(watchedAmount) > 0 && Number(watchedAmount) <= selectedInvoiceSummary.remainingAmount ? (
                    Number(watchedAmount) < selectedInvoiceSummary.remainingAmount ? (
                      <span style={{ color: '#d46b08', fontSize: 12 }}>
                        Thanh toán một phần — Còn nợ sau giao dịch:{' '}
                        <strong>{formatCurrency(selectedInvoiceSummary.remainingAmount - Number(watchedAmount))}</strong>
                      </span>
                    ) : (
                      <span style={{ color: '#52c41a', fontSize: 12 }}>
                        Thanh toán đủ — Hóa đơn sẽ tự động gạch nợ (Đã thanh toán)
                      </span>
                    )
                  ) : null
                }
              >
                <InputNumber 
                  style={{ width: '100%' }}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(v) => (v ? v.replace(/\$\s?|(,*)/g, '') : '') as any}
                  placeholder="Nhập số tiền"
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={10}>
              <Form.Item 
                label="Hình thức thanh toán" 
                name="method" 
                rules={[{ required: true, message: 'Chọn hình thức!' }]}
              >
                <Select placeholder="Chọn hình thức">
                  <Option value="BANK_TRANSFER">Chuyển khoản</Option>
                  <Option value="CASH">Tiền mặt</Option>
                  <Option value="CARD">Thẻ ngân hàng / Visa</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item 
            label="Mã giao dịch ngân hàng / số chứng từ" 
            name="referenceCode"
            rules={
              watchedMethod === PaymentMethod.CASH
                ? []
                : [{ required: true, message: 'Vui lòng nhập mã giao dịch / số chứng từ ngân hàng!' }]
            }
            extra={
              watchedMethod === PaymentMethod.CASH
                ? 'Không bắt buộc khi thu tiền mặt — nếu để trống hệ thống sẽ tự cấp mã phiếu thu.'
                : 'Bắt buộc đối với Chuyển khoản / Thẻ để kế toán đối soát sao kê.'
            }
          >
            <Input
              placeholder={
                watchedMethod === PaymentMethod.CASH
                  ? 'Để trống để tự sinh mã phiếu thu (VD: PAY-30)...'
                  : 'Ví dụ: VCB-98213891, UNC-0192...'
              }
            />
          </Form.Item>

          <Form.Item label="Ghi chú đối soát" name="notes">
            <TextArea rows={2} placeholder="Nội dung sao kê, tài khoản ngân hàng thụ hưởng..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal Chi tiết Biên lai Thanh toán */}
      <Modal 
        open={isReceiptModalVisible} 
        title="Biên lai thu tiền / chứng từ gạch nợ" 
        footer={[
          <Button key="close" onClick={() => setIsReceiptModalVisible(false)}>
            Đóng
          </Button>,
          <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={handlePrint}>
            In biên lai
          </Button>
        ]} 
        width={560}
        onCancel={() => setIsReceiptModalVisible(false)}
      >
        {selectedPayment && (
          <div style={{ padding: '8px 0' }}>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Mã giao dịch">
                <strong>{selectedPayment.referenceCode || `PAY-${selectedPayment.id}`}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Hóa đơn thanh toán">
                <strong style={{ color: '#1890ff' }}>{selectedPayment.invoiceNumber}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Khách hàng">
                {selectedPayment.customerName}
              </Descriptions.Item>
              <Descriptions.Item label="Số tiền thu">
                <strong style={{ color: '#52c41a', fontSize: 16 }}>{formatCurrency(selectedPayment.amount)}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Hình thức">
                {getMethodLabel(selectedPayment.method)}
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian giao dịch">
                {formatDate(selectedPayment.paidAt)}
              </Descriptions.Item>
              <Descriptions.Item label="Người lập phiếu">
                {selectedPayment.recordedByName || 'Kế toán viên'}
              </Descriptions.Item>
              {selectedPayment.notes && (
                <Descriptions.Item label="Ghi chú">
                  {selectedPayment.notes}
                </Descriptions.Item>
              )}
            </Descriptions>
          </div>
        )}
      </Modal>
    </div>
  );
}
