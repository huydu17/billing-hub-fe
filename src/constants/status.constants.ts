/**
 * Định nghĩa các trạng thái cho Khách hàng
 */
export enum CustomerStatus {
  LEAD = 'LEAD',
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  CHURNED = 'CHURNED'
}

/**
 * Phân loại Khách hàng
 */
export enum CustomerType {
  INDIVIDUAL = 'INDIVIDUAL',
  ENTERPRISE = 'ENTERPRISE'
}

/**
 * Trạng thái của một Thuê bao (Subscription)
 */
export enum SubscriptionStatus {
  ACTIVE = 'ACTIVE',
  EXPIRING = 'EXPIRING',
  CANCELLED = 'CANCELLED'
}

/**
 * Chu kỳ thanh toán của Thuê bao
 */
export enum BillingCycle {
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  YEARLY = 'YEARLY'
}

/**
 * Trạng thái của Hóa đơn (Invoice)
 */
export enum InvoiceStatus {
  DRAFT = 'DRAFT',
  ISSUED = 'ISSUED',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE',
  CANCELLED = 'CANCELLED'
}

/**
 * Phương thức thanh toán (Payment)
 */
export enum PaymentMethod {
  BANK_TRANSFER = 'BANK_TRANSFER',
  CASH = 'CASH',
  CARD = 'CARD',
  OTHER = 'OTHER'
}

/**
 * Trạng thái thanh toán
 */
export enum PaymentStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  REJECTED = 'REJECTED'
}
