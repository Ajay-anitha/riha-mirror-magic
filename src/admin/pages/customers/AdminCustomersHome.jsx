import React from 'react';
import { Link } from 'react-router-dom';

export default function AdminCustomersHome() {
  return (
    <div className="admin-page-view">
      <div className="admin-page-header">
        <h1 className="admin-page-title">Customers &amp; Appointments</h1>
      </div>

      <div className="admin-staff-cards-row" aria-label="Customers and Appointments Sections">
        <Link
          to="/admin/customers/appointments"
          className="admin-billing-vertical-card"
          aria-label="Appointments"
        >
          <div className="admin-billing-card-icon-wrap" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
              <circle cx="12" cy="15" r="2"></circle>
            </svg>
          </div>
          <span className="admin-billing-card-label">Appointments</span>
        </Link>
      </div>
    </div>
  );
}
