import React, { useState, useMemo, useEffect } from 'react';
import { 
  Breadcrumb, 
  Card, 
  Tabs, 
  Input, 
  Select, 
  Button, 
  Table, 
  Avatar, 
  Tag, 
  Switch, 
  Space, 
  Tooltip, 
  Modal, 
  Form, 
  Checkbox, 
  message, 
  Row, 
  Col, 
  Spin,
  Empty
} from 'antd';
import { 
  SearchOutlined, 
  UserAddOutlined, 
  UserOutlined, 
  EditOutlined, 
  DeleteOutlined, 
  ExclamationCircleOutlined,
  ReloadOutlined,
  SaveOutlined
} from '@ant-design/icons';
import ExcelExportButton from '@/components/common/ExcelExportButton';
import userService, { type UserResponse, type RoleResponse, type ModuleGroup } from '@/services/api/user.service';
import type { IUser } from '@/types/system.types';
import './system.css';

const { Option } = Select;

const getRoleLabel = (roleName: string) => {
  switch (roleName.toUpperCase()) {
    case 'ADMIN':
      return 'Quản trị viên';
    case 'SYSADMIN':
      return 'Quản trị hệ thống';
    case 'SALE':
      return 'Kinh doanh';
    case 'ACCOUNTANT':
      return 'Kế toán';
    case 'MANAGER':
      return 'Quản lý';
    default:
      return roleName;
  }
};

const getRoleTagColor = (role: string) => {
  switch (role.toUpperCase()) {
    case 'SYSADMIN':
    case 'ADMIN':
      return 'magenta';
    case 'SALE':
      return 'cyan';
    case 'ACCOUNTANT':
      return 'purple';
    case 'MANAGER':
      return 'gold';
    default:
      return 'blue';
  }
};

