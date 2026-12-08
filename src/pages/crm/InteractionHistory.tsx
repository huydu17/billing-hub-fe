import { useState, useMemo, useEffect, useCallback } from 'react';
import { 
  Breadcrumb, 
  Input, 
  DatePicker, 
  Select, 
  Button, 
  Card, 
  Table, 
  Tag, 
  Row, 
  Col, 
  Modal, 
  Form, 
  Avatar, 
  message 
} from 'antd';
import { 
  SearchOutlined, 
  PlusOutlined, 
  PhoneOutlined, 
  TeamOutlined, 
  MailOutlined, 
  ToolOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import ExcelExportButton from '@/components/common/ExcelExportButton';
import customerService from '@/services/api/customer.service';
import type { CustomerActivity, ICustomer } from '@/types/customer.types';
import { CustomerStatus } from '@/constants/status.constants';

const { RangePicker } = DatePicker;
const { Option } = Select;
const { TextArea } = Input;

export default function InteractionHistoryView() {
  const [form] = Form.useForm();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [dateRange, setDateRange] = useState<any>(null);
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [activities, setActivities] = useState<CustomerActivity[]>([]);
  const [customers, setCustomers] = useState<ICustomer[]>([]);

  // Fetch all activities and customer list
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [actRes, custRes] = await Promise.all([
        customerService.getAllActivities(0, 200),
        customerService.getCustomers(0, 500)
      ]);
      setActivities(actRes.content || []);
      setCustomers(custRes.content || []);
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Không thể tải lịch sử tương tác');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredInteractions = useMemo(() => {
    return activities.filter(item => {
      const q = searchQuery.toLowerCase();
      const customerName = item.customer?.name?.toLowerCase() || '';
      const notes = item.notes?.toLowerCase() || '';
      const action = item.action?.toLowerCase() || '';
      const matchSearch = !q || customerName.includes(q) || notes.includes(q) || action.includes(q);
      const matchType = !filterType || item.action === filterType;

      let matchDate = true;
      if (dateRange && dateRange[0] && dateRange[1] && item.createdAt) {
        const itemDate = new Date(item.createdAt).getTime();
        const start = new Date(dateRange[0]).setHours(0, 0, 0, 0);
        const end = new Date(dateRange[1]).setHours(23, 59, 59, 999);
        matchDate = itemDate >= start && itemDate <= end;
      }

      return matchSearch && matchType && matchDate;
    });
  }, [activities, searchQuery, filterType, dateRange]);

  const excelData = useMemo(() => {
    return filteredInteractions.map(item => {
      const dt = item.createdAt ? new Date(item.createdAt) : new Date();
      return {
        'Thời gian': dt.toLocaleString('vi-VN'),
        'Khách hàng': item.customer?.name || 'Chưa xác định',
        'Loại tương tác': item.action,
        'Nội dung': item.notes || '',
        'Người thực hiện': item.user ? `${item.user.firstName} ${item.user.lastName}` : 'Hệ thống'
      };
    });
  }, [filteredInteractions]);

  const getTypeColor = (type: string) => {
    if (type === 'CALL') return 'blue';
    if (type === 'MEETING') return 'purple';
    if (type === 'EMAIL' || type === 'DUNNING_REMINDER') return 'cyan';
    if (type === 'SUPPORT') return 'orange';
    if (type === 'SUBSCRIPTION_CREATED' || type === 'AUTO_REACTIVATED_PAID' || type === 'CUSTOMER_REACTIVATED') return 'green';
    if (type === 'AUTO_INVOICE_GENERATED') return 'geekblue';
    if (type === 'SUBSCRIPTION_CANCELLED' || type === 'AUTO_SUSPENDED_OVERDUE' || type === 'AUTO_CHURNED_NO_ACTIVE_SUB') return 'red';
    return 'default';
  };

  const getActionLabel = (type: string) => {
    switch (type) {
      case 'CALL': return 'Gọi điện';
      case 'MEETING': return 'Gặp mặt';
      case 'EMAIL': return 'Gửi Email';
      case 'SUPPORT': return 'Hỗ trợ kỹ thuật';
      case 'CUSTOMER_CREATED': return 'Tạo khách hàng';
      case 'CUSTOMER_UPDATED': return 'Cập nhật TT';
      case 'STATUS_CHANGED': return 'Đổi trạng thái';
      case 'CUSTOMER_DELETED': return 'Xóa khách hàng';
      case 'SUBSCRIPTION_CREATED': return 'Đăng ký thuê bao';
      case 'SUBSCRIPTION_CANCELLED': return 'Hủy thuê bao';
      case 'AUTO_INVOICE_GENERATED': return 'Chốt cước tự động';
      case 'DUNNING_REMINDER': return 'Nhắc nợ tự động';
      case 'AUTO_SUSPENDED_OVERDUE': return 'Tự động tạm khóa';
      case 'AUTO_REACTIVATED_PAID': return 'Mở khóa sau thanh toán';
      case 'AUTO_CHURNED_NO_ACTIVE_SUB': return 'Tự động ngừng SD';
      case 'CUSTOMER_REACTIVATED': return 'Khách hàng quay lại';
      default: return type;
    }
  };

  const showAddModal = () => {
    form.resetFields();
    form.setFieldsValue({
      action: 'CALL',
      notes: ''
    });
    setIsAddModalVisible(true);
  };

  const handleAddInteraction = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      await customerService.createActivity(values.customerId, values.action, values.notes);
      message.success('Đã ghi nhận tương tác thành công!');
      setIsAddModalVisible(false);
      loadData();
    } catch (err: any) {
      if (err?.errorFields) return; // Validation error
      message.error(err?.response?.data?.message || 'Ghi nhận tương tác thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { 
      title: 'Thời gian', 
      dataIndex: 'createdAt', 
      key: 'createdAt', 
      width: '14%',
      render: (val: string) => {
        if (!val) return '—';
        const d = new Date(val);
        return (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 500, color: '#262626' }}>{d.toLocaleDateString('vi-VN')}</span>
            <span style={{ fontSize: 12, color: '#8c8c8c' }}>{d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        );
      }
    },
    { 
      title: 'Khách hàng', 
      key: 'customer', 
      width: '22%',
      render: (_: any, record: CustomerActivity) => (
        <div>
          <span style={{ fontWeight: 600, color: '#1890ff' }}>{record.customer?.name || 'Khách hàng #' + (record.customer?.id || '—')}</span>
          {record.customer?.phone && (
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>{record.customer.phone}</div>
          )}
        </div>
      )
    },
    { 
      title: 'Phân loại', 
      dataIndex: 'action', 
      key: 'action', 
      width: '16%',
      render: (action: string) => (
        <Tag 
          color={getTypeColor(action)} 
          style={{ minWidth: 90, textAlign: 'center' }}
          icon={
            action === 'CALL' ? <PhoneOutlined /> : 
            action === 'MEETING' ? <TeamOutlined /> : 
            action === 'EMAIL' ? <MailOutlined /> : <ToolOutlined />
          }
        >
          {getActionLabel(action)}
        </Tag>
      )
    },
    { 
      title: 'Nội dung trao đổi / Ghi chú', 
      dataIndex: 'notes', 
      key: 'notes', 
      width: '32%',
      render: (notes: string) => (
        <p style={{ margin: 0, fontSize: 13, color: '#595959', whiteSpace: 'pre-wrap' }}>
          {notes || 'Không có ghi chú thêm'}
        </p>
      )
    },
    { 
      title: 'Người thực hiện', 
      key: 'user', 
      width: '16%',
      render: (_: any, record: CustomerActivity) => {
        const name = record.user ? `${record.user.firstName || ''} ${record.user.lastName || ''}`.trim() : 'Hệ thống';
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Avatar size="small" style={{ backgroundColor: '#1890ff' }}>{name.charAt(0) || 'U'}</Avatar>
            <span>{name}</span>
          </div>
        );
      }
    }
  ];

  return (
    <div className="page-container">
      <Breadcrumb className="page-breadcrumb">
        <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
        <Breadcrumb.Item>Khách hàng (CRM)</Breadcrumb.Item>
        <Breadcrumb.Item>Lịch sử Tương tác</Breadcrumb.Item>
      </Breadcrumb>

      <div className="page-header">
        <h2 className="page-title">Lịch sử Tương tác</h2>
        
        <div className="filter-actions">
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Tìm theo khách hàng, ghi chú..."
            style={{ width: 250 }}
            allowClear
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
          />

          <RangePicker 
            value={dateRange} 
            onChange={setDateRange} 
            style={{ width: 260 }} 
            placeholder={['Từ ngày', 'Đến ngày']} 
          />

          <Select value={filterType} onChange={val => setFilterType(val || '')} placeholder="Loại tương tác" style={{ width: 160 }} allowClear>
            <Option value="">Tất cả loại</Option>
            <Option value="CALL">Gọi điện</Option>
            <Option value="MEETING">Gặp mặt</Option>
            <Option value="EMAIL">Gửi Email</Option>
            <Option value="SUPPORT">Hỗ trợ kỹ thuật</Option>
            <Option value="CUSTOMER_CREATED">Tạo khách hàng</Option>
            <Option value="CUSTOMER_UPDATED">Cập nhật TT</Option>
            <Option value="STATUS_CHANGED">Đổi trạng thái</Option>
          </Select>

          <div className="action-buttons">
            <Button icon={<ReloadOutlined />} onClick={loadData} loading={loading}>
              Làm mới
            </Button>
            <ExcelExportButton 
              data={excelData} 
              filename="Lich_su_tuong_tac" 
              sheetName="Tương tác"
              columnWidths={[{ wch: 18 }, { wch: 30 }, { wch: 18 }, { wch: 45 }, { wch: 22 }]}
            />
            <Button type="primary" onClick={showAddModal} icon={<PlusOutlined />}>
              Ghi nhận Tương tác
            </Button>
          </div>
        </div>
      </div>

      <Card bordered={false} className="table-card">
        <Table
          columns={columns}
          dataSource={filteredInteractions}
          rowKey={(record) => record.id}
          loading={loading}
          scroll={{ x: 850 }}
          pagination={{ pageSize: 10, showTotal: (total) => `Tổng cộng ${total} tương tác` }}
        />
      </Card>

      {/* Modal Thêm Tương tác */}
      <Modal
        open={isAddModalVisible}
        title="Ghi nhận Tương tác mới"
        okText="Lưu lại"
        cancelText="Hủy"
        confirmLoading={submitting}
        onOk={handleAddInteraction}
        onCancel={() => setIsAddModalVisible(false)}
      >
        <Form form={form} layout="vertical">
          <Form.Item 
            label="Khách hàng" 
            name="customerId" 
            rules={[{ required: true, message: 'Vui lòng chọn khách hàng!' }]}
          >
            <Select 
              placeholder="Chọn khách hàng..." 
              showSearch 
              optionFilterProp="children"
              filterOption={(input, option) => 
                (option?.children as unknown as string || '').toLowerCase().includes(input.toLowerCase())
              }
            >
              {customers.map(c => {
                const contact = c.phone ? ` (${c.phone})` : (c.email ? ` (${c.email})` : '');
                const badge =
                  c.status === CustomerStatus.LEAD
                    ? ' [Tiềm năng]'
                    : c.status === CustomerStatus.SUSPENDED
                      ? ' [Tạm ngừng]'
                      : c.status === CustomerStatus.CHURNED
                        ? ' [Ngừng sử dụng]'
                        : '';
                return (
                  <Option key={c.id} value={c.id}>
                    {`${c.name}${contact}${badge}`}
                  </Option>
                );
              })}
            </Select>
          </Form.Item>
          
          <Row gutter={16}>
            <Col span={24}>
              <Form.Item 
                label="Loại tương tác" 
                name="action" 
                rules={[{ required: true, message: 'Vui lòng chọn loại tương tác!' }]}
              >
                <Select placeholder="Chọn loại...">
                  <Option value="CALL">Gọi điện thoại</Option>
                  <Option value="MEETING">Gặp mặt trực tiếp</Option>
                  <Option value="EMAIL">Gửi Email</Option>
                  <Option value="SUPPORT">Hỗ trợ kỹ thuật</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item 
            label="Nội dung trao đổi / Kết quả" 
            name="notes"
            rules={[{ required: true, message: 'Vui lòng nhập nội dung trao đổi!' }]}
          >
            <TextArea rows={4} placeholder="Ghi chú lại chi tiết cuộc gọi, buổi họp hoặc yêu cầu từ khách hàng..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
