import React, { useState, useMemo, useEffect, useCallback } from 'react';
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
  Row,
  Col,
  Switch,
  InputNumber,
  message,
  Spin,
  Descriptions,
  Empty,
} from 'antd';
import {
  SearchOutlined,
  PlusOutlined,
  AppstoreOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  ReloadOutlined,
  ExclamationCircleOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import ExcelExportButton from '@/components/common/ExcelExportButton';
import ExcelImportButton from '@/components/common/ExcelImportButton';
import catalogService from '@/services/api/catalog.service';
import type { IService, IServicePriceHistory, ServiceCreatePayload, ServiceUpdatePayload } from '@/types/service.types';

const { Option } = Select;
const { TextArea } = Input;

// ─── Helpers ─────────────────────────────────────────────────────────────────

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);

const formatDate = (iso?: string): string => {
  if (!iso) return '-';
  try { return new Date(iso).toLocaleDateString('vi-VN'); } catch { return iso; }
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function ServiceListView() {
  const [form] = Form.useForm();

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  // Data
  const [services, setServices]       = useState<IService[]>([]);
  const [loading, setLoading]         = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  // Modal trạng thái
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isEditMode, setIsEditMode]         = useState(false);
  const [isViewMode, setIsViewMode]         = useState(false);
  const [editingId, setEditingId]           = useState<string | undefined>(undefined);
  const [submitting, setSubmitting]         = useState(false);

  // Modal lịch sử giá
  const [isPriceHistoryVisible, setIsPriceHistoryVisible] = useState(false);
  const [priceHistory, setPriceHistory]                   = useState<IServicePriceHistory[]>([]);
  const [priceHistoryLoading, setPriceHistoryLoading]     = useState(false);
  const [priceHistoryServiceName, setPriceHistoryServiceName] = useState('');

  // ── Fetch ───────────────────────────────────────────────────────────────────

  const fetchServices = useCallback(async () => {
    try {
      setLoading(true);
      const result = await catalogService.getServices(0, 500);
      setServices(result.content);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Không thể tải danh sách dịch vụ';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchServices(); }, [fetchServices]);

  // ── Computed ────────────────────────────────────────────────────────────────

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter(s => {
      const matchSearch = !q || s.name.toLowerCase().includes(q);
      const matchStatus =
        !filterStatus ||
        (filterStatus === 'ACTIVE'   &&  s.isActive) ||
        (filterStatus === 'INACTIVE' && !s.isActive);
      return matchSearch && matchStatus;
    });
  }, [services, searchQuery, filterStatus]);

  const excelData = useMemo(() =>
    filteredServices.map((s, i) => ({
      'STT':           i + 1,
      'Tên dịch vụ':  s.name,
      'Mô tả':        s.description || '',
      'Giá cơ bản':   s.price,
      'Thuế suất (%)': s.taxRate,
      'Trạng thái':   s.isActive ? 'Đang kinh doanh' : 'Ngừng kinh doanh',
      'Ngày tạo':     formatDate(s.createdAt),
    })),
  [filteredServices]);

  // ── Modal helpers ───────────────────────────────────────────────────────────

  const openAdd = () => {
    setIsEditMode(false);
    setIsViewMode(false);
    setEditingId(undefined);
    form.resetFields();
    form.setFieldsValue({ taxRate: 10, isActive: true });
    setIsModalVisible(true);
  };

  const openEdit = (record: IService) => {
    setIsEditMode(true);
    setIsViewMode(false);
    setEditingId(record.id);
    form.setFieldsValue({
      name:        record.name,
      description: record.description,
      price:       record.price,
      taxRate:     record.taxRate,
      isActive:    record.isActive,
    });
    setIsModalVisible(true);
  };

  const openView = (record: IService) => {
    setIsViewMode(true);
    setIsEditMode(false);
    setEditingId(record.id);
    form.setFieldsValue({
      name:        record.name,
      description: record.description,
      price:       record.price,
      taxRate:     record.taxRate,
      isActive:    record.isActive,
    });
    setIsModalVisible(true);
  };

  const closeModal = () => {
    setIsModalVisible(false);
    form.resetFields();
  };

  // ── Actions ─────────────────────────────────────────────────────────────────

  const handleSave = async () => {
    let values: any;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    try {
      setSubmitting(true);
      const payload: ServiceCreatePayload | ServiceUpdatePayload = {
        name:        values.name,
        description: values.description,
        price:       Number(values.price),
        taxRate:     Number(values.taxRate),
        isActive:    values.isActive ?? true,
      };

      if (isEditMode && editingId) {
        const updated = await catalogService.updateService(editingId, payload as ServiceUpdatePayload);
        setServices(prev => prev.map(s => s.id === editingId ? updated : s));
        message.success('Cập nhật dịch vụ thành công!');
      } else {
        const created = await catalogService.createService(payload as ServiceCreatePayload);
        setServices(prev => [created, ...prev]);
        message.success('Đã thêm dịch vụ mới thành công!');
      }
      closeModal();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Thao tác không thành công';
      message.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (record: IService, checked: boolean) => {
    try {
      const payload: ServiceUpdatePayload = {
        name:        record.name,
        description: record.description,
        price:       record.price,
        taxRate:     record.taxRate,
        isActive:    checked,
      };
      const updated = await catalogService.updateService(record.id, payload);
      setServices(prev => prev.map(s => s.id === record.id ? updated : s));
      message.success(`Đã ${checked ? 'mở' : 'tắt'} dịch vụ: ${record.name}`);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Cập nhật trạng thái thất bại';
      message.error(msg);
    }
  };

  const confirmDelete = (record: IService) => {
    Modal.confirm({
      title: 'Xác nhận xóa dịch vụ',
      icon: <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />,
      content: (
        <span>
          Bạn có chắc muốn xóa dịch vụ <strong>{record.name}</strong>?{' '}
          Hành động này sẽ ảnh hưởng đến các thuê bao đang sử dụng dịch vụ này.
        </span>
      ),
      okText: 'Xóa dịch vụ',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: async () => {
        // Backend không có DELETE /services -> thông báo ngừng kinh doanh thay thế
        try {
          const updated = await catalogService.updateService(record.id, {
            name:        record.name,
            description: record.description,
            price:       record.price,
            taxRate:     record.taxRate,
            isActive:    false,
          });
          setServices(prev => prev.map(s => s.id === record.id ? updated : s));
          message.success(`Đã ngừng kinh doanh dịch vụ: ${record.name}`);
        } catch (err: any) {
          message.error(err.response?.data?.message || err.message || 'Thao tác thất bại');
        }
      },
    });
  };

  const openPriceHistory = async (record: IService) => {
    setPriceHistoryServiceName(record.name);
    setIsPriceHistoryVisible(true);
    try {
      setPriceHistoryLoading(true);
      const history = await catalogService.getPriceHistory(record.id);
      setPriceHistory(history);
    } catch (err: any) {
      message.error('Không thể tải lịch sử giá');
      setPriceHistory([]);
    } finally {
      setPriceHistoryLoading(false);
    }
  };

  // ── Import handler ──────────────────────────────────────────────────────────

  const handleImportData = async (data: any[]) => {
    const results = await Promise.allSettled(
      data.map(row =>
        catalogService.createService({
          name:        row['Tên dịch vụ'] || '',
          description: row['Mô tả'] || '',
          price:       Number(row['Giá cơ bản']) || 0,
          taxRate:     Number(row['Thuế suất (%)'] ?? row['Thuế suất']) || 10,
          isActive:    true,
        })
      )
    );

    const succeeded = results.filter(r => r.status === 'fulfilled').map(r => (r as PromiseFulfilledResult<IService>).value);
    const failed    = results.filter(r => r.status === 'rejected').length;

    if (succeeded.length > 0) {
      setServices(prev => [...succeeded, ...prev]);
      message.success(`Đã nhập ${succeeded.length} dịch vụ thành công!`);
    }
    if (failed > 0) {
      message.warning(`${failed} dịch vụ nhập thất bại (kiểm tra dữ liệu trùng lặp hoặc thiếu thông tin).`);
    }
  };

  // ── Table columns ───────────────────────────────────────────────────────────

  const columns = [
    {
      title: 'Dịch vụ & Mô tả',
      dataIndex: 'name',
      key: 'name',
      width: '38%',
      render: (_: any, record: IService) => (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <AppstoreOutlined style={{ color: '#fa8c16', fontSize: 15 }} />
            <span style={{ fontWeight: 600, color: '#262626' }}>{record.name}</span>
          </div>
          {record.description && (
            <div style={{ fontSize: 13, color: '#8c8c8c', lineHeight: 1.4 }}>
              {record.description}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Giá cơ bản',
      dataIndex: 'price',
      key: 'price',
      width: '16%',
      align: 'right' as const,
      render: (price: number) => (
        <span style={{ fontWeight: 600, color: '#f5222d' }}>{formatCurrency(price)}</span>
      ),
    },
    {
      title: 'Thuế suất',
      dataIndex: 'taxRate',
      key: 'taxRate',
      width: '10%',
      align: 'center' as const,
      render: (tax: number) => <Tag color="blue">{tax}%</Tag>,
    },
    {
      title: 'Giá sau thuế',
      key: 'priceWithTax',
      width: '16%',
      align: 'right' as const,
      render: (_: any, record: IService) => {
        const total = record.price * (1 + record.taxRate / 100);
        return <span style={{ fontWeight: 500, color: '#52c41a' }}>{formatCurrency(total)}</span>;
      },
    },
    {
      title: 'Kinh doanh',
      dataIndex: 'isActive',
      key: 'isActive',
      width: '12%',
      align: 'center' as const,
      render: (isActive: boolean, record: IService) => (
        <Switch
          checked={isActive}
          checkedChildren="Mở"
          unCheckedChildren="Tắt"
          onChange={checked => handleToggleStatus(record, checked)}
        />
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: '10%',
      align: 'center' as const,
      render: (_: any, record: IService) => (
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
          <Tooltip title="Lịch sử giá">
            <Button type="text" size="small" onClick={() => openPriceHistory(record)} style={{ color: '#722ed1' }}>
              <HistoryOutlined />
            </Button>
          </Tooltip>
          <Tooltip title="Ngừng kinh doanh">
            <Button type="text" size="small" onClick={() => confirmDelete(record)} style={{ color: '#f5222d' }}>
              <DeleteOutlined />
            </Button>
          </Tooltip>
        </Space>
      ),
    },
  ];

  // ── Price History columns ───────────────────────────────────────────────────

  const priceHistoryColumns = [
    {
      title: 'Giá cũ',
      dataIndex: 'oldPrice',
      key: 'oldPrice',
      render: (v?: number) => v != null ? formatCurrency(v) : <span style={{ color: '#bfbfbf' }}>-</span>,
    },
    {
      title: 'Giá mới',
      dataIndex: 'newPrice',
      key: 'newPrice',
      render: (v: number) => <strong style={{ color: '#f5222d' }}>{formatCurrency(v)}</strong>,
    },
    {
      title: 'VAT cũ → mới',
      key: 'taxRateChange',
      render: (_: any, r: IServicePriceHistory) => {
        if (r.oldTaxRate == null && r.newTaxRate == null) {
          return <span style={{ color: '#bfbfbf' }}>-</span>;
        }
        return (
          <Tag color={r.oldTaxRate !== r.newTaxRate ? 'orange' : 'blue'}>
            {r.oldTaxRate ?? '-'}% → {r.newTaxRate ?? '-'}%
          </Tag>
        );
      },
    },
    {
      title: 'Thay đổi bởi',
      key: 'changedBy',
      render: (_: any, r: IServicePriceHistory) =>
        r.changedBy
          ? `${r.changedBy.firstName} ${r.changedBy.lastName}`
          : '-',
    },
    {
      title: 'Thời điểm',
      dataIndex: 'changedAt',
      key: 'changedAt',
      render: (v?: string) => formatDate(v),
    },
  ];

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="page-container">
      <Breadcrumb className="page-breadcrumb">
        <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
        <Breadcrumb.Item>Quản lý Dịch vụ</Breadcrumb.Item>
        <Breadcrumb.Item>Bảng giá & Danh mục</Breadcrumb.Item>
      </Breadcrumb>

      <div className="page-header">
        <h2 className="page-title">Quản lý Dịch vụ & Bảng giá</h2>

        <div className="filter-actions">
          <Input
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            placeholder="Tìm theo tên dịch vụ..."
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
            style={{ minWidth: 170 }}
          >
            <Option value="">Tất cả trạng thái</Option>
            <Option value="ACTIVE">Đang kinh doanh</Option>
            <Option value="INACTIVE">Ngừng kinh doanh</Option>
          </Select>

          <div className="action-buttons">
            <Tooltip title="Làm mới dữ liệu">
              <Button icon={<ReloadOutlined />} onClick={fetchServices} loading={loading}>
                Làm mới
              </Button>
            </Tooltip>
            <ExcelImportButton onImported={handleImportData} />
            <ExcelExportButton
              data={excelData}
              filename="Danh_sach_dich_vu"
              sheetName="Dịch vụ"
              columnWidths={[
                { wch: 6 }, { wch: 30 }, { wch: 40 }, { wch: 15 }, { wch: 14 }, { wch: 20 }, { wch: 14 },
              ]}
            />
            <Button type="primary" onClick={openAdd} icon={<PlusOutlined />}>
              Thêm Dịch vụ
            </Button>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div style={{ marginBottom: 12, color: '#8c8c8c', fontSize: 13 }}>
        Hiển thị <strong>{filteredServices.length}</strong> / <strong>{services.length}</strong> dịch vụ
        {(filterStatus || searchQuery) && (
          <Button type="link" size="small" style={{ padding: '0 4px' }}
            onClick={() => { setSearchQuery(''); setFilterStatus(''); }}>
            Xóa bộ lọc
          </Button>
        )}
      </div>

      <Card bordered={false} className="table-card">
        <Table
          columns={columns}
          dataSource={filteredServices}
          rowKey="id"
          loading={loading}
          scroll={{ x: 900 }}
          pagination={{
            current: currentPage,
            pageSize: PAGE_SIZE,
            total: filteredServices.length,
            onChange: p => setCurrentPage(p),
            showSizeChanger: false,
            showTotal: total => `Tổng ${total} dịch vụ`,
          }}
        />
      </Card>

      {/* ── Modal Thêm / Sửa / Xem ─────────────────────────────────── */}
      <Modal
        open={isModalVisible}
        title={
          isEditMode ? 'Chỉnh sửa Dịch vụ'
          : isViewMode ? 'Chi tiết Dịch vụ'
          : 'Thêm Dịch vụ mới'
        }
        width={580}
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
                {isEditMode ? 'Cập nhật dịch vụ' : 'Thêm dịch vụ'}
              </Button>
            )}
          </div>
        }
      >
        <Form form={form} layout="vertical" disabled={isViewMode} style={{ marginTop: 16 }}>
          <Form.Item
            label="Tên dịch vụ"
            name="name"
            rules={[{ required: true, message: 'Vui lòng nhập tên dịch vụ!' }]}
          >
            <Input placeholder="VD: Internet Fiber 100Mbps" />
          </Form.Item>

          <Form.Item label="Mô tả" name="description">
            <TextArea rows={3} placeholder="Mô tả chi tiết tính năng, cam kết dịch vụ..." />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Giá cơ bản (VNĐ)"
                name="price"
                rules={[{ required: true, message: 'Vui lòng nhập giá!' }]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  step={10000}
                  formatter={v => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={v => (v ? v.replace(/[^\d]/g, '') : '0') as any}
                  placeholder="0"
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Thuế suất VAT (%)"
                name="taxRate"
                rules={[{ required: true, message: 'Vui lòng nhập thuế suất!' }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} max={100} step={1} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Trạng thái kinh doanh" name="isActive" valuePropName="checked">
            <Switch checkedChildren="Đang kinh doanh" unCheckedChildren="Ngừng kinh doanh" />
          </Form.Item>
        </Form>
      </Modal>

      {/* ── Modal Lịch sử giá ──────────────────────────────────────── */}
      <Modal
        open={isPriceHistoryVisible}
        title={<span>📊 Lịch sử thay đổi giá — <strong>{priceHistoryServiceName}</strong></span>}
        width={640}
        centered
        onCancel={() => { setIsPriceHistoryVisible(false); setPriceHistory([]); }}
        footer={<Button onClick={() => { setIsPriceHistoryVisible(false); setPriceHistory([]); }}>Đóng</Button>}
      >
        <Spin spinning={priceHistoryLoading}>
          {priceHistory.length === 0 && !priceHistoryLoading ? (
            <Empty description="Chưa có lịch sử thay đổi giá" style={{ padding: '24px 0' }} />
          ) : (
            <Table
              columns={priceHistoryColumns}
              dataSource={priceHistory}
              rowKey="id"
              size="small"
              pagination={false}
            />
          )}
        </Spin>
      </Modal>
    </div>
  );
}
