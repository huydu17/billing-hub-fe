import type { InvoiceStatus, PaymentMethod } from '@/constants/status.constants';

export interface IInvoiceItem {
  id?: string;
  serviceId?: number;
  serviceName?: string;
  serviceDescription?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  taxRate?: number;
  taxAmount?: number;
}

export interface IInvoice {
  id: string;
  invoiceNumber: string;
  customerId: number;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  subscriptionId?: number;
  billingPeriod?: string;
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  notes?: string;
  createdByName?: string;
  createdAt?: string;
  items?: IInvoiceItem[];
}

export interface InvoiceItemCreatePayload {
  serviceId?: number;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate?: number;
}

export interface InvoiceCreatePayload {
  customerId: number;
  subscriptionId?: number;
  billingPeriod?: string;
  discount?: number;
  taxRate?: number;
  issueDate?: string;
  dueDate?: string;
  notes?: string;
  status?: InvoiceStatus;
  items: InvoiceItemCreatePayload[];
}

export interface ICustomerDebt {
  customerId: number;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  totalDebt: number;
  notDue: number;
  overdue30: number;
  overdue60: number;
  overdue90: number;
  unpaidInvoicesCount: number;
}

export interface IAutoBillingBatchResult {
  executionDate: string;
  autoIssued: boolean;
  scannedSubscriptionsCount: number;
  generatedInvoicesCount: number;
  issuedAndEmailedCount: number;
  skippedAlreadyBilledCount: number;
  skippedInactiveCustomerCount: number;
  failedCount: number;
  generatedInvoiceNumbers: string[];
  details: string[];
}

export interface IDunningBatchResult {
  executionDate: string;
  overdueInvoicesCount: number;
  reminderEmailsSentCount: number;
  skippedDueToAntiSpamCount: number;
  suspendedCustomersCount: number;
  details: string[];
}
