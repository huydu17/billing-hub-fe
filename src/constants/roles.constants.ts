/**
 * Định nghĩa các Role (Vai trò) hệ thống
 */
export enum AppRole {
  SALE = 'SALE',
  ACCOUNTANT = 'ACCOUNTANT',
  SYSADMIN = 'SYSADMIN'
}

/**
 * Định nghĩa các Action/Permission cơ bản
 */
export enum AppPermission {
  CUSTOMER_CREATE = 'customer:create',
  CUSTOMER_READ = 'customer:read',
  CUSTOMER_UPDATE_STATUS = 'customer:update-status',
  SUBSCRIPTION_CREATE = 'subscription:create',
  INVOICE_READ = 'invoice:read',
  INVOICE_ISSUE = 'invoice:issue',
  INVOICE_UPDATE_STATUS = 'invoice:update-status',
  LOG_READ = 'log:read',
  ADMIN_USERS = 'admin:users'
}
