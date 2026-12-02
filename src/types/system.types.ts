export enum ActionType {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  LOGIN = 'LOGIN'
}

export interface IUser {
  id: string;
  name: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  role: string;
  phone?: string;
  title?: string;
  address?: string;
  avatar?: string;
  status: 'active' | 'inactive' | string;
  createdDate?: string;
}

export interface IPermission {
  id: string;
  module: string;
  action: string;
}

export interface IRolePermission {
  roleId: string;
  permissionId: string;
  isGranted: boolean;
}

export interface IAuditLog {
  id: string;
  timestamp: string;
  userEmail: string;
  userName: string;
  action: ActionType;
  resource: string;
  oldValue: Record<string, any> | null;
  newValue: Record<string, any> | null;
}

export interface IAccessLog {
  id: string;
  timestamp: string;
  userName: string;
  userEmail: string;
  eventType: 'LOGIN' | 'LOGOUT' | 'PASSWORD_CHANGE';
  status: 'SUCCESS' | 'FAILED';
  device: string;
  browser: string;
  ip: string;
}
