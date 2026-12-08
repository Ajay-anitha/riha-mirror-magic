import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminStaffAttendance from './AdminStaffAttendance';
import AdminStaffSalary from './AdminStaffSalary';

const WORKSPACE_OPTIONS = [
  { id: 'attendance', label: 'Attendance' },
  { id: 'salary', label: 'Salary' }
];

export default function AdminStaffAttendanceSalary({ initialTab = 'attendance' }) {
  const { isOwner } = useAdminAuth();
  const [activeTab, setActiveTab] = useState(
    initialTab === 'salary' ? 'salary' : 'attendance'
  );

  if (!isOwner) {
    return (
      <div className="admin-page-view admin-finance-page">
        <div className="admin-page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Link to="/admin/staff" className="admin-back-btn" aria-label="←">
              ←
            </Link>
            <h1 className="admin-page-title">Attendance &amp; Salary</h1>
          </div>
        </div>
        <div className="admin-attendance-restricted-card">
          <span className="admin-restricted-tag">Owner Permission Required</span>
          <p className="admin-restricted-notice-text">
            Staff attendance and salary records are exclusively accessible to the Salon Owner.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page-view admin-finance-page">
      <div className="admin-page-header" style={{ marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link to="/admin/staff" className="admin-back-btn" aria-label="←">
            ←
          </Link>
          <h1 className="admin-page-title">Attendance &amp; Salary</h1>
        </div>

        <div className="admin-period-selector" role="tablist" aria-label="Attendance or Salary Workspace">
          {WORKSPACE_OPTIONS.map((opt) => {
            const isActive = activeTab === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`admin-period-btn ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(opt.id)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'attendance' ? (
        <AdminStaffAttendance embedded />
      ) : (
        <AdminStaffSalary embedded />
      )}
    </div>
  );
}
