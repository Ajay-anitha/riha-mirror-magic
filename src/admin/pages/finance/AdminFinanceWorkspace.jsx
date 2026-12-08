import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AdminFinanceIncome from './AdminFinanceIncome';
import AdminFinanceExpenses from './AdminFinanceExpenses';
import AdminFinanceProfitLoss from './AdminFinanceProfitLoss';

const FINANCE_TABS = [
  { id: 'income', label: 'Income' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'profit-loss', label: 'Profit & Loss' }
];

export default function AdminFinanceWorkspace({ initialTab = 'income' }) {
  const location = useLocation();
  const { isOwner } = useAdminAuth();

  const resolveTab = () => {
    const params = new URLSearchParams(location.search);
    const qTab = params.get('tab');
    if (qTab && FINANCE_TABS.some((t) => t.id === qTab)) return qTab;
    return FINANCE_TABS.some((t) => t.id === initialTab) ? initialTab : 'income';
  };

  const [activeTab, setActiveTab] = useState(resolveTab);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const qTab = params.get('tab');
    if (qTab && FINANCE_TABS.some((t) => t.id === qTab)) {
      setActiveTab(qTab);
    }
  }, [location.search]);

  if (!isOwner) {
    return (
      <div className="admin-page-view admin-finance-page">
        <div className="admin-page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Link to="/admin/finance" className="admin-back-btn" aria-label="←">
              ←
            </Link>
            <h1 className="admin-page-title">Finance</h1>
          </div>
        </div>
        <div className="admin-attendance-restricted-card">
          <span className="admin-restricted-tag">Owner Permission Required</span>
          <p className="admin-restricted-notice-text">
            Financial records are exclusively accessible to the Salon Owner.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page-view admin-finance-page">
      <div className="admin-page-header" style={{ marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link to="/admin/finance" className="admin-back-btn" aria-label="←">
            ←
          </Link>
          <h1 className="admin-page-title">Finance</h1>
        </div>

        <div className="admin-period-selector" role="tablist" aria-label="Finance Section Switch">
          {FINANCE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`admin-period-btn ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'income' && <AdminFinanceIncome embedded />}
      {activeTab === 'expenses' && <AdminFinanceExpenses embedded />}
      {activeTab === 'profit-loss' && <AdminFinanceProfitLoss embedded />}
    </div>
  );
}
