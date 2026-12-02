import { useRoutes, Navigate } from 'react-router-dom';
import AuthLayout from '@/layouts/AuthLayout';
import DashboardLayout from '@/layouts/DashboardLayout';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import PublicRoute from '@/components/common/PublicRoute';

// Auth Pages
import Login from '@/pages/auth/Login';
import ForgotPassword from '@/pages/auth/ForgotPassword';
import ResetPassword from '@/pages/auth/ResetPassword';
import MfaVerification from '@/pages/auth/MfaVerification';
import SetPassword from '@/pages/auth/SetPassword';

// Dashboard Page
import Dashboard from '@/pages/dashboard/Dashboard';

// CRM Pages
import CustomerList from '@/pages/crm/CustomerList';
import SubscriptionList from '@/pages/crm/SubscriptionList';
import InteractionHistory from '@/pages/crm/InteractionHistory';

// Catalog Page
import ServiceList from '@/pages/catalog/ServiceList';

// Billing Pages
import InvoiceList from '@/pages/billing/InvoiceList';
import InvoiceDetail from '@/pages/billing/InvoiceDetail';
import PaymentList from '@/pages/billing/PaymentList';
import DebtReport from '@/pages/billing/DebtReport';

// System Pages
import UserRole from '@/pages/system/UserRole';
import AuditLog from '@/pages/system/AuditLog';
import SystemSettings from '@/pages/system/SystemSettings';
import UserProfile from '@/pages/system/UserProfile';

export const AppRouter = () => {
  const elements = useRoutes([
    {
      path: '/',
      element: <Navigate to="/dashboard" replace />,
    },
    // ---- PUBLIC AUTH ROUTES (Redirect to /dashboard if logged in) ----
    {
      element: <PublicRoute />,
      children: [
        {
          element: <AuthLayout />,
          children: [
            {
              path: 'login',
              element: <Login />,
            },
            {
              path: 'forgot-password',
              element: <ForgotPassword />,
            },
            {
              path: 'reset-password',
              element: <ResetPassword />,
            },
            {
              path: 'mfa-verification',
              element: <MfaVerification />,
            },
            {
              path: 'set-password',
              element: <SetPassword />,
            },
          ],
        },
      ],
    },
    // ---- PROTECTED ADMIN ROUTES (Require Login) ----
    {
      element: <ProtectedRoute />,
      children: [
        {
          element: <DashboardLayout />,
          children: [
            {
              path: 'dashboard',
              element: <Dashboard />,
            },
            {
              path: 'crm/customers',
              element: <CustomerList />,
            },
            {
              path: 'catalog/services',
              element: <ServiceList />,
            },
            {
              path: 'crm/subscriptions',
              element: <SubscriptionList />,
            },
            {
              path: 'billing/invoices',
              element: <InvoiceList />,
            },
            {
              path: 'billing/invoices/:id',
              element: <InvoiceDetail />,
            },
            {
              path: 'system/users',
              element: <UserRole />,
            },
            {
              path: 'system/audit-logs',
              element: <AuditLog />,
            },
            {
              path: 'system/settings',
              element: <SystemSettings />,
            },
            {
              path: 'crm/interactions',
              element: <InteractionHistory />,
            },
            {
              path: 'billing/payments',
              element: <PaymentList />,
            },
            {
              path: 'billing/debts',
              element: <DebtReport />,
            },
            {
              path: 'system/profile',
              element: <UserProfile />,
            },
          ],
        },
      ],
    },
    // Catch-all route to redirect back to dashboard
    {
      path: '*',
      element: <Navigate to="/dashboard" replace />,
    },
  ]);

  return elements;
};
