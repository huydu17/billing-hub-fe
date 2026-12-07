import axiosClient from './axiosClient';

export interface SystemSettingsData {
  id?: number;
  companyName: string;
  taxCode: string;
  address: string;
  phone: string;
  email: string;
  logoUrl?: string;
  defaultVat: string;
  currency: string;
  bankInfo: string;
  bankAccount?: string;
  bankName?: string;
  billingDay: number;
  autoSendEmail: boolean;
  autoSuspend: boolean;
  updatedAt?: string;
}

interface HttpResponse<T = any> {
  timeStamp: string;
  statusCode: number;
  status: string;
  message: string;
  data?: T;
}

export const settingService = {
  /**
   * Lấy cấu hình hệ thống
   * GET /api/v1/settings
   */
  async getSettings(): Promise<SystemSettingsData> {
    const res = await axiosClient.get<HttpResponse<{ settings: SystemSettingsData }>>('/api/v1/settings');
    const settings = res.data.data?.settings;
    if (!settings) {
      return {
        companyName: 'CÔNG TY TNHH CÔNG NGHỆ VNPT-IT',
        taxCode: '0101234567',
        address: 'Tòa nhà VNPT, 57 Huỳnh Thúc Kháng, Đống Đa, Hà Nội',
        phone: '1800 1260',
        email: 'support@vnpt.vn',
        defaultVat: '10',
        currency: 'VND',
        bankInfo: 'Ngân hàng TMCP Ngoại thương (Vietcombank) - STK: 0123456789 - CTK: CÔNG TY TNHH CÔNG NGHỆ VNPT-IT',
        bankAccount: '0123456789',
        bankName: 'Ngân hàng TMCP Ngoại thương Việt Nam (Vietcombank)',
        billingDay: 25,
        autoSendEmail: true,
        autoSuspend: false,
      };
    }
    return settings;
  },

  /**
   * Cập nhật cấu hình hệ thống
   * PUT /api/v1/settings
   */
  async updateSettings(data: Partial<SystemSettingsData>): Promise<SystemSettingsData> {
    const res = await axiosClient.put<HttpResponse<{ settings: SystemSettingsData }>>('/api/v1/settings', data);
    return res.data.data?.settings || (data as SystemSettingsData);
  },

  /**
   * Upload Logo công ty lên AWS S3
   * POST /api/v1/settings/logo
   */
  async uploadCompanyLogo(file: File): Promise<SystemSettingsData> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await axiosClient.post<HttpResponse<{ settings: SystemSettingsData; logoUrl: string }>>(
      '/api/v1/settings/logo',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    const settings = res.data.data?.settings;
    if (!settings) throw new Error(res.data.message || 'Tải Logo công ty thất bại');
    return settings;
  },
};

export default settingService;

