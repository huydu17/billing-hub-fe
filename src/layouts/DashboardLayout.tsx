import React, { useState } from 'react';
import { Layout, Drawer, Grid } from 'antd';
import { MenuUnfoldOutlined, MenuFoldOutlined } from '@ant-design/icons';
import { Outlet } from 'react-router-dom';
import SiderMenu from '@/components/common/SiderMenu';
import HeaderActions from '@/components/common/HeaderActions';
import './layouts.css';

const { Sider, Header, Content } = Layout;
const { useBreakpoint } = Grid;

export default function DashboardLayout() {
  const screens = useBreakpoint();
  const isMobile = screens.lg === false;

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleToggleMenu = () => {
    if (isMobile) {
      setMobileMenuOpen(prev => !prev);
    } else {
      setCollapsed(prev => !prev);
    }
  };

  return (
    <Layout className="main-layout">
      {/* Desktop Sidebar */}
      {!isMobile && (
        <Sider
          trigger={null}
          collapsible
          collapsed={collapsed}
          theme="light"
          width={256}
          className="sidebar-container"
        >
          <div className={`sidebar-logo-box${collapsed ? ' collapsed' : ''}`}>
            <div className="logo-icon"></div>
            {!collapsed && <span className="logo-text">BILLING HUB</span>}
          </div>
          <SiderMenu />
        </Sider>
      )}

      {/* Mobile / Tablet Drawer Sidebar */}
      {isMobile && (
        <Drawer
          placement="left"
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          width={260}
          closable={false}
          styles={{ body: { padding: 0 } }}
        >
          <div className="sidebar-logo-box">
            <div className="logo-icon"></div>
            <span className="logo-text">BILLING HUB</span>
          </div>
          <SiderMenu onNavigate={() => setMobileMenuOpen(false)} />
        </Drawer>
      )}

      {/* Main Layout */}
      <Layout className="right-layout">
        {/* Header */}
        <Header className="header-container">
          <div className="header-left">
            {(isMobile ? !mobileMenuOpen : collapsed) ? (
              <MenuUnfoldOutlined className="trigger" onClick={handleToggleMenu} />
            ) : (
              <MenuFoldOutlined className="trigger" onClick={handleToggleMenu} />
            )}
          </div>
          <HeaderActions />
        </Header>

        {/* Content Area */}
        <Content className="content-scroll-area">
          <div className="content-inner">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
