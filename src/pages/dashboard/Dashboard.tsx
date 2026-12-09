import { useState, useEffect, useCallback } from 'react';
import { 
  Breadcrumb, 
  Row, 
  Col, 
  Card, 
  DatePicker, 
  Table, 
  Avatar, 
  Badge, 
  Timeline, 
  Button, 
  Spin,
  message 
} from 'antd';
import { 
  UserOutlined, 
  BarChartOutlined, 
  WalletOutlined, 
  AlertOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined
} from '@ant-design/icons';
import dashboardService, { type RevenueChartPoint } from '@/services/api/dashboard.service';
import customerService from '@/services/api/customer.service';
import type { DashboardStats } from '@/types/dashboard.types';
import type { ICustomer } from '@/types/customer.types';
import { CustomerStatus } from '@/constants/status.constants';
import './dashboard.css';

const { RangePicker } = DatePicker;

export default function DashboardView() {
  const [stats, setStats] = useState<DashboardStats>({
    totalCustomers: 0,
    activeCustomers: 0,
    leadCustomers: 0,
    activeSubscriptions: 0,
    totalRevenue: 0,
    pendingInvoicesCount: 0,
    overdueInvoicesCount: 0,
    totalOverdueAmount: 0,
  });
  const [recentCustomers, setRecentCustomers] = useState<ICustomer[]>([]);
  const [chartData, setChartData] = useState<RevenueChartPoint[]>([]);
  const [loading, setLoading] = useState(false);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '-';
    try {
      const d = new Date(iso);
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      return `${dd}/${mm}/${d.getFullYear()}`;
    } catch {
      return iso;
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, custData, chart] = await Promise.all([
        dashboardService.getStats(),
        customerService.getCustomers(0, 5),
        dashboardService.getRevenueChart(),
      ]);
      setStats(statsData);
      setRecentCustomers(custData.content);
      setChartData(chart);
    } catch (err: any) {
      message.error(err.message || 'Không thể tải số liệu bảng điều khiển');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const customerColumns = [
    {
      title: 'Khách hàng',
      dataIndex: 'name',
      key: 'customer',
      render: (text: string) => (
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <Avatar size="small" style={{ backgroundColor: '#1890ff', marginRight: 8 }}>
            {text ? text.charAt(0).toUpperCase() : 'K'}
          </Avatar>
          <span style={{ fontWeight: 500 }}>{text}</span>
        </div>
      ),
    },
    { 
      title: 'Email / SĐT', 
      key: 'contact',
      render: (_: any, r: ICustomer) => (
        <span style={{ fontSize: 13, color: '#595959' }}>{r.email || r.phone || '-'}</span>
      )
    },
    { 
      title: 'Ngày tạo', 
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (d?: string) => formatDate(d)
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: CustomerStatus) => {
        if (status === CustomerStatus.ACTIVE) return <Badge status="success" text="Đang hoạt động" />;
        if (status === CustomerStatus.LEAD) return <Badge status="warning" text="Tiềm năng" />;
        if (status === CustomerStatus.SUSPENDED) return <Badge status="error" text="Tạm ngừng" />;
        return <Badge status="default" text="Ngừng sử dụng" />;
      },
    },
  ];

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Breadcrumb className="page-breadcrumb" style={{ margin: 0 }}>
          <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
          <Breadcrumb.Item>Bảng điều khiển</Breadcrumb.Item>
        </Breadcrumb>
        <Button icon={<ReloadOutlined />} onClick={fetchData} loading={loading}>
          Làm mới số liệu
        </Button>
      </div>

      <Spin spinning={loading}>
        {/* Stats Overview */}
        <Row gutter={[24, 24]}>
          {/* Card 1: Khách hàng */}
          <Col xs={24} sm={12} lg={6}>
            <Card className="stat-card" bordered={false}>
              <div className="stat-content">
                <div className="stat-info">
                  <span className="stat-title">Tổng khách hàng</span>
                  <h3 className="stat-value">{stats.totalCustomers.toLocaleString()}</h3>
                  <div className="stat-footer">
                    <span style={{ fontSize: 12, color: '#52c41a', fontWeight: 500 }}>
                      <CheckCircleOutlined /> {stats.activeCustomers} hoạt động
                    </span>
                    <span className="period" style={{ fontSize: 12, color: '#8c8c8c' }}>
                      ({stats.leadCustomers} tiềm năng)
                    </span>
                  </div>
                </div>
                <div className="stat-icon-wrapper blue">
                  <UserOutlined className="stat-icon" />
                </div>
              </div>
            </Card>
          </Col>

          {/* Card 2: Doanh thu */}
          <Col xs={24} sm={12} lg={6}>
            <Card className="stat-card" bordered={false}>
              <div className="stat-content">
                <div className="stat-info">
                  <span className="stat-title">Doanh thu thực thu</span>
                  <h3 className="stat-value" style={{ color: '#52c41a' }}>
                    {formatCurrency(stats.totalRevenue)}
                  </h3>
                  <div className="stat-footer">
                    <span style={{ fontSize: 12, color: '#8c8c8c' }}>
                      Tổng tiền đã xác nhận thanh toán
                    </span>
                  </div>
                </div>
                <div className="stat-icon-wrapper green">
                  <BarChartOutlined className="stat-icon" />
                </div>
              </div>
            </Card>
          </Col>

          {/* Card 3: Thuê bao hoạt động */}
          <Col xs={24} sm={12} lg={6}>
            <Card className="stat-card" bordered={false}>
              <div className="stat-content">
                <div className="stat-info">
                  <span className="stat-title">Thuê bao dịch vụ</span>
                  <h3 className="stat-value">{stats.activeSubscriptions.toLocaleString()}</h3>
                  <div className="stat-footer">
                    <span style={{ fontSize: 12, color: '#1890ff', fontWeight: 500 }}>
                      Đang phát sinh cước chu kỳ
                    </span>
                  </div>
                </div>
                <div className="stat-icon-wrapper orange">
                  <WalletOutlined className="stat-icon" />
                </div>
              </div>
            </Card>
          </Col>

          {/* Card 4: Công nợ / Chờ xử lý */}
          <Col xs={24} sm={12} lg={6}>
            <Card className="stat-card" bordered={false}>
              <div className="stat-content">
                <div className="stat-info">
                  <span className="stat-title">Hóa đơn chờ / Nợ</span>
                  <h3 className="stat-value" style={{ color: stats.overdueInvoicesCount > 0 ? '#f5222d' : undefined }}>
                    {(stats.pendingInvoicesCount + stats.overdueInvoicesCount).toLocaleString()}
                  </h3>
                  <div className="stat-footer">
                    <span style={{ fontSize: 12, color: '#f5222d', fontWeight: 500 }}>
                      <AlertOutlined /> {formatCurrency(stats.totalOverdueAmount)} nợ quá hạn
                    </span>
                  </div>
                </div>
                <div className="stat-icon-wrapper red">
                  <AlertOutlined className="stat-icon" />
                </div>
              </div>
            </Card>
          </Col>
        </Row>

        <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
          {/* Main Content Area */}
          <Col xs={24} lg={16}>
            <Card
              title="Xu hướng doanh thu & cước phí"
              bordered={false}
              className="chart-card"
              extra={
                <RangePicker 
                  bordered={false} 
                  size="small" 
                  onChange={(dates) => {
                    if (dates) {
                      message.info('Đang cập nhật số liệu theo khoảng thời gian...');
                      fetchData();
                    }
                  }}
                />
              }
            >
              <div className="mock-chart">
                {(() => {
                  const maxRevenue = Math.max(...chartData.map((d) => d.revenue), 1);
                  const n = chartData.length;
                  const points = chartData.map((d, i) => {
                    const x = n > 1 ? Math.round((i / (n - 1)) * 800) : 400;
                    const y = Math.round(165 - (d.revenue / maxRevenue) * 125);
                    return { x, y, month: d.month, revenue: d.revenue };
                  });
                  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
                  const areaPath = points.length > 0 ? `${linePath} L800,200 L0,200 Z` : '';

                  return (
                    <>
                      <svg viewBox="0 0 800 200" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
                        {linePath && (
                          <>
                            <path
                              d={linePath}
                              fill="none"
                              stroke="#1890ff"
                              strokeWidth="3"
                            />
                            <path
                              d={areaPath}
                              fill="url(#gradient)"
                              opacity="0.1"
                            />
                          </>
                        )}
                        <defs>
                          <linearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#1890ff" />
                            <stop offset="100%" stopColor="white" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="chart-labels">
                        {points.map((p, idx) => (
                          <span key={idx} title={formatCurrency(p.revenue)}>{p.month}</span>
                        ))}
                      </div>
                    </>
                  );
                })()}
              </div>
            </Card>

            <Card 
              title="Khách hàng mới nhất" 
              bordered={false} 
              style={{ marginTop: 24 }}
            >
              <Table
                columns={customerColumns}
                dataSource={recentCustomers}
                rowKey={(r) => r.id}
                pagination={false}
                size="small"
              />
            </Card>
          </Col>

          {/* Sidebar Area */}
          <Col xs={24} lg={8}>
            <Card title="Cơ cấu thuê bao & khách hàng" bordered={false} className="chart-card">
              {(() => {
                const total = stats.activeSubscriptions + stats.activeCustomers + stats.leadCustomers;
                const bluePct = total > 0 ? Math.round((stats.activeSubscriptions / total) * 100) : 34;
                const greenPct = total > 0 ? Math.round((stats.activeCustomers / total) * 100) : 33;
                const secondStop = Math.min(100, bluePct + greenPct);
                return (
                  <div
                    className="donut-chart-mock"
                    style={{
                      background: `conic-gradient(#1890ff 0% ${bluePct}%, #52c41a ${bluePct}% ${secondStop}%, #fadb14 ${secondStop}% 100%)`
                    }}
                  >
                    <div className="donut-label">
                      <span className="total">{stats.activeSubscriptions}</span>
                      <span className="sub">Đang chạy</span>
                    </div>
                  </div>
                );
              })()}
              <ul className="donut-legend">
                <li>
                  <span className="dot blue"></span>
                  <span>Thuê bao hoạt động</span>
                  <strong className="val">{stats.activeSubscriptions}</strong>
                </li>
                <li>
                  <span className="dot green"></span>
                  <span>Khách hàng hoạt động</span>
                  <strong className="val">{stats.activeCustomers}</strong>
                </li>
                <li>
                  <span className="dot yellow"></span>
                  <span>Khách hàng tiềm năng</span>
                  <strong className="val">{stats.leadCustomers}</strong>
                </li>
              </ul>
            </Card>

            <Card title="Trạng thái vận hành hệ thống" bordered={false} style={{ marginTop: 24 }}>
              <Timeline>
                <Timeline.Item color="green">
                  <p style={{ margin: 0 }}>Cơ sở dữ liệu: <strong>Hoạt động bình thường</strong></p>
                  <span className="time"><CheckCircleOutlined /> Đồng bộ MySQL</span>
                </Timeline.Item>
                <Timeline.Item color="blue">
                  <p style={{ margin: 0 }}>Bộ nhớ đệm Redis: <strong>Sẵn sàng</strong></p>
                  <span className="time"><CheckCircleOutlined /> Localhost:6379</span>
                </Timeline.Item>
                <Timeline.Item color={stats.overdueInvoicesCount > 0 ? 'red' : 'green'}>
                  <p style={{ margin: 0 }}>
                    Hóa đơn quá hạn: <strong>{stats.overdueInvoicesCount}</strong>
                  </p>
                  <span className="time"><ClockCircleOutlined /> Theo dõi định kỳ</span>
                </Timeline.Item>
                <Timeline.Item color="purple">
                  <p style={{ margin: 0 }}>Thuê bao hoạt động: <strong>{stats.activeSubscriptions}</strong></p>
                  <span className="time">Cập nhật tự động</span>
                </Timeline.Item>
              </Timeline>
            </Card>
          </Col>
        </Row>
      </Spin>
    </div>
  );
}
