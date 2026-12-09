import axiosClient from './axiosClient';
import type { IAutoBillingBatchResult, IDunningBatchResult, IInvoice, InvoiceCreatePayload } from '@/types/invoice.types';
import type { InvoiceStatus } from '@/constants/status.constants';

interface HttpResponse<T = any> {
  timeStamp: string;
  statusCode: number;
  status: string;
  message: string;
  data?: T;
}

interface InvoicePageData {
  page: {
    content: any[];
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
  };
}

interface InvoiceSingleData {
  invoice: any;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

function mapInvoice(raw: any): IInvoice {
  return {
    id: String(raw.id),
    invoiceNumber: raw.invoiceNumber || raw.code || '',
    customerId: Number(raw.customerId) || 0,
    customerName: raw.customerName || 'N/A',
    customerEmail: raw.customerEmail || '',
    customerPhone: raw.customerPhone || '',
    customerAddress: raw.customerAddress || '',
    subscriptionId: raw.subscriptionId ? Number(raw.subscriptionId) : undefined,
    billingPeriod: raw.billingPeriod || '',
    subtotal: Number(raw.subtotal) || 0,
    discount: Number(raw.discount) || 0,
    taxRate: Number(raw.taxRate) || 0,
    taxAmount: Number(raw.taxAmount) || 0,
    totalAmount: Number(raw.totalAmount) || 0,
    status: raw.status as InvoiceStatus,
    issueDate: raw.issueDate || '',
    dueDate: raw.dueDate || '',
    notes: raw.notes || '',
    createdByName: raw.createdByName || '',
    createdAt: raw.createdAt || '',
    items: Array.isArray(raw.items)
      ? raw.items.map((item: any) => ({
          id: String(item.id || ''),
          serviceId: item.serviceId ? Number(item.serviceId) : undefined,
          serviceName: item.serviceName || '',
          serviceDescription: item.serviceDescription || '',
          description: item.description || '',
          quantity: Number(item.quantity) || 1,
          unitPrice: Number(item.unitPrice) || 0,
          amount: Number(item.amount) || 0,
          taxRate: item.taxRate != null ? Number(item.taxRate) : undefined,
          taxAmount: item.taxAmount != null ? Number(item.taxAmount) : undefined,
        }))
      : [],
  };
}

export const invoiceService = {
  /**
   * Lấy danh sách hóa đơn (phân trang + lọc theo trạng thái + tìm kiếm)
   * GET /api/v1/invoices?page=0&size=10&status=...&search=...
   */
  async getInvoices(
    page = 0,
    size = 100,
    status?: InvoiceStatus,
    search?: string
  ): Promise<PageResponse<IInvoice>> {
    const params: Record<string, any> = { page, size };
    if (status) params.status = status;
    if (search && search.trim()) params.search = search.trim();

    const res = await axiosClient.get<HttpResponse<InvoicePageData>>('/api/v1/invoices', { params });
    const pageData = res.data.data?.page;
    if (!pageData) return { content: [], totalElements: 0, totalPages: 0, number: 0, size };

    return {
      content: pageData.content.map(mapInvoice),
      totalElements: pageData.totalElements,
      totalPages: pageData.totalPages,
      number: pageData.number,
      size: pageData.size,
    };
  },

  /**
   * Lấy chi tiết hóa đơn theo ID
   * GET /api/v1/invoices/:id
   */
  async getInvoiceById(id: string | number): Promise<IInvoice> {
    const res = await axiosClient.get<HttpResponse<InvoiceSingleData>>(`/api/v1/invoices/${id}`);
    const raw = res.data.data?.invoice;
    if (!raw) throw new Error('Không tìm thấy thông tin hóa đơn');
    return mapInvoice(raw);
  },

  /**
   * Tạo hóa đơn mới
   * POST /api/v1/invoices
   */
  async createInvoice(payload: InvoiceCreatePayload): Promise<IInvoice> {
    const res = await axiosClient.post<HttpResponse<InvoiceSingleData>>('/api/v1/invoices', payload);
    const raw = res.data.data?.invoice;
    if (!raw) throw new Error(res.data.message || 'Lập hóa đơn thất bại');
    return mapInvoice(raw);
  },

  /**
   * Phát hành hóa đơn (Chốt cước)
   * PATCH /api/v1/invoices/:id/issue
   */
  async issueInvoice(id: string | number): Promise<IInvoice> {
    const res = await axiosClient.patch<HttpResponse<InvoiceSingleData>>(`/api/v1/invoices/${id}/issue`);
    const raw = res.data.data?.invoice;
    if (!raw) throw new Error(res.data.message || 'Phát hành hóa đơn thất bại');
    return mapInvoice(raw);
  },

  /**
   * Hủy hóa đơn
   * PATCH /api/v1/invoices/:id/cancel
   */
  async cancelInvoice(id: string | number): Promise<IInvoice> {
    const res = await axiosClient.patch<HttpResponse<InvoiceSingleData>>(`/api/v1/invoices/${id}/cancel`);
    const raw = res.data.data?.invoice;
    if (!raw) throw new Error(res.data.message || 'Hủy hóa đơn thất bại');
    return mapInvoice(raw);
  },

  /**
   * Lấy báo cáo phân tích tuổi nợ khách hàng
   * GET /api/v1/invoices/debt-report
   */
  async getDebtReport(): Promise<any[]> {
    const res = await axiosClient.get<HttpResponse<{ debtReport: any[] }>>('/api/v1/invoices/debt-report');
    const list = res.data.data?.debtReport || [];
    return list.map((item: any) => ({
      customerId: Number(item.customerId),
      customerName: item.customerName || 'N/A',
      customerEmail: item.customerEmail || '',
      customerPhone: item.customerPhone || '',
      totalDebt: Number(item.totalDebt) || 0,
      notDue: Number(item.notDue) || 0,
      overdue30: Number(item.overdue30) || 0,
      overdue60: Number(item.overdue60) || 0,
      overdue90: Number(item.overdue90) || 0,
      unpaidInvoicesCount: Number(item.unpaidInvoicesCount) || 0,
    }));
  },

  /**
   * Gửi email nhắc nợ cước phí cho khách hàng
   * POST /api/v1/invoices/customer/:customerId/send-reminder
   */
  async sendDebtReminder(customerId: number | string): Promise<void> {
    await axiosClient.post<HttpResponse>(`/api/v1/invoices/customer/${customerId}/send-reminder`);
  },

  /**
   * Kích hoạt tiến trình chốt cước tự động từ các thuê bao đến hạn
   * POST /api/v1/invoices/trigger-auto-billing?autoIssue=...&asOfDate=...
   */
  async triggerAutoBilling(autoIssue = false, asOfDate?: string): Promise<IAutoBillingBatchResult> {
    const params: Record<string, any> = { autoIssue };
    if (asOfDate) params.asOfDate = asOfDate;

    const res = await axiosClient.post<HttpResponse<{ billingResult: IAutoBillingBatchResult }>>(
      '/api/v1/invoices/trigger-auto-billing',
      null,
      { params }
    );
    const result = res.data.data?.billingResult;
    if (!result) throw new Error(res.data.message || 'Kích hoạt chốt cước tự động thất bại');
    return result;
  },

  /**
   * Kích hoạt tiến trình quét hóa đơn quá hạn, nhắc nợ & tự khóa khách hàng (Dunning Job)
   * POST /api/v1/invoices/trigger-dunning-job
   */
  async triggerDunningJob(): Promise<IDunningBatchResult> {
    const res = await axiosClient.post<HttpResponse<{ dunningResult: IDunningBatchResult }>>(
      '/api/v1/invoices/trigger-dunning-job'
    );
    const result = res.data.data?.dunningResult;
    if (!result) throw new Error(res.data.message || 'Kích hoạt Dunning Job thất bại');
    return result;
  },

  /**
   * Tải tệp PDF hóa đơn chính thức từ Backend (OpenPDF)
   * GET /api/v1/invoices/:id/pdf
   */
  async downloadInvoicePdf(id: string | number, invoiceNumber: string): Promise<void> {
    const res = await axiosClient.get<Blob>(`/api/v1/invoices/${id}/pdf`, {
      responseType: 'blob',
      headers: {
        Accept: 'application/pdf',
      },
    });
    const blob = new Blob([res.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Hoa_don_${invoiceNumber || id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default invoiceService;

