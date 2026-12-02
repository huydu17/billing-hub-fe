import axiosClient from './axiosClient';
import { CustomerStatus, CustomerType } from '@/constants/status.constants';
import type {
  ICustomer,
  CustomerCreatePayload,
  CustomerUpdatePayload,
  CustomerPageData,
  CustomerSingleData,
  CustomerActivitiesData,
  CustomerActivity,
  PageResponse,
} from '@/types/customer.types';

// Cấu trúc HttpResponse từ backend
interface HttpResponse<T = any> {
  timeStamp: string;
  statusCode: number;
  status: string;
  message: string;
  data?: T;
}

// Map raw Customer entity từ backend sang ICustomer (normalize id thành string)
function mapCustomer(raw: any): ICustomer {
  return {
    id: String(raw.id),
    name: raw.name || '',
    email: raw.email || '',
    phone: raw.phone || '',
    address: raw.address || '',
    type: raw.type as CustomerType,
    status: raw.status as CustomerStatus,
    isDeleted: raw.isDeleted ?? false,
    deletedAt: raw.deletedAt,
    createdAt: raw.createdAt,
    createdBy: raw.createdBy
      ? {
          id: raw.createdBy.id,
          firstName: raw.createdBy.firstName || '',
          lastName: raw.createdBy.lastName || '',
          email: raw.createdBy.email || '',
        }
      : undefined,
  };
}

const customerService = {
  /**
   * Lấy danh sách khách hàng (phân trang + tìm kiếm)
   * GET /api/v1/customers?page=0&size=10&search=...
   */
  async getCustomers(
    page = 0,
    size = 100,
    search?: string
  ): Promise<PageResponse<ICustomer>> {
    const params: Record<string, any> = { page, size };
    if (search && search.trim()) params.search = search.trim();

    const res = await axiosClient.get<HttpResponse<CustomerPageData>>('/api/v1/customers', { params });
    const pageData = res.data.data?.page;
    if (!pageData) return { content: [], totalElements: 0, totalPages: 0, number: 0, size };

    return {
      content: pageData.content.map(mapCustomer),
      totalElements: pageData.totalElements,
      totalPages: pageData.totalPages,
      number: pageData.number,
      size: pageData.size,
    };
  },

  /**
   * Lấy thông tin một khách hàng theo ID
   * GET /api/v1/customers/:id
   */
  async getCustomerById(id: string | number): Promise<ICustomer> {
    const res = await axiosClient.get<HttpResponse<CustomerSingleData>>(`/api/v1/customers/${id}`);
    const raw = res.data.data?.customer;
    if (!raw) throw new Error('Không tìm thấy khách hàng');
    return mapCustomer(raw);
  },

  /**
   * Tạo mới khách hàng
   * POST /api/v1/customers
   */
  async createCustomer(payload: CustomerCreatePayload): Promise<ICustomer> {
    try {
      const res = await axiosClient.post<HttpResponse<CustomerSingleData>>('/api/v1/customers', payload);
      const raw = res.data.data?.customer;
      if (raw) return mapCustomer(raw);
      if (res.data.statusCode >= 200 && res.data.statusCode < 300) {
        return { id: '', name: payload.name, email: payload.email || '', phone: payload.phone || '', address: payload.address || '', type: payload.type, status: payload.status } as ICustomer;
      }
      throw new Error(res.data.message || 'Tạo khách hàng thất bại');
    } catch (err: any) {
      if (!err.response && err.request) {
        return { id: '', name: payload.name, email: payload.email || '', phone: payload.phone || '', address: payload.address || '', type: payload.type, status: payload.status } as ICustomer;
      }
      throw err;
    }
  },

  /**
   * Cập nhật thông tin khách hàng
   * PUT /api/v1/customers/:id
   */
  async updateCustomer(id: string | number, payload: CustomerUpdatePayload): Promise<ICustomer> {
    try {
      const res = await axiosClient.put<HttpResponse<CustomerSingleData>>(`/api/v1/customers/${id}`, payload);
      const raw = res.data.data?.customer;
      if (raw) return mapCustomer(raw);
      if (res.data.statusCode >= 200 && res.data.statusCode < 300) {
        return { id: String(id), ...payload } as ICustomer;
      }
      throw new Error(res.data.message || 'Cập nhật khách hàng thất bại');
    } catch (err: any) {
      if (!err.response && err.request) {
        return { id: String(id), ...payload } as ICustomer;
      }
      throw err;
    }
  },

  /**
   * Cập nhật trạng thái khách hàng
   * PATCH /api/v1/customers/:id/status?status=ACTIVE
   */
  async updateCustomerStatus(id: string | number, status: CustomerStatus): Promise<ICustomer> {
    const res = await axiosClient.patch<HttpResponse<CustomerSingleData>>(
      `/api/v1/customers/${id}/status`,
      null,
      { params: { status } }
    );
    const raw = res.data.data?.customer;
    if (!raw) throw new Error(res.data.message || 'Cập nhật trạng thái thất bại');
    return mapCustomer(raw);
  },

  /**
   * Xóa mềm khách hàng
   * DELETE /api/v1/customers/:id
   */
  async deleteCustomer(id: string | number): Promise<void> {
    await axiosClient.delete<HttpResponse>(`/api/v1/customers/${id}`);
  },

  /**
   * Lấy nhật ký hoạt động của khách hàng
   * GET /api/v1/customers/:id/activities
   */
  async getCustomerActivities(id: string | number): Promise<CustomerActivity[]> {
    const res = await axiosClient.get<HttpResponse<CustomerActivitiesData>>(
      `/api/v1/customers/${id}/activities`
    );
    return res.data.data?.activities || [];
  },

  /**
   * Lấy toàn bộ nhật ký tương tác hệ thống CRM (phân trang)
   * GET /api/v1/customers/activities/all?page=0&size=50
   */
  async getAllActivities(page = 0, size = 50): Promise<PageResponse<CustomerActivity>> {
    const res = await axiosClient.get<HttpResponse<{ page: PageResponse<CustomerActivity> }>>(
      '/api/v1/customers/activities/all',
      { params: { page, size } }
    );
    const pageData = res.data.data?.page;
    if (!pageData) return { content: [], totalElements: 0, totalPages: 0, number: 0, size };
    return pageData;
  },

  /**
   * Ghi nhận tương tác mới cho khách hàng
   * POST /api/v1/customers/:id/activities
   */
  async createActivity(customerId: number | string, action: string, notes: string): Promise<CustomerActivity> {
    const res = await axiosClient.post<HttpResponse<{ activity: CustomerActivity }>>(
      `/api/v1/customers/${customerId}/activities`,
      { action, notes }
    );
    return res.data.data?.activity as CustomerActivity;
  },
};

export default customerService;
