import React, { useState } from 'react';
import { Layout, Menu, Button, Avatar, Badge, Dropdown, Space, Modal, Form, Input, message } from 'antd';
import {
  HomeOutlined,
  BookOutlined,
  CoffeeOutlined,
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  UserOutlined,
  BellOutlined,
  LockOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import type { MenuProps } from 'antd';
import { JSEncrypt } from 'jsencrypt';
import { changePassword as changePasswordApi, getPublicKey } from '../api/auth';

const { Header, Sider, Content } = Layout;

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [passwordForm] = Form.useForm();
  const [messageApi, contextHolder] = message.useMessage();
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, user } = useAuthStore();

  const menuItems = [
    {
      key: '/',
      icon: <HomeOutlined style={{ fontSize: '18px' }} />,
      label: '首页',
    },
    {
      key: '/blogs',
      icon: <BookOutlined style={{ fontSize: '18px' }} />,
      label: '博客管理',
    },
    {
      key: '/snippets',
      icon: <CoffeeOutlined style={{ fontSize: '18px' }} />,
      label: '日常碎片',
    },
  ];

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    if (key === 'logout') {
      logout();
      navigate('/login');
    } else if (key === 'change-password') {
      passwordForm.resetFields();
      setPasswordModalOpen(true);
    }
  };

  const submitPasswordChange = async (values: { currentPassword: string; newPassword: string }) => {
    setPasswordSubmitting(true);
    let currentPassword: string | false;
    let newPassword: string | false;
    try {
      const { publicKey } = await getPublicKey();
      const encryptor = new JSEncrypt();
      encryptor.setPublicKey(publicKey);
      currentPassword = encryptor.encrypt(values.currentPassword);
      newPassword = encryptor.encrypt(values.newPassword);
      if (!currentPassword || !newPassword) {
        throw new Error('密码加密失败，请重试');
      }
    } catch (error) {
      if (error instanceof Error && error.message === '密码加密失败，请重试') {
        messageApi.error(error.message);
      }
      setPasswordSubmitting(false);
      return;
    }

    try {
      await changePasswordApi({ currentPassword, newPassword });
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : '修改密码失败，请重试');
      setPasswordSubmitting(false);
      return;
    }

    try {
      setPasswordModalOpen(false);
      passwordForm.resetFields();
      logout();
      navigate('/login', { replace: true, state: { passwordChanged: true } });
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const userMenu: MenuProps = {
    items: [
      { key: 'change-password', icon: <LockOutlined />, label: '修改密码' },
      { type: 'divider' },
      { key: 'logout', label: '退出登录', danger: true },
    ],
    onClick: handleMenuClick,
  };

  // 针对新建/编辑页面，移除顶部 padding 以便实现吸顶效果
  const isNoPaddingTop = location.pathname.includes('/create') || location.pathname.includes('/edit');

  return (
    <Layout className="h-screen overflow-hidden bg-[#000000]">
      {contextHolder}
      <Modal
        title="修改管理员密码"
        open={passwordModalOpen}
        onCancel={() => setPasswordModalOpen(false)}
        onOk={() => passwordForm.submit()}
        confirmLoading={passwordSubmitting}
        okText="确认修改"
        cancelText="取消"
        destroyOnHidden
      >
        <Form form={passwordForm} layout="vertical" onFinish={submitPasswordChange}>
          <Form.Item
            name="currentPassword"
            label="当前密码"
            rules={[{ required: true, message: '请输入当前密码' }]}
          >
            <Input.Password autoComplete="current-password" placeholder="请输入当前密码" />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label="新密码"
            rules={[
              { required: true, message: '请输入新密码' },
              {
                validator: (_, value: string | undefined) => {
                  if (!value) return Promise.resolve();
                  const byteLength = new TextEncoder().encode(value).length;
                  return byteLength >= 12 && byteLength <= 72
                    ? Promise.resolve()
                    : Promise.reject(new Error('新密码长度需为 12–72 个 UTF-8 字节'));
                },
              },
            ]}
          >
            <Input.Password autoComplete="new-password" placeholder="长度为 12–72 个 UTF-8 字节" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="确认新密码"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: '请再次输入新密码' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  return !value || getFieldValue('newPassword') === value
                    ? Promise.resolve()
                    : Promise.reject(new Error('两次输入的新密码不一致'));
                },
              }),
            ]}
          >
            <Input.Password autoComplete="new-password" placeholder="请再次输入新密码" />
          </Form.Item>
        </Form>
      </Modal>
      <Sider 
        trigger={null} 
        collapsible 
        collapsed={collapsed} 
        className="border-r border-white/5 bg-[#000000]"
        width={240}
      >
        <div className="h-20 flex items-center justify-center">
            {collapsed ? (
               <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-white font-bold text-xl">D</div>
            ) : (
               <span className="text-xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">DevinNest</span>
            )}
        </div>
        <div className="px-2">
            <Menu
              // theme="dark"  // 移除 dark 主题，避免 ant-menu-dark 带来的默认深蓝背景
              mode="inline"
              selectedKeys={[location.pathname]}
              items={menuItems}
              onClick={({ key }) => navigate(key)}
              className="bg-transparent border-none text-base"
              style={{ background: 'transparent' }} // 强制透明背景
            />
        </div>
      </Sider>
      <Layout className="bg-[#000000]">
        <Header className="flex items-center justify-between px-6 bg-[#000000] h-20">
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            className="text-gray-400 hover:text-white hover:bg-white/5 w-10 h-10 flex items-center justify-center rounded-xl"
          />
          
          <Space size="large">
            <Badge dot color="red" offset={[-2, 2]}>
              <Button 
                type="text" 
                icon={<BellOutlined />} 
                className="text-gray-400 hover:text-white hover:bg-white/5 w-10 h-10 flex items-center justify-center rounded-xl"
              />
            </Badge>
            <Dropdown menu={userMenu} placement="bottomRight" arrow={{ pointAtCenter: true }}>
              <div className="flex items-center cursor-pointer p-1.5 rounded-full hover:bg-white/5 transition-colors">
                <Avatar size="default" icon={<UserOutlined />} className="bg-white/10 text-white" />
                <span className="ml-3 text-sm font-medium text-gray-200">{user?.username || 'Devin'}</span>
              </div>
            </Dropdown>
          </Space>
        </Header>
        <Content
          className={`m-6 mt-0 overflow-y-auto bg-transparent ${isNoPaddingTop ? 'px-6 pb-6 pt-0' : 'p-6'}`}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
