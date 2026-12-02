import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { AppRouter } from '@/routes';
import { AuthProvider } from '@/context/AuthContext';

export default function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#1890ff',
          borderRadius: 4,
          fontFamily: 'Inter, Roboto, sans-serif',
        },
      }}
    >
      <BrowserRouter>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </BrowserRouter>
    </ConfigProvider>
  );
}
