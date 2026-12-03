import axiosClient from './axiosClient';
import type {
  IService,
  IServicePriceHistory,
  ServiceCreatePayload,
  ServiceUpdatePayload,
} from '@/types/service.types';

// Cấu trúc HttpResponse từ backend (ServiceController dùng HttpResponse)
interface HttpResponse<T = any> {
  timeStamp: string;
  statusCode: number;
  status: string;
  message: string;
  data?: T;
}

interface ServicePageData {
  page: {
    content: any[];
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
  };
}

interface ServiceSingleData {
  service: any;
}

interface PriceHistoryData {
  priceHistory: any[];
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

// Map raw Service entity từ backend sang IService
function mapService(raw: any): IService {
  return {
    id: String(raw.id),
    name: raw.name || '',
    description: raw.description || '',
    price: typeof raw.price === 'string' ? parseFloat(raw.price) : Number(raw.price) || 0,
    taxRate: typeof raw.taxRate === 'string' ? parseFloat(raw.taxRate) : Number(raw.taxRate) || 0,
    isActive: raw.isActive ?? raw.active ?? false,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function mapPriceHistory(raw: any): IServicePriceHistory {
  return {
    id: raw.id,
    serviceId: raw.serviceId != null ? Number(raw.serviceId) : undefined,
    oldPrice: raw.oldPrice != null ? Number(raw.oldPrice) : undefined,
    newPrice: Number(raw.newPrice) || 0,
    oldTaxRate: raw.oldTaxRate != null ? Number(raw.oldTaxRate) : undefined,
    newTaxRate: raw.newTaxRate != null ? Number(raw.newTaxRate) : undefined,
    changedAt: raw.changedAt,
    changedBy: raw.changedBy
      ? {
          id: raw.changedBy.id,
          firstName: raw.changedBy.firstName || '',
          lastName: raw.changedBy.lastName || '',
          email: raw.changedBy.email,
        }
      : undefined,
  };
}

const catalogService = {
  /**
   * Lấy danh sách dịch vụ (phân trang + tìm kiếm + lọc active)
   * GET /api/v1/services?page=0&size=100&search=...&activeOnly=true
   */
  async getServices(
    page = 0,
    size = 100,
    search?: string,
    activeOnly?: boolean
  ): Promise<PageResponse<IService>> {
    const params: Record<string, any> = { page, size };
    if (search && search.trim()) params.search = search.trim();
    if (activeOnly !== undefined) params.activeOnly = activeOnly;

    const res = await axiosClient.get<HttpResponse<ServicePageData>>('/api/v1/services', { params });
    const pageData = res.data.data?.page;
    if (!pageData) return { content: [], totalElements: 0, totalPages: 0, number: 0, size };

    return {
      content: pageData.content.map(mapService),
      totalElements: pageData.totalElements,
      totalPages: pageData.totalPages,
      number: pageData.number,
      size: pageData.size,
    };
  },

  /**
   * Lấy thông tin một dịch vụ theo ID
   * GET /api/v1/services/:id
   */
  async getServiceById(id: string | number): Promise<IService> {
    const res = await axiosClient.get<HttpResponse<ServiceSingleData>>(`/api/v1/services/${id}`);
    const raw = res.data.data?.service;
    if (!raw) throw new Error('Không tìm thấy dịch vụ');
    return mapService(raw);
  },

  /**
   * Tạo mới dịch vụ
   * POST /api/v1/services
   */
  async createService(payload: ServiceCreatePayload): Promise<IService> {
    const res = await axiosClient.post<HttpResponse<ServiceSingleData>>('/api/v1/services', payload);
    const raw = res.data.data?.service;
    if (!raw) throw new Error(res.data.message || 'Tạo dịch vụ thất bại');
    return mapService(raw);
  },

  /**
   * Cập nhật dịch vụ
   * PUT /api/v1/services/:id
   */
  async updateService(id: string | number, payload: ServiceUpdatePayload): Promise<IService> {
    const res = await axiosClient.put<HttpResponse<ServiceSingleData>>(`/api/v1/services/${id}`, payload);
    const raw = res.data.data?.service;
    if (!raw) throw new Error(res.data.message || 'Cập nhật dịch vụ thất bại');
    return mapService(raw);
  },

  /**
   * Lấy lịch sử thay đổi giá của dịch vụ
   * GET /api/v1/services/:id/price-history
   */
  async getPriceHistory(id: string | number): Promise<IServicePriceHistory[]> {
    const res = await axiosClient.get<HttpResponse<PriceHistoryData>>(
      `/api/v1/services/${id}/price-history`
    );
    return (res.data.data?.priceHistory || []).map(mapPriceHistory);
  },
};

export default catalogService;
