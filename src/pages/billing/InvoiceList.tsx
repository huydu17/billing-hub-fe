import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
  InputNumber,
  Row,
  Col,
  message,
  Popconfirm,
  Switch,
  Alert,
  Statistic
} from 'antd';
import { 
  SearchOutlined, 
  PlusOutlined, 
  EyeOutlined, 
  CheckCircleOutlined, 
  DeleteOutlined, 
  ReloadOutlined,
  ThunderboltOutlined,
  FilePdfOutlined
} from '@ant-design/icons';
import ExcelExportButton from '@/components/common/ExcelExportButton';
import invoiceService from '@/services/api/invoice.service';
import customerService from '@/services/api/customer.service';
import catalogService from '@/services/api/catalog.service';
import type { IAutoBillingBatchResult, IInvoice, InvoiceCreatePayload } from '@/types/invoice.types';
import type { ICustomer } from '@/types/customer.types';
import type { IService } from '@/types/service.types';
import { CustomerStatus, InvoiceStatus } from '@/constants/status.constants';

const { Option } = Select;
const { TextArea } = Input;

export default function InvoiceListView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form] = Form.useForm();
  const watchedItems: any[] = Form.useWatch('items', form) || [];

  // --- STATE: Filters & Data ---
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [filterStatus, setFilterStatus] = useState<string>('');

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) setSearchQuery(q);
  }, [searchParams]);
  const [invoices, setInvoices] = useState<IInvoice[]>([]);
  const [loading, setLoading] = useState(false);

  // --- STATE: Modal Lập hóa đơn ---
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [customers, setCustomers] = useState<ICustomer[]>([]);
  const [services, setServices] = useState<IService[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // --- STATE: Modal Chốt cước tự động ---
  const [isAutoBillingOpen, setIsAutoBillingOpen] = useState(false);
  const [autoBillingDate, setAutoBillingDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [autoIssueEnabled, setAutoIssueEnabled] = useState(false);
  const [autoBillingLoading, setAutoBillingLoading] = useState(false);
  const [autoBillingResult, setAutoBillingResult] = useState<IAutoBillingBatchResult | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);

  // Tính nháp số tiền
  const [calcSubtotal, setCalcSubtotal] = useState(0);
  const [calcDiscount, setCalcDiscount] = useState(0);
  const [calcTaxAmountTotal, setCalcTaxAmountTotal] = useState(0);

  // --- HELPERS ---
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleDateString('vi-VN');
    } catch {
      return iso;
    }
  };

  const getStatusColor = (status: InvoiceStatus) => {
    switch (status) {
      case InvoiceStatus.PAID: return 'green';
      case InvoiceStatus.ISSUED: return 'blue';
      case InvoiceStatus.DRAFT: return 'default';
      case InvoiceStatus.OVERDUE: return 'red';
      case InvoiceStatus.CANCELLED: return 'volcano';
      default: return 'default';
    }
  };

  const getStatusLabel = (status: InvoiceStatus) => {
    switch (status) {
      case InvoiceStatus.PAID: return 'Đã thanh toán';
      case InvoiceStatus.ISSUED: return 'Đã phát hành';
      case InvoiceStatus.DRAFT: return 'Bản nháp';
      case InvoiceStatus.OVERDUE: return 'Quá hạn';
      case InvoiceStatus.CANCELLED: return 'Đã hủy';
      default: return status;
    }
  };

  // --- FETCH INVOICES ---
  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await invoiceService.getInvoices(0, 500, filterStatus ? filterStatus as InvoiceStatus : undefined, searchQuery);
      setInvoices(res.content);
    } catch (err: any) {
      message.error(err.message || 'Không thể tải danh sách hóa đơn');
    } finally {
      setLoading(false);
    }
  }, [filterStatus, searchQuery]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  // Load Customers & Services for Create Modal
  const loadModalData = async () => {
    try {
      const [custRes, srvRes] = await Promise.all([
        customerService.getCustomers(0, 500),
        catalogService.getServices(0, 500, undefined, true)
      ]);
      // Chỉ cho phép lập hóa đơn mới cho khách hàng đang hoạt động (ACTIVE) hoặc tiềm năng (LEAD)
      setCustomers(
        custRes.content.filter(
          c => c.status !== CustomerStatus.SUSPENDED && c.status !== CustomerStatus.CHURNED
        )
      );
      setServices(srvRes.content);
    } catch (err: any) {
      message.error('Không thể tải danh sách khách hàng và dịch vụ');
    }
  };

  const showCreateModal = () => {
    form.resetFields();
    const today = new Date();
    const dueDate = new Date();
    dueDate.setDate(today.getDate() + 15);

    const periodStr = `${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;

    form.setFieldsValue({
      customerId: undefined,
      billingPeriod: periodStr,
      discount: 0,
      taxRate: 10,
      dueDate: dueDate.toISOString().split('T')[0],
      notes: '',
      items: [
        { serviceId: undefined, quantity: 1, unitPrice: 0 }
      ]
    });

    setCalcSubtotal(0);
    setCalcDiscount(0);
    setCalcTaxAmountTotal(0);
    setIsModalVisible(true);
    loadModalData();
  };

  const handleServiceSelect = (serviceId: number | string | undefined, index: number) => {
    const items = [...(form.getFieldValue('items') || [])];
    if (!serviceId) {
      items[index] = {
        ...items[index],
        serviceId: undefined,
        unitPrice: 0,
      };
      form.setFieldsValue({ items });
      recalcAmounts();
      return;
    }
    const srv = services.find(s => String(s.id) === String(serviceId));
    if (srv) {
      items[index] = {
        ...items[index],
        serviceId: srv.id,
        unitPrice: srv.price || 0,
        taxRate: srv.taxRate ?? 10,
        quantity: items[index]?.quantity || 1
      };
      form.setFieldsValue({ items });
      recalcAmounts();
    }
  };

  const recalcAmounts = () => {
    const items = form.getFieldValue('items') || [];
    const disc = Math.max(0, Number(form.getFieldValue('discount')) || 0);
    let sub = 0;
    items.forEach((it: any) => {
      const q = Number(it?.quantity) || 0;
      const p = Number(it?.unitPrice) || 0;
      sub += q * p;
    });
    const effectiveDisc = Math.min(disc, sub);
    const ratio = sub > 0 ? Math.max(0, sub - effectiveDisc) / sub : 0;
    let taxSum = 0;
    items.forEach((it: any) => {
      const q = Number(it?.quantity) || 0;
      const p = Number(it?.unitPrice) || 0;
      const srv = services.find(s => String(s.id) === String(it?.serviceId));
      const tr = srv?.taxRate ?? (it?.taxRate !== undefined && it?.taxRate !== null ? Number(it.taxRate) : 10);
      const lineTaxable = q * p * ratio;
      taxSum += Math.round((lineTaxable * tr) / 100);
    });
    setCalcSubtotal(sub);
    setCalcDiscount(effectiveDisc);
    setCalcTaxAmountTotal(taxSum);
  };

  const handleCreateInvoice = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const payload: InvoiceCreatePayload = {
        customerId: Number(values.customerId),
        billingPeriod: values.billingPeriod,
        discount: Number(values.discount) || 0,
        taxRate: Number(values.taxRate) || 0,
        dueDate: values.dueDate,
        notes: values.notes,
        status: InvoiceStatus.DRAFT,
        items: (values.items || []).map((it: any) => {
          const matchedService = services.find(s => String(s.id) === String(it.serviceId));
          return {
            serviceId: it.serviceId ? Number(it.serviceId) : undefined,
            description: matchedService?.name || 'Dịch vụ',
            quantity: Number(it.quantity) || 1,
            unitPrice: Number(it.unitPrice) || 0,
            taxRate: it.taxRate !== undefined && it.taxRate !== null ? Number(it.taxRate) : (matchedService?.taxRate ?? 10),
          };
        })
      };

      await invoiceService.createInvoice(payload);
      message.success('Lập hóa đơn thành công!');
      setIsModalVisible(false);
      fetchInvoices();
    } catch (err: any) {
      message.error(err.message || 'Lập hóa đơn thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  // Phát hành hóa đơn (Chốt cước)
  const handleIssueInvoice = async (record: IInvoice) => {
    try {
      await invoiceService.issueInvoice(record.id);
      message.success(`Đã phát hành hóa đơn ${record.invoiceNumber}!`);
      fetchInvoices();
    } catch (err: any) {
      message.error(err.message || 'Không thể phát hành hóa đơn');
    }
  };

  // Hủy hóa đơn
  const handleCancelInvoice = async (record: IInvoice) => {
    try {
      await invoiceService.cancelInvoice(record.id);
      message.success(`Đã hủy hóa đơn ${record.invoiceNumber}`);
      fetchInvoices();
    } catch (err: any) {
      message.error(err.message || 'Không thể hủy hóa đơn');
    }
  };

  // Tải PDF hóa đơn từ server
  const handleDownloadPdf = async (record: IInvoice) => {
    setDownloadingPdfId(record.id);
    try {
      await invoiceService.downloadInvoicePdf(record.id, record.invoiceNumber);
      message.success(`Đã tải PDF hóa đơn ${record.invoiceNumber}`);
    } catch (err: any) {
      message.error(err.message || 'Không thể tải tệp PDF hóa đơn');
    } finally {
      setDownloadingPdfId(null);
    }
  };

  // Kích hoạt chốt cước tự động
  const handleRunAutoBilling = async () => {
    setAutoBillingLoading(true);
    try {
      const result = await invoiceService.triggerAutoBilling(autoIssueEnabled, autoBillingDate);
      setAutoBillingResult(result);
      if (result.generatedInvoicesCount > 0) {
        message.success(`Đã tự động sinh ${result.generatedInvoicesCount} hóa đơn mới!`);
        fetchInvoices();
      } else {
        message.info(`Đã quét ${result.scannedSubscriptionsCount} thuê bao — không có hóa đơn mới cần tạo.`);
      }
    } catch (err: any) {
      message.error(err.message || 'Kích hoạt chốt cước tự động thất bại');
    } finally {
      setAutoBillingLoading(false);
    }
  };

  // Excel data
  const excelData = useMemo(() => {
    return invoices.map(i => ({
      'Số hóa đơn': i.invoiceNumber,
      'Khách hàng': i.customerName,
      'Kỳ cước': i.billingPeriod,
      'Tiền trước thuế': i.subtotal,
      'Tiền thuế VAT': i.taxAmount,
      'Tổng tiền': i.totalAmount,
      'Ngày phát hành': formatDate(i.issueDate),
      'Hạn thanh toán': formatDate(i.dueDate),
      'Trạng thái': getStatusLabel(i.status)
    }));
  }, [invoices]);

  const calcTaxable = Math.max(0, calcSubtotal - calcDiscount);
  const calcTaxAmount = calcTaxAmountTotal;
  const calcTotalAmount = calcTaxable + calcTaxAmount;

  // --- TABLE COLUMNS ---
  const columns = [
    { 
      title: 'Số hóa đơn', 
      dataIndex: 'invoiceNumber', 
      key: 'invoiceNumber', 
      width: '15%',
      render: (text: string, record: IInvoice) => (
        <a 
          onClick={() => navigate(`/billing/invoices/${record.id}`)}
          style={{ fontWeight: 600, color: '#1890ff' }}
        >
          {text}
        </a>
      )
    },
    { 
      title: 'Khách hàng', 
      dataIndex: 'customerName', 
      key: 'customerName', 
      width: '22%',
      render: (text: string) => <span style={{ fontWeight: 500 }}>{text}</span>
    },
    { 
      title: 'Kỳ cước', 
      dataIndex: 'billingPeriod', 
      key: 'billingPeriod', 
      width: '10%',
      align: 'center' as const 
    },
    { 
      title: 'Tổng tiền', 
      dataIndex: 'totalAmount', 
      key: 'totalAmount', 
      width: '15%', 
      align: 'right' as const,
      render: (val: number) => (
        <span style={{ fontWeight: 600, color: '#f5222d' }}>{formatCurrency(val)}</span>
      )
    },
    { 
      title: 'Hạn trả', 
      dataIndex: 'dueDate', 
      key: 'dueDate', 
      width: '12%',
      render: (d: string) => formatDate(d)
    },
    { 
      title: 'Trạng thái', 
      dataIndex: 'status', 
      key: 'status', 
      width: '13%', 
      align: 'center' as const,
      render: (status: InvoiceStatus) => (
        <Tag color={getStatusColor(status)}>
          {getStatusLabel(status)}
        </Tag>
      )
    },
    { 
      title: 'Thao tác', 
      key: 'actions', 
      width: '13%', 
      align: 'center' as const,
      render: (_: any, record: IInvoice) => (
        <Space size="small">
          <Tooltip title="Xem chi tiết & In">
            <Button 
              type="text" 
              size="small" 
              onClick={() => navigate(`/billing/invoices/${record.id}`)}
              style={{ color: '#1890ff' }}
            >
              <EyeOutlined />
            </Button>
          </Tooltip>

          <Tooltip title="Tải PDF hóa đơn">
            <Button
              type="text"
              size="small"
              loading={downloadingPdfId === record.id}
              onClick={() => handleDownloadPdf(record)}
              style={{ color: '#722ed1' }}
            >
              <FilePdfOutlined />
            </Button>
          </Tooltip>

          {record.status === InvoiceStatus.DRAFT && (
            <Tooltip title="Phát hành hóa đơn">
              <Popconfirm
                title="Phát hành hóa đơn"
                description={`Bạn có chắc muốn phát hành hóa đơn ${record.invoiceNumber}?`}
                onConfirm={() => handleIssueInvoice(record)}
                okText="Phát hành"
                cancelText="Hủy"
              >
                <Button type="text" size="small" style={{ color: '#52c41a' }}>
                  <CheckCircleOutlined />
                </Button>
              </Popconfirm>
            </Tooltip>
          )}

          {record.status !== InvoiceStatus.PAID && record.status !== InvoiceStatus.CANCELLED && (
            <Tooltip title="Hủy hóa đơn">
              <Popconfirm
                title="Xác nhận hủy hóa đơn"
                description={`Bạn có chắc muốn hủy hóa đơn ${record.invoiceNumber}? Thao tác này không thể hoàn tác.`}
                onConfirm={() => handleCancelInvoice(record)}
                okText="Hủy hóa đơn"
                okType="danger"
                cancelText="Đóng"
              >
                <Button type="text" size="small" style={{ color: '#ff4d4f' }}>
                  <DeleteOutlined />
                </Button>
              </Popconfirm>
            </Tooltip>
          )}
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
        <Breadcrumb.Item>Quản lý hóa đơn</Breadcrumb.Item>
      </Breadcrumb>

      {/* Page Header */}
      <div className="page-header">
        <h2 className="page-title">Quản lý hóa đơn & cước phí</h2>
        
        <div className="filter-actions" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            onPressEnter={fetchInvoices}
            placeholder="Tìm theo số HĐ, tên KH..."
            style={{ width: 250 }}
            allowClear
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
          />

          <Select
            value={filterStatus}
            onChange={val => setFilterStatus(val)}
            placeholder="Tất cả trạng thái"
            style={{ width: 170 }}
            allowClear
          >
            <Option value="">Tất cả trạng thái</Option>
            <Option value="DRAFT">Bản nháp</Option>
            <Option value="ISSUED">Đã phát hành</Option>
            <Option value="PAID">Đã thanh toán</Option>
            <Option value="OVERDUE">Quá hạn</Option>
            <Option value="CANCELLED">Đã hủy</Option>
          </Select>

          <Button icon={<ReloadOutlined />} onClick={fetchInvoices}>Làm mới</Button>
          <Button
            icon={<ThunderboltOutlined />}
            onClick={() => {
              setAutoBillingResult(null);
              setIsAutoBillingOpen(true);
            }}
            style={{ borderColor: '#fa8c16', color: '#fa8c16' }}
          >
            Chốt cước tự động
          </Button>
          <ExcelExportButton 
            data={excelData} 
            filename="Danh_sach_hoa_don" 
            sheetName="Hóa đơn"
            columnWidths={[{ wch: 18 }, { wch: 25 }, { wch: 12 }, { wch: 18 }, { wch: 15 }, { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 15 }]}
          />
          <Button type="primary" onClick={showCreateModal} icon={<PlusOutlined />}>
            Lập hóa đơn mới
          </Button>
        </div>
      </div>

      {/* Data Table */}
      <Card bordered={false} className="table-card">
        <Table
          columns={columns}
          dataSource={invoices}
          rowKey={(r) => r.id}
          loading={loading}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 1000 }}
        />
      </Card>

      {/* Modal Lập hóa đơn mới */}
      <Modal
        open={isModalVisible}
        title="Lập hóa đơn cước phí mới"
        width={920}
        onCancel={() => setIsModalVisible(false)}
        footer={[
          <Button key="back" onClick={() => setIsModalVisible(false)}>
            Đóng
          </Button>,
          <Button 
            key="submit" 
            type="primary" 
            loading={submitting} 
            onClick={handleCreateInvoice}
            style={{ backgroundColor: '#1890ff' }}
          >
            Lưu hóa đơn
          </Button>
        ]}
      >
        <Form form={form} layout="vertical" onValuesChange={recalcAmounts}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item 
                label="Khách hàng" 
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
                    const contact = c.email ? ` (${c.email})` : '';
                    const badge = c.status === CustomerStatus.LEAD ? ' [Tiềm năng]' : '';
                    return (
                      <Option key={c.id} value={c.id}>
                        {`${c.name}${contact}${badge}`}
                      </Option>
                    );
                  })}
                </Select>
              </Form.Item>
            </Col>

            <Col xs={12} md={6}>
              <Form.Item 
                label="Kỳ cước" 
                name="billingPeriod" 
                rules={[{ required: true, message: 'Nhập kỳ cước!' }]}
              >
                <Input placeholder="MM/YYYY (VD: 12/2026)" />
              </Form.Item>
            </Col>

            <Col xs={12} md={6}>
              <Form.Item 
                label="Hạn thanh toán" 
                name="dueDate" 
                rules={[{ required: true, message: 'Chọn hạn trả!' }]}
              >
                <Input type="date" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left" style={{ margin: '8px 0 12px', fontSize: 14 }}>
            Chi tiết các khoản cước / dịch vụ
          </Divider>

          <div
            style={{
              backgroundColor: '#fafafa',
              border: '1px solid #f0f0f0',
              borderRadius: 6,
              padding: '8px 10px',
              marginBottom: 10,
              fontWeight: 600,
              fontSize: 12,
              color: '#595959'
            }}
          >
            <Row gutter={8} align="middle">
              <Col span={9}>Dịch vụ đang kinh doanh *</Col>
              <Col span={3} style={{ textAlign: 'center' }}>Số lượng *</Col>
              <Col span={4} style={{ textAlign: 'right' }}>Đơn giá (VNĐ) *</Col>
              <Col span={3} style={{ textAlign: 'center' }}>VAT (%)</Col>
              <Col span={4} style={{ textAlign: 'right' }}>Tiền hàng</Col>
              <Col span={1}></Col>
            </Row>
          </div>

          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }, idx) => {
                  const otherSelectedIds = new Set(
                    watchedItems
                      .filter((_, i) => i !== name)
                      .map((it: any) => (it?.serviceId != null ? String(it.serviceId) : ''))
                      .filter(Boolean)
                  );
                  const availableServices = services.filter(
                    s => !otherSelectedIds.has(String(s.id))
                  );
                  const currentRow = watchedItems[name] || {};
                  const lineTotal = (Number(currentRow.quantity) || 0) * (Number(currentRow.unitPrice) || 0);

                  return (
                    <Row gutter={8} key={key} align="middle" style={{ marginBottom: 10, padding: '0 10px' }}>
                      <Col span={9}>
                        <Form.Item
                          {...restField}
                          name={[name, 'serviceId']}
                          rules={[{ required: true, message: 'Vui lòng chọn dịch vụ!' }]}
                          style={{ margin: 0 }}
                        >
                          <Select
                            showSearch
                            placeholder="Chọn gói dịch vụ..."
                            onChange={(val) => handleServiceSelect(val, idx)}
                            allowClear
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
                      <Col span={3}>
                        <Form.Item
                          {...restField}
                          name={[name, 'quantity']}
                          rules={[{ required: true, message: 'Nhập SL!' }]}
                          style={{ margin: 0 }}
                        >
                          <InputNumber min={1} style={{ width: '100%' }} placeholder="SL" />
                        </Form.Item>
                      </Col>
                      <Col span={4}>
                        <Form.Item
                          {...restField}
                          name={[name, 'unitPrice']}
                          rules={[{ required: true, message: 'Nhập giá!' }]}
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
                      <Col span={3} style={{ textAlign: 'center' }}>
                        {(() => {
                          const matchedSrv = services.find(s => String(s.id) === String(currentRow.serviceId));
                          const vat = matchedSrv?.taxRate ?? currentRow.taxRate;
                          return vat !== undefined && vat !== null ? (
                            <Tag color="blue" style={{ margin: 0 }}>{vat}%</Tag>
                          ) : (
                            <span style={{ color: '#bfbfbf' }}>-</span>
                          );
                        })()}
                      </Col>
                      <Col span={4} style={{ textAlign: 'right', fontWeight: 600, color: '#262626', fontSize: 13 }}>
                        {formatCurrency(lineTotal)}
                      </Col>
                      <Col span={1} style={{ textAlign: 'center' }}>
                        {fields.length > 1 && (
                          <Button
                            type="text"
                            size="small"
                            danger
                            onClick={() => {
                              remove(name);
                              setTimeout(recalcAmounts, 0);
                            }}
                            icon={<DeleteOutlined />}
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
                    disabled={services.length > 0 && fields.length >= services.length}
                    onClick={() => add({ serviceId: undefined, quantity: 1, unitPrice: 0 })}
                    block
                    icon={<PlusOutlined />}
                    style={{ marginTop: 4 }}
                  >
                    Thêm dòng dịch vụ
                  </Button>
                </Tooltip>
              </>
            )}
          </Form.List>

          <Row gutter={[16, 16]} style={{ marginTop: 18 }}>
            <Col xs={24} md={13}>
              <Form.Item label="Ghi chú hóa đơn" name="notes">
                <TextArea rows={4} placeholder="Điều khoản thanh toán, số tài khoản ngân hàng thụ hưởng..." />
              </Form.Item>
            </Col>
            <Col xs={24} md={11}>
              <div style={{ backgroundColor: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 8, padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ color: '#595959' }}>Tổng tiền hàng (chưa VAT):</span>
                  <strong>{formatCurrency(calcSubtotal)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' }}>
                  <span style={{ color: '#595959' }}>Chiết khấu (VNĐ):</span>
                  <Form.Item name="discount" noStyle>
                    <InputNumber
                      min={0}
                      max={calcSubtotal}
                      size="small"
                      style={{ width: 140, textAlign: 'right' }}
                      formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                      parser={(v) => (v ? Number(v.replace(/[^\d]/g, '')) : 0) as any}
                    />
                  </Form.Item>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: '#595959' }}>Tổng tiền thuế VAT:</span>
                  <strong style={{ fontWeight: 500 }}>{formatCurrency(calcTaxAmount)}</strong>
                </div>
                <Divider style={{ margin: '10px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16 }}>
                  <span style={{ fontWeight: 600 }}>Tổng thanh toán:</span>
                  <strong style={{ color: '#f5222d' }}>{formatCurrency(calcTotalAmount)}</strong>
                </div>
              </div>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Modal Chốt cước tự động (Auto-Invoicing Batch) */}
      <Modal
        open={isAutoBillingOpen}
        title="Kích hoạt chốt cước tự động"
        width={680}
        onCancel={() => setIsAutoBillingOpen(false)}
        footer={[
          <Button key="close" onClick={() => setIsAutoBillingOpen(false)}>
            Đóng
          </Button>,
          <Button
            key="run"
            type="primary"
            icon={<ThunderboltOutlined />}
            loading={autoBillingLoading}
            onClick={handleRunAutoBilling}
            style={{ backgroundColor: '#fa8c16', borderColor: '#fa8c16' }}
          >
            Chạy chốt cước ngay
          </Button>
        ]}
      >
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="Hệ thống sẽ quét toàn bộ thuê bao đang hoạt động có ngày chốt cước nhỏ hơn hoặc bằng ngày chọn, tự động sinh hóa đơn và cập nhật chu kỳ tiếp theo."
        />

        <Row gutter={16} align="middle" style={{ marginBottom: 16 }}>
          <Col span={12}>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
              Ngày chốt cước:
            </label>
            <Input
              type="date"
              value={autoBillingDate}
              onChange={(e) => setAutoBillingDate(e.target.value)}
            />
          </Col>
          <Col span={12}>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
              Tự động Phát hành &amp; Gửi Email PDF:
            </label>
            <Space>
              <Switch
                checked={autoIssueEnabled}
                onChange={setAutoIssueEnabled}
                checkedChildren="Phát hành"
                unCheckedChildren="Bản nháp"
              />
              <span style={{ color: '#595959', fontSize: 13 }}>
                {autoIssueEnabled ? 'Phát hành & gửi email PDF ngay' : 'Tạo bản nháp để kế toán duyệt'}
              </span>
            </Space>
          </Col>
        </Row>

        {autoBillingResult && (
          <div style={{ marginTop: 16, padding: 14, background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0' }}>
            <Row gutter={12} style={{ marginBottom: 12 }}>
              <Col span={6}>
                <Statistic title="Thuê bao quét" value={autoBillingResult.scannedSubscriptionsCount} />
              </Col>
              <Col span={6}>
                <Statistic
                  title="HĐ mới tạo"
                  value={autoBillingResult.generatedInvoicesCount}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="Đã gửi Email PDF"
                  value={autoBillingResult.issuedAndEmailedCount}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="Bỏ qua (trùng/ngừng)"
                  value={autoBillingResult.skippedAlreadyBilledCount + autoBillingResult.skippedInactiveCustomerCount}
                />
              </Col>
            </Row>

            {autoBillingResult.details && autoBillingResult.details.length > 0 && (
              <div style={{ maxHeight: 200, overflowY: 'auto', fontSize: 13, color: '#595959' }}>
                <strong>Chi tiết thực thi:</strong>
                <ul style={{ paddingLeft: 18, margin: '6px 0 0 0' }}>
                  {autoBillingResult.details.map((line, i) => (
                    <li key={i} style={{ marginBottom: 4 }}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

// Helper Divider component inline if needed
function Divider({ style, orientation, children }: any) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', margin: '16px 0', ...style }}>
      <div style={{ flex: 1, borderTop: '1px solid #f0f0f0' }}></div>
      {children && (
        <span style={{ padding: '0 12px', color: '#595959', fontWeight: 500, fontSize: 13 }}>
          {children}
        </span>
      )}
      <div style={{ flex: 1, borderTop: '1px solid #f0f0f0' }}></div>
    </div>
  );
}
