import { Outlet } from 'react-router-dom';
import '../pages/auth/auth.css';

export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <div className="auth-content">
        <Outlet />
      </div>
    </div>
  );
}
