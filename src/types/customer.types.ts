import type { CustomerStatus, CustomerType } from '@/constants/status.constants';

// Khớp với entity Customer.java từ backend
export interface ICustomer {
  id: string;                 // Long -> String (từ map)
  name: string;
  email: string;
  phone?: string;
  address?: string;
  type: CustomerType;
  status: CustomerStatus;
  isDeleted?: boolean;
  deletedAt?: string;
  createdAt?: string;         // LocalDateTime -> string ISO
  createdBy?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
}

// Payload tạo khách hàng mới - khớp CustomerCreateRequest.java
export interface CustomerCreatePayload {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  type: CustomerType;
  status?: CustomerStatus;
}

// Payload cập nhật khách hàng - khớp CustomerUpdateRequest.java
export interface CustomerUpdatePayload {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  type: CustomerType;
  status?: CustomerStatus;
}

// Kiểu trả về của getCustomers (phân trang Spring Page)
export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;   // current page (0-based)
  size: number;
}

// Kiểu trả về HttpResponse.data của CustomerController
export interface CustomerPageData {
  page: PageResponse<ICustomer>;
}

export interface CustomerSingleData {
  customer: ICustomer;
}

export interface CustomerActivitiesData {
  activities: CustomerActivity[];
}

// Khớp với entity CustomerActivity.java
export interface CustomerActivity {
  id: number;
  action: string;
  notes?: string;
  createdAt?: string;
  customer?: {
    id: number;
    name: string;
    email: string;
    phone?: string;
  };
  user?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
}
