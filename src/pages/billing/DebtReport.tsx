import { useState, useMemo, useEffect, useCallback } from 'react';
import { 
  Breadcrumb, 
  Input, 
  Button, 
  Card, 
  Table, 
  Row,
  Col,
  Statistic,
  message,
  Popconfirm,
  Modal,
  Grid
} from 'antd';
import { 
  SearchOutlined, 
  MailOutlined,
  ReloadOutlined,
  AlertOutlined,
  CheckCircleOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';
import ExcelExportButton from '@/components/common/ExcelExportButton';
import invoiceService from '@/services/api/invoice.service';
import type { ICustomerDebt, IDunningBatchResult } from '@/types/invoice.types';

const { useBreakpoint } = Grid;

export default function DebtReportView() {
  const screens = useBreakpoint();
  const isMobile = screens.md === false;
  const [searchQuery, setSearchQuery] = useState('');
  const [debts, setDebts] = useState<ICustomerDebt[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [dunningLoading, setDunningLoading] = useState(false);
  const [dunningResult, setDunningResult] = useState<IDunningBatchResult | null>(null);
  const [isDunningModalOpen, setIsDunningModalOpen] = useState(false);

  const formatCurrency = (val: number) => {
    if (!val || val === 0) return '-';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const fetchDebtReport = useCallback(async () => {
    setLoading(true);
    try {
      const data = await invoiceService.getDebtReport();
      setDebts(data);
    } catch (err: any) {
      message.error(err.message || 'Không thể tải báo cáo công nợ');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDebtReport();
  }, [fetchDebtReport]);

  const filteredDebts = useMemo(() => {
    return debts.filter(item => {
      const q = searchQuery.toLowerCase().trim();
      return !q || item.customerName.toLowerCase().includes(q) ||
        (item.customerEmail?.toLowerCase().includes(q) ?? false);
    });
  }, [debts, searchQuery]);

  // Gửi email nhắc nợ
  const sendReminder = async (record: ICustomerDebt) => {
    setSendingId(record.customerId);
    try {
      await invoiceService.sendDebtReminder(record.customerId);
      message.success(`Đã gửi email nhắc nợ thành công tới ${record.customerName}!`);
    } catch (err: any) {
      message.error(err.message || 'Gửi email nhắc nợ thất bại');
    } finally {
      setSendingId(null);
    }
  };

  // Kích hoạt Dunning Job thủ công
  const handleTriggerDunning = async () => {
    setDunningLoading(true);
    try {
      const result = await invoiceService.triggerDunningJob();
      setDunningResult(result);
      setIsDunningModalOpen(true);
      message.success('Đã hoàn tất tiến trình quét Dunning & nhắc nợ!');
      fetchDebtReport();
    } catch (err: any) {
      message.error(err.message || 'Kích hoạt Dunning Job thất bại');
    } finally {
      setDunningLoading(false);
    }
  };

  // Thống kê nhanh
  const stats = useMemo(() => {
    let totalAll = 0;
    let notDueTotal = 0;
    let overdueTotal = 0;

    debts.forEach(d => {
      totalAll += d.totalDebt;
      notDueTotal += d.notDue;
      overdueTotal += (d.overdue30 + d.overdue60 + d.overdue90);
    });

    return { totalAll, notDueTotal, overdueTotal };
  }, [debts]);

  const excelData = useMemo(() => {
    return debts.map(item => ({
      'Khách hàng': item.customerName,
      'Email': item.customerEmail || '',
      'Số hóa đơn nợ': item.unpaidInvoicesCount,
      'Tổng công nợ': item.totalDebt,
      'Chưa tới hạn': item.notDue,
      'Nợ quá hạn (1-30 ngày)': item.overdue30,
      'Nợ quá hạn (31-60 ngày)': item.overdue60,
      'Nợ quá hạn (> 60 ngày)': item.overdue90
    }));
  }, [debts]);

  const columns = [
    { 
      title: 'Khách hàng', 
      dataIndex: 'customerName', 
      key: 'customerName', 
      width: isMobile ? 200 : 250, 
      fixed: isMobile ? undefined : ('left' as const),
      render: (text: string, r: ICustomerDebt) => (
        <div>
          <span style={{ fontWeight: 600, color: '#1890ff' }}>{text}</span>
          {r.customerEmail && <div style={{ fontSize: 12, color: '#8c8c8c' }}>{r.customerEmail}</div>}
        </div>
      )
    },
    { 
      title: 'Tổng công nợ', 
      dataIndex: 'totalDebt', 
      key: 'totalDebt', 
      width: 150, 
      align: 'right' as const,
      render: (val: number) => (
        <strong style={{ color: '#f5222d', fontSize: 14 }}>
          {formatCurrency(val)}
        </strong>
      )
    },
    { 
      title: 'Chưa tới hạn', 
      dataIndex: 'notDue', 
      key: 'notDue', 
      width: 130, 
      align: 'right' as const,
      render: (val: number) => <span style={{ color: '#595959' }}>{formatCurrency(val)}</span>
    },
    { 
      title: 'Phân tích tuổi nợ quá hạn', 
      children: [
        { 
          title: '1-30 Ngày', 
          dataIndex: 'overdue30', 
          key: 'overdue30', 
          width: 130, 
          align: 'right' as const,
          render: (val: number) => <span style={{ color: '#faad14', fontWeight: 500 }}>{formatCurrency(val)}</span>
        },
        { 
          title: '31-60 Ngày', 
          dataIndex: 'overdue60', 
          key: 'overdue60', 
          width: 130, 
          align: 'right' as const,
          render: (val: number) => <span style={{ color: '#fa8c16', fontWeight: 500 }}>{formatCurrency(val)}</span>
        },
        { 
          title: 'Trên 60 Ngày', 
          dataIndex: 'overdue90', 
          key: 'overdue90', 
          width: 130, 
          align: 'right' as const,
          render: (val: number) => <strong style={{ color: '#f5222d' }}>{formatCurrency(val)}</strong>
        }
      ]
    },
    { 
      title: 'Thao tác', 
      key: 'actions', 
      width: 140, 
      align: 'center' as const, 
      fixed: isMobile ? undefined : ('right' as const),
      render: (_: any, record: ICustomerDebt) => {
        const hasOverdue = (record.overdue30 + record.overdue60 + record.overdue90) > 0;
        return (
          <Popconfirm
            title="Gửi email đôn đốc nhắc nợ"
            description={`Gửi thông báo nhắc nợ tới ${record.customerName} (${record.customerEmail})?`}
            onConfirm={() => sendReminder(record)}
            okText="Gửi nhắc nợ"
            cancelText="Hủy"
            disabled={!hasOverdue || !record.customerEmail}
          >
            <Button 
              type="primary" 
              danger 
              size="small" 
              loading={sendingId === record.customerId}
              disabled={!hasOverdue || !record.customerEmail}
              icon={<MailOutlined />}
            >
              Gửi nhắc nợ
            </Button>
          </Popconfirm>
        );
      }
    }
  ];

  return (
    <div className="page-container">
      {/* Breadcrumb */}
      <Breadcrumb className="page-breadcrumb">
        <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
        <Breadcrumb.Item>Tài chính & Cước</Breadcrumb.Item>
        <Breadcrumb.Item>Báo cáo Công nợ</Breadcrumb.Item>
      </Breadcrumb>

      {/* Header */}
      <div className="page-header">
        <h2 className="page-title">Báo cáo Phân tích Tuổi nợ Doanh nghiệp (Aging Report)</h2>
        
        <div className="filter-actions" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên KH, email..."
            style={{ width: 260 }}
            allowClear
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
          />

          <Button icon={<ReloadOutlined />} onClick={fetchDebtReport}>Làm mới</Button>
          <Popconfirm
            title="Chạy tiến trình Dunning & Nhắc nợ"
            description="Hệ thống sẽ quét hóa đơn quá hạn, gửi email nhắc nợ và tự động tạm khóa (SUSPENDED) nếu bật Auto-Suspend. Tiếp tục?"
            onConfirm={handleTriggerDunning}
            okText="Chạy ngay"
            cancelText="Hủy"
          >
            <Button
              type="primary"
              icon={<ThunderboltOutlined />}
              loading={dunningLoading}
              style={{ backgroundColor: '#fa8c16', borderColor: '#fa8c16' }}
            >
              Chạy Dunning Job
            </Button>
          </Popconfirm>
          <ExcelExportButton 
            data={excelData} 
            filename="Bao_cao_cong_no_khach_hang" 
            sheetName="Công nợ"
            columnWidths={[{ wch: 25 }, { wch: 25 }, { wch: 15 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }]}
          />
        </div>
      </div>

      {/* Thống kê tuổi nợ */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} md={8}>
          <Card bordered={false} style={{ height: '100%' }}>
            <Statistic 
              title="Tổng công nợ toàn hệ thống" 
              value={stats.totalAll}
              formatter={(v) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(v))}
              valueStyle={{ color: '#f5222d', fontWeight: 700 }}
              prefix={<AlertOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card bordered={false} style={{ height: '100%' }}>
            <Statistic 
              title="Công nợ trong hạn" 
              value={stats.notDueTotal} 
              formatter={(v) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(v))}
              valueStyle={{ color: '#1890ff', fontWeight: 600 }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card bordered={false} style={{ height: '100%' }}>
            <Statistic 
              title="Công nợ đã quá hạn (Cần thu hồi)" 
              value={stats.overdueTotal} 
              formatter={(v) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(v))}
              valueStyle={{ color: '#fa8c16', fontWeight: 700 }}
              prefix={<AlertOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* Data Table */}
      <Card bordered={false} className="table-card">
        <Table
          columns={columns}
          dataSource={filteredDebts}
          rowKey={(record) => record.customerId}
          loading={loading}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 1100 }}
        />
      </Card>

      <Modal
        open={isDunningModalOpen}
        title="Kết quả Tiến trình Dunning & Nhắc nợ"
        width={640}
        onCancel={() => setIsDunningModalOpen(false)}
        footer={[
          <Button key="close" type="primary" onClick={() => setIsDunningModalOpen(false)}>
            Đóng
          </Button>
        ]}
      >
        {dunningResult && (
          <div>
            <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
              <Col xs={12} sm={6}>
                <Statistic title="HĐ Quá hạn mới" value={dunningResult.overdueInvoicesCount} valueStyle={{ color: '#cf1322' }} />
              </Col>
              <Col xs={12} sm={6}>
                <Statistic title="Email đã gửi" value={dunningResult.reminderEmailsSentCount} valueStyle={{ color: '#1890ff' }} />
              </Col>
              <Col xs={12} sm={6}>
                <Statistic title="KH Tạm khóa" value={dunningResult.suspendedCustomersCount} valueStyle={{ color: '#fa8c16' }} />
              </Col>
              <Col xs={12} sm={6}>
                <Statistic title="Bỏ qua (Anti-spam)" value={dunningResult.skippedDueToAntiSpamCount} />
              </Col>
            </Row>
            {dunningResult.details && dunningResult.details.length > 0 && (
              <div style={{ maxHeight: 220, overflowY: 'auto', background: '#fafafa', padding: 12, borderRadius: 6, fontSize: 13 }}>
                <strong>Chi tiết thực thi:</strong>
                <ul style={{ paddingLeft: 18, margin: '6px 0 0 0' }}>
                  {dunningResult.details.map((line, i) => (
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
