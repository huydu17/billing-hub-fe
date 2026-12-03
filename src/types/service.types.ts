// Khớp với entity Service.java từ backend
export interface IService {
  id: string;             // Long -> String
  name: string;
  description?: string;
  price: number;          // BigDecimal -> number
  taxRate: number;        // BigDecimal -> number (e.g., 10 = 10%)
  isActive: boolean;
  createdAt?: string;     // LocalDateTime -> string ISO
  updatedAt?: string;
}

// Payload tạo dịch vụ - khớp ServiceCreateRequest.java
export interface ServiceCreatePayload {
  name: string;
  description?: string;
  price: number;
  taxRate: number;
  isActive?: boolean;
}

// Payload cập nhật dịch vụ - khớp ServiceUpdateRequest.java
export interface ServiceUpdatePayload {
  name: string;
  description?: string;
  price: number;
  taxRate: number;
  isActive?: boolean;
}

// Lịch sử giá - khớp ServicePriceHistoryResponse.java
export interface IServicePriceHistory {
  id: number;
  serviceId?: number;
  oldPrice?: number;
  newPrice: number;
  oldTaxRate?: number;
  newTaxRate?: number;
  changedAt?: string;
  changedBy?: {
    id: number;
    firstName: string;
    lastName: string;
    email?: string;
  };
}
