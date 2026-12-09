import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';

const FIXED_SIDEBAR_ORDER = [
  'dashboard',
  'billing',
  'finance',
  'staff',
  'appointments',
  'services',
  'settings'
];

export default function AdminSidebar({ isOpen, onClose }) {
  const { adminUser, isOwner, hasPermission, logout } = useAdminAuth();

  const navItems = {
    dashboard: hasPermission('dashboard') ? (
      <NavLink
        key="dashboard"
        to="/admin/dashboard"
        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        onClick={onClose}
        end
      >
        <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7"></rect>
          <rect x="14" y="3" width="7" height="7"></rect>
          <rect x="14" y="14" width="7" height="7"></rect>
          <rect x="3" y="14" width="7" height="7"></rect>
        </svg>
        <span>Dashboard</span>
      </NavLink>
    ) : null,
    billing: hasPermission('billing') ? (
      <NavLink
        key="billing"
        to="/admin/billing"
        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        onClick={onClose}
      >
        <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="3" width="20" height="18" rx="2"></rect>
          <line x1="2" y1="9" x2="22" y2="9"></line>
          <line x1="10" y1="21" x2="10" y2="9"></line>
        </svg>
        <span>Billing &amp; Invoices</span>
      </NavLink>
    ) : null,
    finance: isOwner ? (
      <NavLink
        key="finance"
        to="/admin/finance"
        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        onClick={onClose}
      >
        <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"></path>
          <path d="M3 5v14a2 2 0 0 0 2 2h16v-5"></path>
          <path d="M18 12a2 2 0 0 0 0 4h4v-4Z"></path>
        </svg>
        <span>Financial Management</span>
      </NavLink>
    ) : null,
    staff: hasPermission('staffDetails') ? (
      <NavLink
        key="staff"
        to="/admin/staff"
        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        onClick={onClose}
      >
        <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
          <circle cx="9" cy="7" r="4"></circle>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
        </svg>
        <span>Staff Management</span>
      </NavLink>
    ) : null,
    appointments: hasPermission('appointments') ? (
      <NavLink
        key="appointments"
        to="/admin/appointments"
        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        onClick={onClose}
      >
        <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="16" y1="2" x2="16" y2="6"></line>
          <line x1="8" y1="2" x2="8" y2="6"></line>
          <line x1="3" y1="10" x2="21" y2="10"></line>
        </svg>
        <span>Customers &amp; Appointments</span>
      </NavLink>
    ) : null,
    services: hasPermission('servicesView') ? (
      <NavLink
        key="services"
        to="/admin/services"
        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        onClick={onClose}
      >
        <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z"></path>
          <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"></path>
        </svg>
        <span>Services Management</span>
      </NavLink>
    ) : null,
    settings: isOwner ? (
      <NavLink
        key="settings"
        to="/admin/settings"
        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        onClick={onClose}
      >
        <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
        </svg>
        <span>Settings</span>
      </NavLink>
    ) : null
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="admin-sidebar-backdrop" 
          onClick={onClose} 
          aria-hidden="true" 
        />
      )}

      <aside className={`admin-sidebar ${isOpen ? 'open' : ''}`} aria-label="Admin Navigation Sidebar">
        {/* Brand Header */}
        <div className="admin-sidebar-header">
          <Link to="/admin/dashboard" className="admin-brand-block" onClick={onClose}>
            <div className="admin-brand-icon">RM</div>
            <div className="admin-brand-text">
              <span className="admin-brand-title">Riha Mirror Magic</span>
              <span className="admin-brand-subtitle">Admin Dashboard</span>
            </div>
          </Link>
        </div>

        {/* Navigation Items */}
        <nav className="admin-sidebar-nav" aria-label="Admin Main Menu">
          {FIXED_SIDEBAR_ORDER.map((key) => navItems[key])}
        </nav>

        {/* Sidebar Footer: User Info & Logout */}
        <div className="admin-sidebar-footer">
          <div className="admin-user-info">
            <span className="admin-user-name">{adminUser?.name || 'Admin User'}</span>
            <span className="admin-user-role">{isOwner ? 'Owner' : 'Staff'}</span>
          </div>
          <button
            type="button"
            className="admin-logout-btn"
            onClick={logout}
            title="Sign out of Admin Panel"
          >
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
