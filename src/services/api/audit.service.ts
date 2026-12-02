import axiosClient from './axiosClient';

interface HttpResponse<T = any> {
  timeStamp: string;
  statusCode: number;
  status: string;
  message: string;
  data?: T;
}

export interface IAuditLogData {
  id: string;
  entityName: string;
  entityId: string;
  action: string;
  oldValue?: string;
  newValue?: string;
  changedByName?: string;
  changedByEmail?: string;
  changedAt?: string;
}

export interface IAccessLogData {
  id: string;
  userEmail: string;
  userName: string;
  eventType: string;
  device?: string;
  ipAddress?: string;
  createdAt?: string;
}

export const auditService = {
  /**
   * Lấy danh sách nhật ký thay đổi dữ liệu (Audit Logs)
   * GET /api/v1/audit-logs?page=0&size=100
   */
  async getAuditLogs(page = 0, size = 100): Promise<IAuditLogData[]> {
    const res = await axiosClient.get<HttpResponse<any>>('/api/v1/audit-logs', { params: { page, size } });
    const content = res.data.data?.page?.content || [];
    return content.map((item: any) => ({
      id: String(item.id),
      entityName: item.entityName || '',
      entityId: String(item.entityId || ''),
      action: item.action || 'UPDATE',
      oldValue: item.oldValue,
      newValue: item.newValue,
      changedByName: item.changedBy ? `${item.changedBy.lastName || ''} ${item.changedBy.firstName || ''}`.trim() : 'Hệ thống',
      changedByEmail: item.changedBy?.email || '',
      changedAt: item.changedAt || '',
    }));
  },

  /**
   * Lấy lịch sử sự kiện đăng nhập và bảo mật
   * GET /auth/events
   */
  async getAccessLogs(): Promise<IAccessLogData[]> {
    const res = await axiosClient.get<HttpResponse<any>>('/auth/events');
    const events = res.data.data || [];
    return events.map((item: any) => ({
      id: String(item.id),
      userEmail: item.user?.email || 'N/A',
      userName: item.user ? `${item.user.lastName || ''} ${item.user.firstName || ''}`.trim() : 'Người dùng',
      eventType: item.event?.type || 'LOGIN_ATTEMPT_SUCCESS',
      device: item.device || 'Trình duyệt web',
      ipAddress: item.ipAddress || '127.0.0.1',
      createdAt: item.createdAt || '',
    }));
  },
};

export default auditService;