export default function UserRoleView() {
  const [form] = Form.useForm();
  const [activeTab, setActiveTab] = useState('users');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('');

  // --- TAB A: Users từ Backend API ---
  const [users, setUsers] = useState<IUser[]>([]);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // --- TAB B: Permissions Matrix từ Database ---
  const [matrixGroups, setMatrixGroups] = useState<ModuleGroup[]>([]);
  const [rolePermissions, setRolePermissions] = useState<Record<string, Record<string, boolean>>>({});
  const [matrixLoading, setMatrixLoading] = useState<boolean>(false);
  const [matrixSaving, setMatrixSaving] = useState<boolean>(false);

  // Fetch danh sách nhân viên và vai trò
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const [userList, roleList] = await Promise.all([
        userService.getUsers(),
        userService.getRoles()
      ]);
      setRoles(roleList);

      const mappedUsers: IUser[] = userList.map((u: UserResponse) => ({
        id: String(u.id),
        firstName: u.firstName,
        lastName: u.lastName,
        name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email,
        email: u.email,
        role: (u.roleName || 'SALE').toUpperCase(),
        phone: u.phone || '',
        title: u.title || '',
        address: u.address || '',
        avatar: u.imageUrl || 'https://api.dicebear.com/7.x/miniavs/svg?seed=' + u.id,
        status: (u.enabled && u.isNotLocked) ? 'active' : 'inactive',
        createdDate: u.createdAt ? u.createdAt.substring(0, 10) : ''
      }));

      setUsers(mappedUsers);
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Không thể tải danh sách nhân viên';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Ma trận Phân quyền từ Database
  const fetchMatrix = async () => {
    try {
      setMatrixLoading(true);
      const data = await userService.getPermissionMatrix();
      setMatrixGroups(data.groups || []);
      setRolePermissions(data.rolePermissions || {});
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Không thể tải ma trận phân quyền';
      message.error(errorMsg);
    } finally {
      setMatrixLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchMatrix();
  }, []);

  const handleCheckboxChange = (role: string, permId: string, checked: boolean) => {
    setRolePermissions(prev => ({
      ...prev,
      [role]: {
        ...(prev[role] || {}),
        [permId]: checked
      }
    }));
  };

  // Lưu Ma trận Phân quyền vào Database
  const savePermissions = async () => {
    try {
      setMatrixSaving(true);
      await userService.updatePermissionMatrix(rolePermissions);
      message.success('Đã lưu cấu hình Ma trận Phân quyền thành công vào cơ sở dữ liệu!');
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Lưu ma trận phân quyền thất bại';
      message.error(errorMsg);
    } finally {
      setMatrixSaving(false);
    }
  };

  // Bật/tắt trạng thái hoạt động của tài khoản
  const handleToggleUser = async (user: IUser, nextChecked: boolean) => {
    try {
      setTogglingId(user.id);
      await userService.toggleUserStatus(user.id);
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, status: nextChecked ? 'active' : 'inactive' } : u));
      message.success(`Đã ${nextChecked ? 'kích hoạt' : 'vô hiệu hóa'} tài khoản ${user.email}`);
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Cập nhật trạng thái thất bại';
      message.error(errorMsg);
    } finally {
      setTogglingId(null);
    }
  };

  const showAddModal = () => {
    setIsEditMode(false);
    setEditingId(null);
    form.resetFields();
    form.setFieldsValue({ roleName: 'SALE' });
    setIsModalVisible(true);
  };

  const editUser = (user: IUser) => {
    setIsEditMode(true);
    setEditingId(user.id);

    let firstName = user.firstName;
    let lastName = user.lastName;
    if (!firstName && !lastName && user.name) {
      const nameParts = user.name.split(' ');
      firstName = nameParts.slice(0, -1).join(' ') || nameParts[0];
      lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
    }

    // Chọn role đầu tiên nếu user có nhiều role dạng comma-separated
    const primaryRole = user.role.split(',')[0].trim();

    form.setFieldsValue({
      firstName,
      lastName,
      email: user.email,
      phone: user.phone,
      title: user.title,
      address: user.address,
      roleName: primaryRole
    });
    setIsModalVisible(true);
  };

  const handleModalSubmit = async () => {
    try {
      const values = await form.validateFields();
      setModalSubmitting(true);
      if (isEditMode && editingId) {
        await userService.updateUser(editingId, {
          firstName: values.firstName,
          lastName: values.lastName,
          phone: values.phone,
          title: values.title,
          address: values.address,
          roleName: values.roleName
        });
        message.success('Đã cập nhật thông tin nhân viên thành công');
      } else {
        await userService.createUser({
          firstName: values.firstName,
          lastName: values.lastName,
          email: values.email,
          phone: values.phone,
          title: values.title,
          address: values.address,
          roleName: values.roleName
        });
        message.success('Đã tạo nhân viên mới và gửi email hướng dẫn kích hoạt mật khẩu!');
      }
      setIsModalVisible(false);
      fetchUsers();
    } catch (err: any) {
      if (err.errorFields) return;
      const errorMsg = err.response?.data?.message || err.message || 'Thao tác không thành công';
      message.error(errorMsg);
    } finally {
      setModalSubmitting(false);
    }
  };

  const confirmDelete = (user: IUser) => {
    Modal.confirm({
      title: 'Xác nhận xóa nhân viên?',
      icon: <ExclamationCircleOutlined style={{ color: '#f5222d' }} />,
      content: `Bạn có chắc chắn muốn xóa nhân viên "${user.name}" (${user.email})? Mọi quyền truy cập sẽ bị thu hồi ngay lập tức.`,
      okText: 'Xác nhận xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await userService.deleteUser(user.id);
          message.success(`Đã xóa nhân viên ${user.name}`);
          fetchUsers();
        } catch (err: any) {
          const errorMsg = err.response?.data?.message || err.message || 'Không thể xóa nhân viên';
          message.error(errorMsg);
        }
      }
    });
  };

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return users.filter(user => {
      const matchesSearch = !query ||
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        (user.phone && user.phone.includes(query));
      const matchesRole = !filterRole || user.role.toUpperCase().includes(filterRole.toUpperCase());
      return matchesSearch && matchesRole;
    });
  }, [users, searchQuery, filterRole]);

  // Xuất file excel phản ánh danh sách đã lọc (filteredUsers)
  const excelData = useMemo(() => {
    return filteredUsers.map((u, index) => ({
      stt: index + 1,
      name: u.name,
      email: u.email,
      phone: u.phone || 'Chưa cập nhật',
      role: u.role,
      status: u.status === 'active' ? 'Hoạt động' : 'Đã khóa'
    }));
  }, [filteredUsers]);

  // Lấy danh sách các Roles động cho ma trận phân quyền
  const matrixRoles = useMemo(() => {
    const keys = Object.keys(rolePermissions);
    if (keys.length > 0) {
      return keys.sort((a, b) => {
        if (a === 'ADMIN') return -1;
        if (b === 'ADMIN') return 1;
        return a.localeCompare(b);
      });
    }
    if (roles.length > 0) {
      return roles.map(r => r.name).sort((a, b) => {
        if (a === 'ADMIN') return -1;
        if (b === 'ADMIN') return 1;
        return a.localeCompare(b);
      });
    }
    return ['ADMIN', 'SALE', 'ACCOUNTANT', 'MANAGER'];
  }, [rolePermissions, roles]);

  const userColumns = [
    {
      title: 'Nhân viên',
      key: 'name',
      width: '28%',
      render: (_: any, record: IUser) => (
        <Space size="middle">
          <Avatar src={record.avatar} icon={<UserOutlined />} size={40} />
          <div>
            <div style={{ fontWeight: 600, color: '#262626' }}>{record.name}</div>
            <div style={{ fontSize: 13, color: '#8c8c8c' }}>{record.email}</div>
          </div>
        </Space>
      ),
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      width: '18%',
      render: (roleStr: string) => {
        if (!roleStr) return <span style={{ color: '#bfbfbf' }}>-</span>;
        const roleList = roleStr.split(',').map(r => r.trim()).filter(Boolean);
        return (
          <Space wrap size={[0, 4]}>
            {roleList.map(role => (
              <Tag key={role} color={getRoleTagColor(role)} style={{ fontWeight: 500 }}>
                {getRoleLabel(role)}
              </Tag>
            ))}
          </Space>
        );
      },
    },
    {
      title: 'Điện thoại',
      dataIndex: 'phone',
      key: 'phone',
      width: '15%',
      render: (phone: string) => phone || <span style={{ color: '#bfbfbf' }}>-</span>,
    },
    {
      title: 'Chức vụ',
      dataIndex: 'title',
      key: 'title',
      width: '15%',
      render: (title: string) => title || <span style={{ color: '#bfbfbf' }}>-</span>,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: '14%',
      render: (_: any, record: IUser) => {
        const isEnabled = record.status === 'active';
        const isSuperAdmin = record.role.includes('SYSADMIN') || record.role.includes('ADMIN');
        return (
          <Tooltip title={isSuperAdmin ? 'Không thể vô hiệu hóa tài khoản Quản trị cấp cao' : undefined}>
            <Switch 
              checked={isEnabled} 
              disabled={isSuperAdmin}
              loading={togglingId === record.id}
              checkedChildren="Hoạt động" 
              unCheckedChildren="Khóa"
              onChange={(checked) => handleToggleUser(record, checked)}
            />
          </Tooltip>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: '10%',
      align: 'center' as const,
      render: (_: any, record: IUser) => {
        const isSuperAdmin = record.role.includes('SYSADMIN') || record.role.includes('ADMIN');
        return (
          <Space size="small">
            <Tooltip title="Chỉnh sửa">
              <Button type="text" size="small" onClick={() => editUser(record)} style={{ color: '#fa8c16' }}>
                <EditOutlined />
              </Button>
            </Tooltip>
            <Tooltip title={isSuperAdmin ? 'Không thể xóa tài khoản Quản trị cấp cao' : 'Xóa nhân viên'}>
              <Button 
                type="text" 
                size="small" 
                disabled={isSuperAdmin}
                onClick={() => confirmDelete(record)}
                style={{ color: !isSuperAdmin ? '#f5222d' : undefined }}
              >
                <DeleteOutlined />
              </Button>
            </Tooltip>
          </Space>
        );
      },
    }
  ];

  const tabItems = [
    {
      key: 'users',
      label: 'Danh sách nhân viên',
      children: (
        <div className="tab-content">
          <div className="filter-actions" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24, gap: 16 }}>
            <Input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên, email, SĐT..."
              className="filter-search"
              allowClear
              prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
              style={{ maxWidth: 300 }}
            />

            <Select 
              value={filterRole} 
              onChange={val => setFilterRole(val || '')} 
              placeholder="Lọc theo Vai trò" 
              className="filter-select" 
              allowClear
              style={{ minWidth: 170 }}
            >
              <Option value="">Tất cả vai trò</Option>
              {roles.length > 0 ? (
                roles.map(r => (
                  <Option key={r.id} value={r.name}>
                    {getRoleLabel(r.name)}
                  </Option>
                ))
              ) : (
                <>
                  <Option value="ADMIN">Quản trị hệ thống</Option>
                  <Option value="SALE">Kinh doanh</Option>
                  <Option value="ACCOUNTANT">Kế toán</Option>
                  <Option value="MANAGER">Quản lý</Option>
                </>
              )}
            </Select>

            <div className="action-buttons" style={{ marginLeft: 'auto', display: 'flex', gap: 12 }}>
              <Button icon={<ReloadOutlined />} onClick={fetchUsers}>Làm mới</Button>
              <ExcelExportButton 
                data={excelData} 
                filename="Danh_sach_nhan_vien" 
                sheetName="Nhân viên"
                columnWidths={[{ wch: 10 }, { wch: 25 }, { wch: 30 }, { wch: 15 }, { wch: 15 }, { wch: 20 }]}
              />
              <Button type="primary" onClick={showAddModal} icon={<UserAddOutlined />}>
                Thêm nhân viên
              </Button>
            </div>
          </div>

          <Table
            columns={userColumns}
            dataSource={filteredUsers}
            rowKey={(record) => record.id}
            loading={loading}
            scroll={{ x: 850 }}
            pagination={{ 
              pageSize: 10,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50'],
              showTotal: (total) => `Tổng số: ${total} nhân viên`
            }}
          />
        </div>
      )
    },
    {
      key: 'permissions',
      label: 'Ma trận phân quyền',
      children: (
        <div className="tab-content">
          <div className="matrix-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <p className="matrix-desc" style={{ color: '#595959', margin: 0 }}>
              Tick chọn vào các ô để cấp quyền cho từng Vai trò từ Database. Vai trò <strong>Quản trị hệ thống</strong> được mặc định toàn quyền.
            </p>
            <Space>
              <Button icon={<ReloadOutlined />} onClick={fetchMatrix} loading={matrixLoading}>
                Tải lại
              </Button>
              <Button type="primary" icon={<SaveOutlined />} onClick={savePermissions} loading={matrixSaving}>
                Lưu Ma trận
              </Button>
            </Space>
          </div>

          <div className="matrix-table-wrapper" style={{ overflowX: 'auto', border: '1px solid #f0f0f0', borderRadius: 8 }}>
            <Spin spinning={matrixLoading}>
              {matrixGroups.length === 0 && !matrixLoading ? (
                <Empty description="Chưa có dữ liệu ma trận phân quyền" style={{ padding: '40px 0' }} />
              ) : (
                <table className="matrix-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th className="col-module" style={{ background: '#fafafa', padding: '12px 16px', fontWeight: 600, borderBottom: '1px solid #f0f0f0', width: '25%', textAlign: 'left' }}>Module / Tài nguyên</th>
                      <th className="col-action" style={{ background: '#fafafa', padding: '12px 16px', fontWeight: 600, borderBottom: '1px solid #f0f0f0', width: '30%', textAlign: 'left' }}>Hành động (Permission)</th>
                      {matrixRoles.map(r => (
                        <th key={r} className="col-role text-center" style={{ background: '#fafafa', padding: '12px 16px', fontWeight: 600, borderBottom: '1px solid #f0f0f0', textAlign: 'center', width: '9%', minWidth: 120, whiteSpace: 'nowrap' }}>
                          {getRoleLabel(r)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrixGroups.map((group) => (
                      <React.Fragment key={group.module}>
                        <tr className="group-row">
                          <td colSpan={2 + matrixRoles.length} style={{ background: '#f0f5ff', color: '#1890ff', fontSize: 14, padding: '12px 16px', borderBottom: '1px solid #f0f0f0' }}>
                            <strong>{group.module}</strong>
                          </td>
                        </tr>
                        {group.permissions.map((perm) => (
                          <tr key={perm.id}>
                            <td style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0', color: '#8c8c8c' }}>{perm.resource}</td>
                            <td style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0', fontWeight: 500 }}>{perm.action}</td>
                            {matrixRoles.map(r => {
                              const isAdmin = r === 'ADMIN' || r === 'SYSADMIN';
                              return (
                                <td key={r} className="text-center" style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0', textAlign: 'center' }}>
                                  {isAdmin ? (
                                    <Checkbox checked disabled />
                                  ) : (
                                    <Checkbox 
                                      checked={rolePermissions[r]?.[perm.id] ?? false} 
                                      onChange={(e) => handleCheckboxChange(r, perm.id, e.target.checked)}
                                    />
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              )}
            </Spin>
          </div>
        </div>
      )
    }
  ];

  return (
    <div className="page-container">
      <Breadcrumb
        className="page-breadcrumb"
        items={[
          { title: 'Trang chủ' },
          { title: 'Hệ thống' },
          { title: 'Nhân viên & Phân quyền' }
        ]}
      />

      <div className="page-header">
        <h2 className="page-title">Quản lý nhân viên & phân quyền</h2>
      </div>

      <Card bordered={false} className="tabs-card">
        <Tabs 
          activeKey={activeTab} 
          onChange={key => {
            setActiveTab(key);
            if (key === 'permissions' && matrixGroups.length === 0) {
              fetchMatrix();
            }
          }}
          items={tabItems}
          tabBarStyle={{ padding: '8px 24px 0', marginBottom: 0 }}
        />
      </Card>

      {/* Modal Thêm / Chỉnh sửa Nhân viên */}
      <Modal
        title={isEditMode ? 'Chỉnh sửa nhân viên' : 'Thêm nhân viên mới'}
        open={isModalVisible}
        onOk={handleModalSubmit}
        onCancel={() => setIsModalVisible(false)}
        confirmLoading={modalSubmitting}
        okText={isEditMode ? 'Lưu thay đổi' : 'Tạo nhân viên'}
        cancelText="Hủy"
        width={600}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item 
                name="firstName" 
                label="Họ đệm" 
                rules={[{ required: true, message: 'Vui lòng nhập họ đệm' }]}
              >
                <Input placeholder="Nguyễn Văn" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item 
                name="lastName" 
                label="Tên" 
                rules={[{ required: true, message: 'Vui lòng nhập tên' }]}
              >
                <Input placeholder="A" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item 
                name="email" 
                label="Email cơ quan" 
                rules={[
                  { required: true, message: 'Vui lòng nhập email' },
                  { type: 'email', message: 'Email không hợp lệ' }
                ]}
              >
                <Input placeholder="nhanvien@billinghub.vn" disabled={isEditMode} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="phone"
                label="Số điện thoại"
                rules={[
                  {
                    pattern: /^(03|05|07|08|09)[0-9]{8}$/,
                    message: 'SĐT phải gồm 10 chữ số, bắt đầu bằng 03, 05, 07, 08 hoặc 09',
                  },
                ]}
              >
                <Input maxLength={10} placeholder="0901234567" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item 
                name="roleName" 
                label="Vai trò" 
                rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
              >
                <Select placeholder="Chọn vai trò">
                  {roles.length > 0 ? (
                    roles.map(r => (
                      <Option key={r.id} value={r.name}>
                        {getRoleLabel(r.name)} ({r.name})
                      </Option>
                    ))
                  ) : (
                    <>
                      <Option value="ADMIN">Quản trị viên</Option>
                      <Option value="SALE">Kinh doanh</Option>
                      <Option value="ACCOUNTANT">Kế toán</Option>
                      <Option value="MANAGER">Quản lý</Option>
                    </>
                  )}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="title" label="Chức danh công việc">
                <Input placeholder="Chuyên viên kinh doanh" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="address" label="Địa chỉ">
            <Input placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố" />
          </Form.Item>

          {!isEditMode && (
            <div style={{ background: '#f6ffed', border: '1px solid #b7eb8f', padding: '10px 14px', borderRadius: 6, fontSize: 13, color: '#389e0d' }}>
              ℹ️ Hệ thống sẽ tự động gửi email mời kích hoạt tài khoản kèm đường link thiết lập mật khẩu lần đầu đến địa chỉ email này.
            </div>
          )}
        </Form>
      </Modal>
    </div>
  );
}
