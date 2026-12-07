import React, { useState } from 'react';
import { Layout } from 'antd';
import { MenuUnfoldOutlined, MenuFoldOutlined } from '@ant-design/icons';
import { Outlet } from 'react-router-dom';
import SiderMenu from '@/components/common/SiderMenu';
import HeaderActions from '@/components/common/HeaderActions';
import './layouts.css';

const { Sider, Header, Content } = Layout;

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <Layout className="main-layout">
      {/* Sidebar */}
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

      {/* Main Layout */}
      <Layout className="right-layout">
        {/* Header */}
        <Header className="header-container">
          <div className="header-left">
            {collapsed ? (
              <MenuUnfoldOutlined className="trigger" onClick={() => setCollapsed(false)} />
            ) : (
              <MenuFoldOutlined className="trigger" onClick={() => setCollapsed(true)} />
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
