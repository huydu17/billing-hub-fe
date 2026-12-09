import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Breadcrumb, 
  Input, 
  Select, 
  Button, 
  Card, 
  Table, 
  Avatar, 
  Tag, 
  Space, 
  Tooltip, 
  Modal, 
  Form, 
  Row, 
  Col,
  message,
  Spin
} from 'antd';
import { 
  SearchOutlined, 
  PlusOutlined, 
  UserOutlined, 
  BankOutlined, 
  MailOutlined, 
  PhoneOutlined, 
  EyeOutlined, 
  EditOutlined, 
  DeleteOutlined,
  ReloadOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons';
import ExcelExportButton from '@/components/common/ExcelExportButton';
import customerService from '@/services/api/customer.service';
import type { ICustomer, CustomerCreatePayload, CustomerUpdatePayload } from '@/types/customer.types';
import { CustomerStatus, CustomerType } from '@/constants/status.constants';

const { Option } = Select;
const { TextArea } = Input;

// ─── Helpers ────────────────────────────────────────────────────────────────

const STATUS_COLOR: Record<CustomerStatus, string> = {
  [CustomerStatus.LEAD]:      'orange',
  [CustomerStatus.ACTIVE]:    'green',
  [CustomerStatus.SUSPENDED]: 'red',
  [CustomerStatus.CHURNED]:   'default',
};

const STATUS_LABEL: Record<CustomerStatus, string> = {
  [CustomerStatus.LEAD]:      'Tiềm năng',
  [CustomerStatus.ACTIVE]:    'Đang hoạt động',
  [CustomerStatus.SUSPENDED]: 'Tạm ngừng',
  [CustomerStatus.CHURNED]:   'Ngừng sử dụng',
};

const formatDate = (iso?: string): string => {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('vi-VN');
  } catch {
    return iso;
  }
};

// ─── Component ───────────────────────────────────────────────────────────────

