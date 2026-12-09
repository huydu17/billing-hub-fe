import { useState, useMemo, useEffect, useCallback } from 'react';
import { 
  Breadcrumb, 
  Card, 
  Tabs, 
  Input, 
  Select, 
  Table, 
  Tag, 
  Space, 
  Tooltip, 
  Button, 
  Modal, 
  message 
} from 'antd';
import { 
  SearchOutlined, 
  EyeOutlined,
  WindowsOutlined, 
  AppleOutlined, 
  AndroidOutlined, 
  GlobalOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import ExcelExportButton from '@/components/common/ExcelExportButton';
import auditService, { type IAuditLogData, type IAccessLogData } from '@/services/api/audit.service';
import './system.css';

const { Option } = Select;

export default function AuditLogView() {
  const [activeTab, setActiveTab] = useState('data-logs');

  // --- DATA LOGS STATE ---
  const [searchQueryData, setSearchQueryData] = useState('');
  const [filterActionData, setFilterActionData] = useState('');
  const [dataLogs, setDataLogs] = useState<IAuditLogData[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // --- ACCESS LOGS STATE ---
  const [searchQueryAccess, setSearchQueryAccess] = useState('');
  const [accessLogs, setAccessLogs] = useState<IAccessLogData[]>([]);
  const [loadingAccess, setLoadingAccess] = useState(false);

  // --- DETAIL MODAL STATE ---
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedLog, setSelectedLog] = useState<IAuditLogData | null>(null);

  // --- FETCH LOGS ---
  const fetchDataLogs = useCallback(async () => {
    setLoadingData(true);
    try {
      const logs = await auditService.getAuditLogs(0, 500);
      setDataLogs(logs);
    } catch (err: any) {
      message.error(err.message || 'Không thể tải nhật ký dữ liệu');
    } finally {
      setLoadingData(false);
    }
  }, []);

  const fetchAccessLogs = useCallback(async () => {
    setLoadingAccess(true);
    try {
      const logs = await auditService.getAccessLogs();
      setAccessLogs(logs);
    } catch (err: any) {
      message.error(err.message || 'Không thể tải nhật ký truy cập');
    } finally {
      setLoadingAccess(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'data-logs') {
      fetchDataLogs();
    } else {
      fetchAccessLogs();
    }
  }, [activeTab, fetchDataLogs, fetchAccessLogs]);

  const formatDate = (iso?: string) => {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleString('vi-VN');
    } catch {
      return iso;
    }
  };

  const getActionColor = (action: string) => {
    switch (action?.toUpperCase()) {
      case 'CREATE': return 'green';
      case 'UPDATE':
      case 'STATUS_CHANGE': return 'orange';
      case 'DELETE':
      case 'CANCEL':
      case 'AUTO_SUSPEND': return 'red';
      case 'WIN_BACK': return 'cyan';
      default: return 'blue';
    }
  };

  const getActionLabel = (action: string) => {
    switch (action?.toUpperCase()) {
      case 'CREATE': return 'Tạo mới';
      case 'UPDATE': return 'Cập nhật';
      case 'DELETE': return 'Xóa';
      case 'ISSUE': return 'Phát hành';
      case 'CANCEL': return 'Hủy bỏ';
      case 'STATUS_CHANGE': return 'Đổi trạng thái';
      case 'WIN_BACK': return 'Kích hoạt lại';
      case 'AUTO_SUSPEND': return 'Tự động tạm ngưng';
      default: return action || '-';
    }
  };

  const getEntityLabel = (entityName?: string) => {
    switch (entityName?.toLowerCase()) {
      case 'invoice': return 'Hóa đơn';
      case 'customer': return 'Khách hàng';
      case 'subscription': return 'Thuê bao';
      case 'payment': return 'Thanh toán';
      case 'service': return 'Dịch vụ';
      case 'user': return 'Nhân viên';
      case 'role': return 'Phân quyền';
      case 'systemsetting': return 'Cấu hình hệ thống';
      default: return entityName || '-';
    }
  };

  const formatAuditValue = (val?: string | null) => {
    if (!val) return 'Không có';
    const map: Record<string, string> = {
      DRAFT: 'Bản nháp',
      ISSUED: 'Đã phát hành',
      PAID: 'Đã thanh toán',
      OVERDUE: 'Quá hạn',
      CANCELLED: 'Đã hủy',
      ACTIVE: 'Đang hoạt động',
      LEAD: 'Tiềm năng',
      SUSPENDED: 'Tạm ngưng',
      CHURNED: 'Ngừng sử dụng',
    };
    const trimmed = val.trim();
    return map[trimmed.toUpperCase()] || val;
  };

  const getEventTag = (eventType: string) => {
    switch (eventType) {
      case 'LOGIN_ATTEMPT':
        return <Tag color="blue">Yêu cầu đăng nhập</Tag>;
      case 'LOGIN_ATTEMPT_SUCCESS':
        return <Tag color="green">Đăng nhập thành công</Tag>;
      case 'LOGIN_ATTEMPT_FAILURE':
        return <Tag color="red">Đăng nhập thất bại</Tag>;
      case 'PASSWORD_UPDATE':
        return <Tag color="orange">Đổi mật khẩu</Tag>;
      case 'PROFILE_UPDATE':
        return <Tag color="cyan">Cập nhật hồ sơ</Tag>;
      case 'MFA_UPDATE':
        return <Tag color="purple">Cập nhật xác thực 2 bước</Tag>;
      case 'LOGOUT':
        return <Tag color="default">Đăng xuất</Tag>;
      default:
        return <Tag color="blue">{eventType}</Tag>;
    }
  };

  const showDetailModal = (record: IAuditLogData) => {
    setSelectedLog(record);
    setIsModalVisible(true);
  };

  // --- FILTERS & EXPORT ---
  const filteredDataLogs = useMemo(() => {
    return dataLogs.filter(log => {
      const q = searchQueryData.toLowerCase().trim();
      const matchSearch = !q || 
        log.changedByEmail?.toLowerCase().includes(q) || 
        log.changedByName?.toLowerCase().includes(q) ||
        log.entityName?.toLowerCase().includes(q);
      const matchAction = !filterActionData || log.action === filterActionData;
      return matchSearch && matchAction;
    });
  }, [dataLogs, searchQueryData, filterActionData]);

  const excelDataDataLogs = useMemo(() => {
    return filteredDataLogs.map(log => ({
      'Thời gian': formatDate(log.changedAt),
      'Người thực hiện': log.changedByName,
      'Email': log.changedByEmail,
      'Hành động': getActionLabel(log.action),
      'Đối tượng': `${getEntityLabel(log.entityName)} #${log.entityId}`
    }));
  }, [filteredDataLogs]);

  const filteredAccessLogs = useMemo(() => {
    return accessLogs.filter(log => {
      const q = searchQueryAccess.toLowerCase().trim();
      return !q || 
        log.userEmail.toLowerCase().includes(q) || 
        log.userName.toLowerCase().includes(q) ||
        log.ipAddress?.includes(q);
    });
  }, [accessLogs, searchQueryAccess]);

  const excelDataAccessLogs = useMemo(() => {
    return filteredAccessLogs.map(log => ({
      'Thời gian': formatDate(log.createdAt),
      'Người dùng': log.userName,
      'Email': log.userEmail,
      'Sự kiện': log.eventType,
      'Thiết bị': log.device,
      'Địa chỉ IP': log.ipAddress
    }));
  }, [filteredAccessLogs]);

  // --- TABLE COLUMNS ---
  const dataColumns = [
    { 
      title: 'Thời gian', 
      dataIndex: 'changedAt', 
      key: 'changedAt', 
      width: '18%', 
      render: (text: string) => <span style={{ color: '#595959' }}>{formatDate(text)}</span> 
    },
    {
      title: 'Người thực hiện',
      key: 'user',
      width: '25%',
      render: (_: any, record: IAuditLogData) => (
        <div>
          <div style={{ fontWeight: 600, color: '#262626' }}>{record.changedByName}</div>
          <div style={{ fontSize: 12, color: '#8c8c8c' }}>{record.changedByEmail}</div>
        </div>
      ),
    },
    {
      title: 'Hành động',
      dataIndex: 'action',
      key: 'action',
      width: '15%',
      align: 'center' as const,
      render: (action: string) => (
        <Tag color={getActionColor(action)} style={{ fontWeight: 500 }}>
          {getActionLabel(action)}
        </Tag>
      ),
    },
    { 
      title: 'Tài nguyên / Đối tượng', 
      key: 'resource', 
      width: '25%', 
      render: (_: any, record: IAuditLogData) => (
        <span style={{ background: '#f5f5f5', padding: '2px 8px', borderRadius: 4, fontWeight: 500 }}>
          {getEntityLabel(record.entityName)} #{record.entityId}
        </span>
      ) 
    },
    {
      title: 'Chi tiết',
      key: 'details',
      width: '12%',
      align: 'center' as const,
      render: (_: any, record: IAuditLogData) => (
        <Tooltip title="Xem chi tiết thay đổi">
          <Button type="text" size="small" onClick={() => showDetailModal(record)} style={{ color: '#1890ff' }}>
            <EyeOutlined /> Chi tiết
          </Button>
        </Tooltip>
      ),
    }
  ];

  const accessColumns = [
    { 
      title: 'Thời gian', 
      dataIndex: 'createdAt', 
      key: 'createdAt', 
      width: '20%', 
      render: (text: string) => <span style={{ color: '#595959' }}>{formatDate(text)}</span> 
    },
    {
      title: 'Người dùng',
      key: 'user',
      width: '25%',
      render: (_: any, record: IAccessLogData) => (
        <div>
          <div style={{ fontWeight: 600, color: '#262626' }}>{record.userName}</div>
          <div style={{ fontSize: 12, color: '#8c8c8c' }}>{record.userEmail}</div>
        </div>
      ),
    },
    {
      title: 'Sự kiện bảo mật',
      dataIndex: 'eventType',
      key: 'event',
      width: '22%',
      render: (event: string) => getEventTag(event),
    },
    {
      title: 'Thiết bị & Trình duyệt',
      dataIndex: 'device',
      key: 'device',
      width: '20%',
      render: (device: string) => {
        const d = device || '';
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {d.includes('Windows') && <WindowsOutlined style={{ color: '#1890ff' }} />}
            {d.includes('Mac') && <AppleOutlined style={{ color: '#8c8c8c' }} />}
            {d.includes('Android') && <AndroidOutlined style={{ color: '#52c41a' }} />}
            {!d.includes('Windows') && !d.includes('Mac') && !d.includes('Android') && <GlobalOutlined />}
            <span style={{ fontSize: 13 }}>{d || 'Web Browser'}</span>
          </div>
        );
      },
    },
    { 
      title: 'Địa chỉ IP', 
      dataIndex: 'ipAddress', 
      key: 'ip', 
      width: '13%', 
      render: (text: string) => (
        <span style={{ fontFamily: 'monospace', background: '#f5f5f5', padding: '2px 6px', borderRadius: 4, color: '#595959' }}>
          {text || '-'}
        </span>
      ) 
    }
  ];

  const tabItems = [
    {
      key: 'data-logs',
      label: 'Nhật ký dữ liệu',
      children: (
        <div className="tab-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
            <Input
              value={searchQueryData}
              onChange={e => setSearchQueryData(e.target.value)}
              placeholder="Tìm theo email, đối tượng..."
              style={{ width: 260 }}
              allowClear
              prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
            />
            <Select 
              value={filterActionData} 
              onChange={val => setFilterActionData(val)} 
              placeholder="Hành động" 
              style={{ width: 160 }} 
              allowClear
            >
              <Option value="">Tất cả</Option>
              <Option value="CREATE">Thêm mới</Option>
              <Option value="UPDATE">Cập nhật</Option>
              <Option value="DELETE">Xóa</Option>
              <Option value="ISSUE">Phát hành hóa đơn</Option>
              <Option value="CANCEL">Hủy</Option>
              <Option value="STATUS_CHANGE">Đổi trạng thái</Option>
              <Option value="AUTO_CREATE">Tạo tự động</Option>
              <Option value="WIN_BACK">Tái kích hoạt</Option>
            </Select>

            <Button icon={<ReloadOutlined />} onClick={fetchDataLogs}>Làm mới</Button>
            <ExcelExportButton 
              data={excelDataDataLogs} 
              filename="Nhat_ky_du_lieu" 
              sheetName="Nhật ký dữ liệu"
              columnWidths={[{ wch: 22 }, { wch: 20 }, { wch: 25 }, { wch: 15 }, { wch: 25 }]}
            />
          </div>

          <Table
            columns={dataColumns}
            dataSource={filteredDataLogs}
            rowKey={(record) => record.id}
            loading={loadingData}
            scroll={{ x: 820 }}
            pagination={{ pageSize: 15 }}
          />
        </div>
      )
    },
    {
      key: 'access-logs',
      label: 'Nhật ký đăng nhập & thiết bị',
      children: (
        <div className="tab-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
            <Input
              value={searchQueryAccess}
              onChange={e => setSearchQueryAccess(e.target.value)}
              placeholder="Tìm theo email, IP..."
              style={{ width: 260 }}
              allowClear
              prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
            />

            <Button icon={<ReloadOutlined />} onClick={fetchAccessLogs}>Làm mới</Button>
            <ExcelExportButton 
              data={excelDataAccessLogs} 
              filename="Nhat_ky_truy_cap" 
              sheetName="Nhật ký truy cập"
              columnWidths={[{ wch: 22 }, { wch: 20 }, { wch: 25 }, { wch: 25 }, { wch: 20 }, { wch: 15 }]}
            />
          </div>

          <Table
            columns={accessColumns}
            dataSource={filteredAccessLogs}
            rowKey={(record) => record.id}
            loading={loadingAccess}
            scroll={{ x: 900 }}
            pagination={{ pageSize: 15 }}
          />
        </div>
      )
    }
  ];

  return (
    <div className="page-container">
      {/* Breadcrumb */}
      <Breadcrumb className="page-breadcrumb">
        <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
        <Breadcrumb.Item>Hệ thống</Breadcrumb.Item>
        <Breadcrumb.Item>Nhật ký hoạt động</Breadcrumb.Item>
      </Breadcrumb>

      <div className="page-header">
        <h2 className="page-title">Nhật ký kiểm toán & truy cập hệ thống</h2>
      </div>

      <Card bordered={false} className="tabs-card">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
          tabBarStyle={{ padding: '8px 24px 0', marginBottom: 0 }}
        />
      </Card>

      {/* Detail Modal */}
      <Modal
        open={isModalVisible}
        title={`Chi tiết thay đổi — ${getEntityLabel(selectedLog?.entityName)} #${selectedLog?.entityId}`}
        onCancel={() => setIsModalVisible(false)}
        footer={[
          <Button key="close" type="primary" onClick={() => setIsModalVisible(false)}>
            Đóng
          </Button>
        ]}
        width={650}
      >
        {selectedLog && (
          <div style={{ padding: '8px 0' }}>
            <p><strong>Người thực hiện:</strong> {selectedLog.changedByName} — {selectedLog.changedByEmail}</p>
            <p><strong>Thời gian:</strong> {formatDate(selectedLog.changedAt)}</p>
            <p><strong>Hành động:</strong> <Tag color={getActionColor(selectedLog.action)}>{getActionLabel(selectedLog.action)}</Tag></p>

            <div style={{ marginTop: 16 }}>
              <div style={{ marginBottom: 12 }}>
                <strong style={{ color: '#f5222d' }}>Dữ liệu trước thay đổi:</strong>
                <pre style={{ background: '#fff1f0', padding: 12, borderRadius: 6, maxHeight: 150, overflow: 'auto', marginTop: 4, fontFamily: 'inherit', whiteSpace: 'pre-wrap' }}>
                  {formatAuditValue(selectedLog.oldValue)}
                </pre>
              </div>

              <div>
                <strong style={{ color: '#52c41a' }}>Dữ liệu sau thay đổi:</strong>
                <pre style={{ background: '#f6ffed', padding: 12, borderRadius: 6, maxHeight: 150, overflow: 'auto', marginTop: 4, fontFamily: 'inherit', whiteSpace: 'pre-wrap' }}>
                  {formatAuditValue(selectedLog.newValue)}
                </pre>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
