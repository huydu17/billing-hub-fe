import axiosClient from './axiosClient';
import type { ISubscription, SubscriptionCreatePayload } from '@/types/subscription.types';
import { BillingCycle, SubscriptionStatus } from '@/constants/status.constants';

interface HttpResponse<T = any> {
  timeStamp: string;
  statusCode: number;
  status: string;
  message: string;
  data?: T;
}

interface SubscriptionPageData {
  page: {
    content: any[];
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
  };
}

interface SubscriptionSingleData {
  subscription: any;
}

interface SubscriptionListData {
  subscriptions: any[];
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

function mapSubscription(raw: any): ISubscription {
  const mappedItems = Array.isArray(raw.items) && raw.items.length > 0
    ? raw.items.map((it: any) => ({
        id: it.id != null ? String(it.id) : undefined,
        serviceId: Number(it.serviceId) || 0,
        serviceName: it.serviceName || 'Dịch vụ',
        taxRate: it.taxRate != null ? Number(it.taxRate) : undefined,
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        amount: Number(it.amount) || 0,
      }))
    : raw.service || raw.serviceId
      ? [{
          serviceId: Number(raw.service?.id || raw.serviceId) || 0,
          serviceName: raw.service?.name || raw.serviceName || 'N/A',
          taxRate: raw.service?.taxRate != null ? Number(raw.service.taxRate) : undefined,
          quantity: 1,
          unitPrice: Number(raw.contractedPrice) || 0,
          amount: Number(raw.contractedPrice) || 0,
        }]
      : [];

  return {
    id: String(raw.id),
    customerId: String(raw.customer?.id || raw.customerId || ''),
    serviceId: String(raw.service?.id || raw.serviceId || mappedItems[0]?.serviceId || ''),
    customerName: raw.customer?.name || raw.customerName || 'N/A',
    serviceName: raw.service?.name || raw.serviceName || mappedItems[0]?.serviceName || 'N/A',
    items: mappedItems,
    itemCount: raw.itemCount ?? mappedItems.length,
    cycle: (raw.billingCycle || raw.cycle) as BillingCycle,
    contractedPrice: Number(raw.contractedPrice) || 0,
    startDate: raw.startDate || '',
    endDate: raw.endDate || undefined,
    nextBillDate: raw.nextBillDate || '',
    status: raw.status as SubscriptionStatus,
    createdAt: raw.createdAt || '',
    initialInvoiceId: raw.initialInvoiceId != null ? String(raw.initialInvoiceId) : undefined,
    initialInvoiceNumber: raw.initialInvoiceNumber || undefined,
  };
}

export const subscriptionService = {
  /**
   * Lấy danh sách thuê bao (phân trang + lọc theo trạng thái)
   * GET /api/v1/subscriptions?page=0&size=100&status=...
   */
  async getSubscriptions(
    page = 0,
    size = 100,
    status?: SubscriptionStatus
  ): Promise<PageResponse<ISubscription>> {
    const params: Record<string, any> = { page, size };
    if (status) params.status = status;

    const res = await axiosClient.get<HttpResponse<SubscriptionPageData>>('/api/v1/subscriptions', { params });
    const pageData = res.data.data?.page;
    if (!pageData) return { content: [], totalElements: 0, totalPages: 0, number: 0, size };

    return {
      content: pageData.content.map(mapSubscription),
      totalElements: pageData.totalElements,
      totalPages: pageData.totalPages,
      number: pageData.number,
      size: pageData.size,
    };
  },

  /**
   * Lấy chi tiết thuê bao theo ID
   * GET /api/v1/subscriptions/:id
   */
  async getSubscriptionById(id: string | number): Promise<ISubscription> {
    const res = await axiosClient.get<HttpResponse<SubscriptionSingleData>>(`/api/v1/subscriptions/${id}`);
    const raw = res.data.data?.subscription;
    if (!raw) throw new Error('Không tìm thấy thông tin thuê bao');
    return mapSubscription(raw);
  },

  /**
   * Lấy danh sách thuê bao của một khách hàng
   * GET /api/v1/subscriptions/customer/:customerId
   */
  async getSubscriptionsByCustomer(customerId: string | number): Promise<ISubscription[]> {
    const res = await axiosClient.get<HttpResponse<SubscriptionListData>>(`/api/v1/subscriptions/customer/${customerId}`);
    const list = res.data.data?.subscriptions || [];
    return list.map(mapSubscription);
  },

  /**
   * Tạo gói đăng ký thuê bao mới
   * POST /api/v1/subscriptions
   */
  async createSubscription(payload: SubscriptionCreatePayload): Promise<ISubscription> {
    const res = await axiosClient.post<HttpResponse<SubscriptionSingleData>>('/api/v1/subscriptions', payload);
    const raw = res.data.data?.subscription;
    if (!raw) throw new Error(res.data.message || 'Tạo thuê bao thất bại');
    return mapSubscription(raw);
  },

  /**
   * Hủy thuê bao
   * PATCH /api/v1/subscriptions/:id/cancel
   */
  async cancelSubscription(id: string | number): Promise<ISubscription> {
    const res = await axiosClient.patch<HttpResponse<SubscriptionSingleData>>(`/api/v1/subscriptions/${id}/cancel`);
    const raw = res.data.data?.subscription;
    if (!raw) throw new Error(res.data.message || 'Hủy thuê bao thất bại');
    return mapSubscription(raw);
  },
};

export default subscriptionService;

