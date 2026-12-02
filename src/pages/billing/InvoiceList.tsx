import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Popconfirm
} from 'antd';
import { 
  SearchOutlined, 
  PlusOutlined, 
  EyeOutlined, 
  CheckCircleOutlined, 
  DeleteOutlined, 
  ExclamationCircleOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import ExcelExportButton from '@/components/common/ExcelExportButton';
import invoiceService from '@/services/api/invoice.service';
import customerService from '@/services/api/customer.service';
import catalogService from '@/services/api/catalog.service';
import type { IInvoice, InvoiceCreatePayload } from '@/types/invoice.types';
import type { ICustomer } from '@/types/customer.types';
import type { IService } from '@/types/service.types';
import { InvoiceStatus } from '@/constants/status.constants';

const { Option } = Select;
const { TextArea } = Input;

export default function InvoiceListView() {
  const navigate = useNavigate();
  const [form] = Form.useForm();

  // --- STATE: Filters & Data ---
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [invoices, setInvoices] = useState<IInvoice[]>([]);
  const [loading, setLoading] = useState(false);

  // --- STATE: Modal Lập hóa đơn ---
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [customers, setCustomers] = useState<ICustomer[]>([]);
  const [services, setServices] = useState<IService[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Tính nháp số tiền
  const [calcSubtotal, setCalcSubtotal] = useState(0);
  const [calcDiscount, setCalcDiscount] = useState(0);
  const [calcTaxRate, setCalcTaxRate] = useState(10);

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
        catalogService.getServices(0, 500)
      ]);
      setCustomers(custRes.content);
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
        { serviceId: undefined, description: '', quantity: 1, unitPrice: 0 }
      ]
    });

    setCalcSubtotal(0);
    setCalcDiscount(0);
    setCalcTaxRate(10);
    setIsModalVisible(true);
    loadModalData();
  };

  const handleServiceSelect = (serviceId: number | string, index: number) => {
    const srv = services.find(s => String(s.id) === String(serviceId));
    if (srv) {
      const items = form.getFieldValue('items') || [];
      items[index] = {
        ...items[index],
        serviceId: Number(srv.id),
        description: items[index].description || srv.name,
        unitPrice: srv.price || 0,
        quantity: items[index].quantity || 1
      };
      form.setFieldsValue({ items });
      recalcAmounts();
    }
  };

  const recalcAmounts = () => {
    const items = form.getFieldValue('items') || [];
    let sub = 0;
    items.forEach((it: any) => {
      const q = Number(it?.quantity) || 0;
      const p = Number(it?.unitPrice) || 0;
      sub += q * p;
    });
    setCalcSubtotal(sub);
    setCalcDiscount(Number(form.getFieldValue('discount')) || 0);
    setCalcTaxRate(Number(form.getFieldValue('taxRate')) ?? 10);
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
        items: (values.items || []).map((it: any) => ({
          serviceId: it.serviceId ? Number(it.serviceId) : undefined,
          description: it.description || 'Dịch vụ',
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unitPrice) || 0,
        }))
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
  const calcTaxAmount = (calcTaxable * calcTaxRate) / 100;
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
        <Breadcrumb.Item>Tài chính & Cước</Breadcrumb.Item>
        <Breadcrumb.Item>Quản lý Hóa đơn</Breadcrumb.Item>
      </Breadcrumb>

      {/* Page Header */}
      <div className="page-header">
        <h2 className="page-title">Quản lý Hóa đơn & Cước phí</h2>
        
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
        title="Lập Hóa đơn Cước phí mới"
        width={780}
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
            <Col span={14}>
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
                  {customers.map(c => (
                    <Option key={c.id} value={c.id}>
                      {c.name} {c.email ? `(${c.email})` : ''}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            <Col span={5}>
              <Form.Item 
                label="Kỳ cước (MM/YYYY)" 
                name="billingPeriod" 
                rules={[{ required: true, message: 'Nhập kỳ cước!' }]}
              >
                <Input placeholder="10/2026" />
              </Form.Item>
            </Col>

            <Col span={5}>
              <Form.Item 
                label="Hạn thanh toán" 
                name="dueDate" 
                rules={[{ required: true, message: 'Chọn hạn trả!' }]}
              >
                <Input type="date" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left" style={{ margin: '12px 0', fontSize: 14 }}>
            Chi tiết các khoản cước / dịch vụ
          </Divider>

          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }, idx) => (
                  <Row gutter={12} key={key} align="middle" style={{ marginBottom: 12 }}>
                    <Col span={6}>
                      <Select
                        placeholder="Chọn dịch vụ"
                        onChange={(val) => handleServiceSelect(val, idx)}
                        allowClear
                      >
                        {services.map(s => (
                          <Option key={s.id} value={s.id}>{s.name}</Option>
                        ))}
                      </Select>
                    </Col>
                    <Col span={8}>
                      <Form.Item
                        {...restField}
                        name={[name, 'description']}
                        rules={[{ required: true, message: 'Nhập mô tả món hàng!' }]}
                        style={{ margin: 0 }}
                      >
                        <Input placeholder="Mô tả khoản cước" />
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
                    <Col span={5}>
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
                          parser={(v) => (v ? v.replace(/\$\s?|(,*)/g, '') : '') as any}
                          placeholder="Đơn giá" 
                        />
                      </Form.Item>
                    </Col>
                    <Col span={2} style={{ textAlign: 'center' }}>
                      {fields.length > 1 && (
                        <Button type="text" danger onClick={() => remove(name)} icon={<DeleteOutlined />} />
                      )}
                    </Col>
                  </Row>
                ))}
                <Button type="dashed" onClick={() => add({ quantity: 1, unitPrice: 0 })} block icon={<PlusOutlined />}>
                  Thêm dòng dịch vụ
                </Button>
              </>
            )}
          </Form.List>

          <Row gutter={16} style={{ marginTop: 16 }}>
            <Col span={14}>
              <Form.Item label="Ghi chú hóa đơn" name="notes">
                <TextArea rows={3} placeholder="Điều khoản thanh toán, số tài khoản ngân hàng thụ hưởng..." />
              </Form.Item>
            </Col>
            <Col span={10}>
              <div style={{ backgroundColor: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 8, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Tiền hàng:</span>
                  <strong>{formatCurrency(calcSubtotal)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'center' }}>
                  <span>Chiết khấu (VNĐ):</span>
                  <Form.Item name="discount" noStyle>
                    <InputNumber min={0} size="small" style={{ width: 120 }} />
                  </Form.Item>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'center' }}>
                  <span>Thuế VAT (%):</span>
                  <Form.Item name="taxRate" noStyle>
                    <InputNumber min={0} max={100} size="small" style={{ width: 80 }} />
                  </Form.Item>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Tiền thuế:</span>
                  <span>{formatCurrency(calcTaxAmount)}</span>
                </div>
                <Divider style={{ margin: '8px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16 }}>
                  <span style={{ fontWeight: 600 }}>Tổng thanh toán:</span>
                  <strong style={{ color: '#f5222d' }}>{formatCurrency(calcTotalAmount)}</strong>
                </div>
              </div>
            </Col>
          </Row>
        </Form>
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