export default function CustomerListView() {
  const [searchParams] = useSearchParams();
  const [form] = Form.useForm();

  // Filters
  const [searchQuery, setSearchQuery]   = useState(() => searchParams.get('search') || '');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterType, setFilterType]     = useState<string>('');

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) setSearchQuery(q);
  }, [searchParams]);

  // Data
  const [customers, setCustomers] = useState<ICustomer[]>([]);
  const [loading, setLoading]     = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  // Modal
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isEditMode, setIsEditMode]         = useState(false);
  const [isViewMode, setIsViewMode]         = useState(false);
  const [editingId, setEditingId]           = useState<string | null>(null);
  const [submitting, setSubmitting]         = useState(false);

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      // Tải toàn bộ (size=500) để lọc client-side vì backend chỉ có search theo tên/email
      const result = await customerService.getCustomers(0, 500);
      setCustomers(result.content);
      setTotalItems(result.totalElements);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Không thể tải danh sách khách hàng';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  // ── Computed ───────────────────────────────────────────────────────────────

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter(c => {
      const matchSearch = !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q));
      const matchStatus = !filterStatus || c.status === filterStatus;
      const matchType   = !filterType   || c.type   === filterType;
      return matchSearch && matchStatus && matchType;
    });
  }, [customers, searchQuery, filterStatus, filterType]);

  const excelData = useMemo(() => filteredCustomers.map((c, i) => ({
    'STT':          i + 1,
    'Tên khách hàng': c.name,
    'Email':        c.email,
    'Số điện thoại': c.phone || '',
    'Loại':         c.type === CustomerType.ENTERPRISE ? 'Doanh nghiệp' : 'Cá nhân',
    'Trạng thái':   STATUS_LABEL[c.status] || c.status,
    'Ngày tạo':     formatDate(c.createdAt),
  })), [filteredCustomers]);

  // ── Modal helpers ──────────────────────────────────────────────────────────

  const openAdd = () => {
    setIsEditMode(false);
    setIsViewMode(false);
    setEditingId(null);
    form.resetFields();
    form.setFieldsValue({ type: CustomerType.ENTERPRISE, status: CustomerStatus.LEAD });
    setIsModalVisible(true);
  };

  const openView = (record: ICustomer) => {
    setIsViewMode(true);
    setIsEditMode(false);
    setEditingId(record.id);
    form.setFieldsValue({
      name:    record.name,
      email:   record.email,
      phone:   record.phone,
      address: record.address,
      type:    record.type,
      status:  record.status,
    });
    setIsModalVisible(true);
  };

  const openEdit = (record: ICustomer) => {
    setIsEditMode(true);
    setIsViewMode(false);
    setEditingId(record.id);
    form.setFieldsValue({
      name:    record.name,
      email:   record.email,
      phone:   record.phone,
      address: record.address,
      type:    record.type,
      status:  record.status,
    });
    setIsModalVisible(true);
  };

  const closeModal = () => {
    setIsModalVisible(false);
    form.resetFields();
  };

  // ── Actions ────────────────────────────────────────────────────────────────

  const handleSave = async () => {
    let values: any;
    try {
      values = await form.validateFields();
    } catch {
      return; // validation failed, antd will show inline errors
    }

    try {
      setSubmitting(true);
      if (isEditMode && editingId) {
        const payload: CustomerUpdatePayload = {
          name:    values.name,
          email:   values.email,
          phone:   values.phone,
          address: values.address,
          type:    values.type,
          status:  values.status,
        };
        const updated = await customerService.updateCustomer(editingId, payload);
        setCustomers(prev => prev.map(c => c.id === editingId ? updated : c));
        message.success('Cập nhật thông tin khách hàng thành công!');
      } else {
        const payload: CustomerCreatePayload = {
          name:    values.name,
          email:   values.email,
          phone:   values.phone,
          address: values.address,
          type:    values.type,
          status:  values.status ?? CustomerStatus.LEAD,
        };
        const created = await customerService.createCustomer(payload);
        setCustomers(prev => [created, ...prev]);
        setTotalItems(t => t + 1);
        message.success('Đã thêm khách hàng mới thành công!');
      }
      closeModal();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Thao tác không thành công';
      message.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = (record: ICustomer) => {
    Modal.confirm({
      title: 'Xác nhận xóa khách hàng',
      icon: <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />,
      content: (
        <span>
          Bạn có chắc muốn xóa khách hàng <strong>{record.name}</strong>?
          Dữ liệu liên quan sẽ bị ảnh hưởng.
        </span>
      ),
      okText: 'Xóa ngay',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await customerService.deleteCustomer(record.id);
          setCustomers(prev => prev.filter(c => c.id !== record.id));
          setTotalItems(t => t - 1);
          message.success(`Đã xóa khách hàng: ${record.name}`);
        } catch (err: any) {
          const msg = err.response?.data?.message || err.message || 'Không thể xóa khách hàng';
          message.error(msg);
        }
      },
    });
  };

  const handleStatusChange = async (record: ICustomer, newStatus: CustomerStatus) => {
    try {
      const updated = await customerService.updateCustomerStatus(record.id, newStatus);
      setCustomers(prev => prev.map(c => c.id === record.id ? updated : c));
      message.success(`Đã chuyển trạng thái: ${STATUS_LABEL[newStatus]}`);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Cập nhật trạng thái thất bại';
      message.error(msg);
    }
  };

  // ── Table columns ──────────────────────────────────────────────────────────

  const columns = [
    {
      title: 'Khách hàng',
      dataIndex: 'name',
      key: 'name',
      width: '26%',
      render: (_: any, record: ICustomer) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar
            style={{
              backgroundColor: record.type === CustomerType.ENTERPRISE ? '#e6f7ff' : '#f6ffed',
              color:           record.type === CustomerType.ENTERPRISE ? '#1890ff' : '#52c41a',
            }}
            icon={record.type === CustomerType.ENTERPRISE ? <BankOutlined /> : <UserOutlined />}
          />
          <div>
            <div style={{ fontWeight: 600, color: '#262626' }}>{record.name}</div>
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>
              {record.type === CustomerType.ENTERPRISE ? 'Doanh nghiệp' : 'Cá nhân'}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Liên hệ',
      key: 'contact',
      width: '26%',
      render: (_: any, record: ICustomer) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13, color: '#595959' }}>
          <div><MailOutlined  style={{ marginRight: 6, color: '#8c8c8c' }} />{record.email}</div>
          <div><PhoneOutlined style={{ marginRight: 6, color: '#8c8c8c' }} />{record.phone || '-'}</div>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: '14%',
      render: (status: CustomerStatus, record: ICustomer) => (
        <Select
          value={status}
          size="small"
          style={{ width: 148 }}
          onChange={(val: CustomerStatus) => handleStatusChange(record, val)}
          options={Object.values(CustomerStatus).map(s => ({
            value: s,
            label: (
              <Tag color={STATUS_COLOR[s]} style={{ margin: 0 }}>
                {STATUS_LABEL[s]}
              </Tag>
            ),
          }))}
        />
      ),
    },
    {
      title: 'Địa chỉ',
      dataIndex: 'address',
      key: 'address',
      width: '18%',
      render: (addr: string) => addr
        ? <span style={{ fontSize: 13, color: '#595959' }}>{addr}</span>
        : <span style={{ color: '#bfbfbf' }}>-</span>,
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: '10%',
      render: (val: string) => (
        <span style={{ fontSize: 13, color: '#8c8c8c' }}>{formatDate(val)}</span>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: '8%',
      align: 'center' as const,
      render: (_: any, record: ICustomer) => (
        <Space size="small">
          <Tooltip title="Xem chi tiết">
            <Button type="text" size="small" onClick={() => openView(record)} style={{ color: '#1890ff' }}>
              <EyeOutlined />
            </Button>
          </Tooltip>
          <Tooltip title="Chỉnh sửa">
            <Button type="text" size="small" onClick={() => openEdit(record)} style={{ color: '#fa8c16' }}>
              <EditOutlined />
            </Button>
          </Tooltip>
          <Tooltip title="Xóa">
            <Button type="text" size="small" onClick={() => confirmDelete(record)} style={{ color: '#f5222d' }}>
              <DeleteOutlined />
            </Button>
          </Tooltip>
        </Space>
      ),
    },
  ];

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="page-container">
      <Breadcrumb className="page-breadcrumb">
        <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
        <Breadcrumb.Item>Khách hàng</Breadcrumb.Item>
        <Breadcrumb.Item>Quản lý khách hàng</Breadcrumb.Item>
      </Breadcrumb>

      <div className="page-header">
        <h2 className="page-title">Quản lý khách hàng</h2>

        <div className="filter-actions">
          <Input
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            placeholder="Tìm theo tên, email, SĐT..."
            className="filter-search"
            allowClear
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
          />

          <Select
            value={filterStatus}
            onChange={val => { setFilterStatus(val || ''); setCurrentPage(1); }}
            placeholder="Trạng thái"
            className="filter-select"
            allowClear
            style={{ minWidth: 160 }}
          >
            <Option value="">Tất cả trạng thái</Option>
            <Option value={CustomerStatus.LEAD}>Tiềm năng</Option>
            <Option value={CustomerStatus.ACTIVE}>Đang hoạt động</Option>
            <Option value={CustomerStatus.SUSPENDED}>Tạm ngừng</Option>
            <Option value={CustomerStatus.CHURNED}>Ngừng sử dụng</Option>
          </Select>

          <Select
            value={filterType}
            onChange={val => { setFilterType(val || ''); setCurrentPage(1); }}
            placeholder="Phân loại"
            className="filter-select"
            allowClear
            style={{ minWidth: 150 }}
          >
            <Option value="">Tất cả loại</Option>
            <Option value={CustomerType.INDIVIDUAL}>Cá nhân</Option>
            <Option value={CustomerType.ENTERPRISE}>Doanh nghiệp</Option>
          </Select>

          <div className="action-buttons">
            <Tooltip title="Làm mới dữ liệu">
              <Button icon={<ReloadOutlined />} onClick={fetchCustomers} loading={loading}>
                Làm mới
              </Button>
            </Tooltip>
            <ExcelExportButton
              data={excelData}
              filename="Danh_sach_khach_hang"
              sheetName="Khách hàng"
              columnWidths={[
                { wch: 6 }, { wch: 30 }, { wch: 28 },
                { wch: 16 }, { wch: 14 }, { wch: 18 }, { wch: 14 },
              ]}
            />
            <Button type="primary" onClick={openAdd} icon={<PlusOutlined />}>
              Thêm mới
            </Button>
          </div>
        </div>
      </div>

      {/* Summary bar */}
      <div style={{ marginBottom: 12, color: '#8c8c8c', fontSize: 13 }}>
        Hiển thị <strong>{filteredCustomers.length}</strong> / <strong>{customers.length}</strong> khách hàng
        {(filterStatus || filterType || searchQuery) && (
          <Button
            type="link"
            size="small"
            style={{ padding: '0 4px' }}
            onClick={() => { setSearchQuery(''); setFilterStatus(''); setFilterType(''); }}
          >
            Xóa bộ lọc
          </Button>
        )}
      </div>

      <Card bordered={false} className="table-card">
        <Table
          columns={columns}
          dataSource={filteredCustomers}
          rowKey="id"
          loading={loading}
          scroll={{ x: 900 }}
          pagination={{
            current: currentPage,
            pageSize: PAGE_SIZE,
            total: filteredCustomers.length,
            onChange: p => setCurrentPage(p),
            showSizeChanger: false,
            showTotal: total => `Tổng ${total} khách hàng`,
          }}
        />
      </Card>

      {/* Modal thêm / chỉnh sửa / xem chi tiết */}
      <Modal
        open={isModalVisible}
        title={
          isEditMode ? 'Chỉnh sửa khách hàng'
          : isViewMode ? 'Chi tiết khách hàng'
          : 'Thêm khách hàng mới'
        }
        width={720}
        centered
        onCancel={closeModal}
        destroyOnClose
        footer={
          <div style={{ textAlign: 'right' }}>
            <Button onClick={closeModal} style={{ marginRight: 8 }}>
              {isViewMode ? 'Đóng' : 'Hủy'}
            </Button>
            {!isViewMode && (
              <Button type="primary" onClick={handleSave} loading={submitting}>
                {isEditMode ? 'Cập nhật thông tin' : 'Thêm khách hàng'}
              </Button>
            )}
          </div>
        }
      >
        <Form
          form={form}
          layout="vertical"
          disabled={isViewMode}
          style={{ marginTop: 16 }}
        >
          <Row gutter={24}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Tên khách hàng"
                name="name"
                rules={[{ required: true, message: 'Vui lòng nhập tên khách hàng!' }]}
              >
                <Input placeholder="Nhập tên khách hàng hoặc tên công ty..." />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Email liên hệ"
                name="email"
                rules={[
                  { required: true, message: 'Vui lòng nhập email!' },
                  { type: 'email', message: 'Email không hợp lệ!' },
                ]}
              >
                <Input placeholder="email@company.com" disabled={isEditMode || isViewMode} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={24}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Số điện thoại"
                name="phone"
                rules={[{ pattern: /^[0-9+\-\s()]{8,15}$/, message: 'Số điện thoại không hợp lệ' }]}
              >
                <Input placeholder="028 1234 5678 hoặc 0901 234 567" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Loại hình" name="type" rules={[{ required: true }]}>
                <Select>
                  <Option value={CustomerType.ENTERPRISE}>🏢 Doanh nghiệp</Option>
                  <Option value={CustomerType.INDIVIDUAL}>👤 Cá nhân</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Địa chỉ trụ sở" name="address">
            <TextArea rows={2} placeholder="Số nhà, tên đường, quận/huyện, tỉnh/thành phố..." />
          </Form.Item>

          <Form.Item label="Trạng thái hợp tác" name="status">
            <Select>
              <Option value={CustomerStatus.LEAD}>🟠 Khách hàng tiềm năng</Option>
              <Option value={CustomerStatus.ACTIVE}>🟢 Đang hoạt động</Option>
              <Option value={CustomerStatus.SUSPENDED}>🔴 Đang tạm ngưng</Option>
              <Option value={CustomerStatus.CHURNED}>⚫ Đã ngừng hợp tác</Option>
            </Select>
          </Form.Item>

          {/* View mode: thêm thông tin tạo bởi */}
          {isViewMode && editingId && (() => {
            const c = customers.find(x => x.id === editingId);
            return c?.createdBy ? (
              <Form.Item label="Tạo bởi">
                <Input
                  disabled
                  value={`${c.createdBy.firstName} ${c.createdBy.lastName} (${c.createdBy.email})`}
                />
              </Form.Item>
            ) : null;
          })()}
        </Form>
      </Modal>
    </div>
  );
}
