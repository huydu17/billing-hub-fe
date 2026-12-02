import type { PaymentMethod, PaymentStatus } from '@/constants/status.constants';

export interface IPayment {
  id: string;
  invoiceId: number;
  invoiceNumber: string;
  customerId?: number;
  customerName?: string;
  invoiceTotalAmount?: number;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  referenceCode?: string;
  notes?: string;
  paidAt?: string;
  recordedByName?: string;
}

export interface PaymentCreatePayload {
  invoiceId: number;
  amount: number;
  method: PaymentMethod;
  referenceCode?: string;
  notes?: string;
}

