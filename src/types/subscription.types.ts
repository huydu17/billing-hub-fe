import type { SubscriptionStatus, BillingCycle } from '@/constants/status.constants';

export interface ISubscriptionItem {
  id?: string;
  serviceId: number;
  serviceName: string;
  taxRate?: number;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface ISubscription {
  id?: string;
  customerId: string;
  serviceId: string;
  customerName?: string;
  serviceName?: string;
  items: ISubscriptionItem[];
  itemCount?: number;
  cycle: BillingCycle;
  contractedPrice: number;
  startDate: string;
  endDate?: string;
  nextBillDate?: string;
  status: SubscriptionStatus;
  createdAt?: string;
  initialInvoiceId?: string;
  initialInvoiceNumber?: string;
}

export interface SubscriptionItemCreatePayload {
  serviceId: number;
  quantity: number;
  unitPrice?: number;
}

export interface SubscriptionCreatePayload {
  customerId: number;
  serviceId?: number;
  billingCycle: BillingCycle;
  contractedPrice?: number;
  startDate?: string;
  endDate?: string;
  items: SubscriptionItemCreatePayload[];
  generateFirstInvoice?: boolean;
  issueFirstInvoiceImmediately?: boolean;
}
