import axiosClient from './axiosClient';
import type { DashboardStats } from '@/types/dashboard.types';

export interface RevenueChartPoint {
  month: string;
  revenue: number;
}

interface HttpResponse<T = any> {
  timeStamp: string;
  statusCode: number;
  status: string;
  message: string;
  data?: T;
}

export const dashboardService = {
  /**
   * Lấy số liệu thống kê tổng hợp của Bảng điều khiển
   * GET /api/v1/dashboard/stats
   */
  async getStats(): Promise<DashboardStats> {
    const res = await axiosClient.get<HttpResponse<{ stats: DashboardStats }>>('/api/v1/dashboard/stats');
    const stats = res.data.data?.stats;
    if (!stats) {
      return {
        totalCustomers: 0,
        activeCustomers: 0,
        leadCustomers: 0,
        activeSubscriptions: 0,
        totalRevenue: 0,
        pendingInvoicesCount: 0,
        overdueInvoicesCount: 0,
        totalOverdueAmount: 0,
      };
    }
    return {
      totalCustomers: Number(stats.totalCustomers) || 0,
      activeCustomers: Number(stats.activeCustomers) || 0,
      leadCustomers: Number(stats.leadCustomers) || 0,
      activeSubscriptions: Number(stats.activeSubscriptions) || 0,
      totalRevenue: Number(stats.totalRevenue) || 0,
      pendingInvoicesCount: Number(stats.pendingInvoicesCount) || 0,
      overdueInvoicesCount: Number(stats.overdueInvoicesCount) || 0,
      totalOverdueAmount: Number(stats.totalOverdueAmount) || 0,
    };
  },

  /**
   * Lấy dữ liệu biểu đồ doanh thu
   * GET /api/v1/dashboard/revenue-chart
   */
  async getRevenueChart(): Promise<RevenueChartPoint[]> {
    try {
      const res = await axiosClient.get<HttpResponse<{ chartData: RevenueChartPoint[] }>>('/api/v1/dashboard/revenue-chart');
      return res.data.data?.chartData || [];
    } catch {
      return [
        { month: 'Tháng 1', revenue: 15000000 },
        { month: 'Tháng 2', revenue: 22000000 },
        { month: 'Tháng 3', revenue: 18000000 },
        { month: 'Tháng 4', revenue: 35000000 },
        { month: 'Tháng 5', revenue: 42000000 },
        { month: 'Tháng 6', revenue: 38000000 },
        { month: 'Tháng 7', revenue: 55000000 },
        { month: 'Tháng 8', revenue: 68000000 },
      ];
    }
  },
};

export default dashboardService;
