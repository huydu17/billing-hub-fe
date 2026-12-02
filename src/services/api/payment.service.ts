import axiosClient from './axiosClient';
import type { IPayment, PaymentCreatePayload } from '@/types/payment.types';
import type { PaymentMethod, PaymentStatus } from '@/constants/status.constants';

interface HttpResponse<T = any> {
  timeStamp: string;
  statusCode: number;
  status: string;
  message: string;
  data?: T;
}

interface PaymentPageData {
  page: {
    content: any[];
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
  };
}

interface PaymentSingleData {
  payment: any;
}

interface PaymentListData {
  payments: any[];
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

function mapPayment(raw: any): IPayment {
  return {
    id: String(raw.id),
    invoiceId: Number(raw.invoiceId) || 0,
    invoiceNumber: raw.invoiceNumber || '',
    customerId: raw.customerId ? Number(raw.customerId) : undefined,
    customerName: raw.customerName || 'N/A',
    invoiceTotalAmount: raw.invoiceTotalAmount ? Number(raw.invoiceTotalAmount) : undefined,
    amount: Number(raw.amount) || 0,
    method: raw.method as PaymentMethod,
    status: raw.status as PaymentStatus,
    referenceCode: raw.referenceCode || '',
    notes: raw.notes || '',
    paidAt: raw.paidAt || '',
    recordedByName: raw.recordedByName || '',
  };
}

export const paymentService = {
  /**
   * Lấy danh sách phiếu thu thanh toán (phân trang + lọc trạng thái + tìm kiếm)
   * GET /api/v1/payments?page=0&size=100&status=...&search=...
   */
  async getPayments(
    page = 0,
    size = 100,
    status?: PaymentStatus,
    search?: string
  ): Promise<PageResponse<IPayment>> {
    const params: Record<string, any> = { page, size };
    if (status) params.status = status;
    if (search && search.trim()) params.search = search.trim();

    const res = await axiosClient.get<HttpResponse<PaymentPageData>>('/api/v1/payments', { params });
    const pageData = res.data.data?.page;
    if (!pageData) return { content: [], totalElements: 0, totalPages: 0, number: 0, size };

    return {
      content: pageData.content.map(mapPayment),
      totalElements: pageData.totalElements,
      totalPages: pageData.totalPages,
      number: pageData.number,
      size: pageData.size,
    };
  },

  /**
   * Lấy chi tiết phiếu thu theo ID
   * GET /api/v1/payments/:id
   */
  async getPaymentById(id: string | number): Promise<IPayment> {
    const res = await axiosClient.get<HttpResponse<PaymentSingleData>>(`/api/v1/payments/${id}`);
    const raw = res.data.data?.payment;
    if (!raw) throw new Error('Không tìm thấy thông tin thanh toán');
    return mapPayment(raw);
  },

  /**
   * Lấy lịch sử thanh toán của 1 hóa đơn
   * GET /api/v1/payments/invoice/:invoiceId
   */
  async getPaymentsByInvoice(invoiceId: string | number): Promise<IPayment[]> {
    const res = await axiosClient.get<HttpResponse<PaymentListData>>(`/api/v1/payments/invoice/${invoiceId}`);
    const list = res.data.data?.payments || [];
    return list.map(mapPayment);
  },

  /**
   * Ghi nhận thanh toán mới (tự động gạch nợ hóa đơn)
   * POST /api/v1/payments
   */
  async createPayment(payload: PaymentCreatePayload): Promise<IPayment> {
    const res = await axiosClient.post<HttpResponse<PaymentSingleData>>('/api/v1/payments', payload);
    const raw = res.data.data?.payment;
    if (!raw) throw new Error(res.data.message || 'Ghi nhận thanh toán thất bại');
    return mapPayment(raw);
  },
};

export default paymentService;

