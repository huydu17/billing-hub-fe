import type { SubscriptionStatus, BillingCycle } from '@/constants/status.constants';

export interface ISubscription {
  id?: string;
  customerId: string;
  serviceId: string;
  customerName?: string;
  serviceName?: string;
  cycle: BillingCycle;
  contractedPrice: number;
  startDate: string;
  nextBillDate?: string;
  status: SubscriptionStatus;
  createdAt?: string;
}

export interface SubscriptionCreatePayload {
  customerId: number;
  serviceId: number;
  billingCycle: BillingCycle;
  contractedPrice?: number;
  startDate?: string;
}
