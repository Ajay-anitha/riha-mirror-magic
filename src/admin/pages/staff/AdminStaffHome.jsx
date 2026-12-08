import React from 'react';
import { Link } from 'react-router-dom';

export default function AdminStaffHome() {
  return (
    <div className="admin-page-view">
      {/* Page Heading */}
      <div className="admin-page-header">
        <h1 className="admin-page-title">Staff Management</h1>
      </div>

      {/* Exactly Two Clickable Cards Arranged Side by Side */}
      <div className="admin-staff-cards-row" aria-label="Staff Management Sections">
        {/* Card 1: Staff Details */}
        <Link
          to="/admin/staff/details"
          className="admin-billing-vertical-card"
          aria-label="Staff Details"
        >
          <div className="admin-billing-card-icon-wrap" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
          </div>
          <span className="admin-billing-card-label">Staff Details</span>
        </Link>

        {/* Card 2: Attendance & Salary */}
        <Link
          to="/admin/staff/attendance-salary"
          className="admin-billing-vertical-card"
          aria-label="Attendance & Salary"
        >
          <div className="admin-billing-card-icon-wrap" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
              <path d="M9 16l2 2 4-4"></path>
            </svg>
          </div>
          <span className="admin-billing-card-label">Attendance &amp; Salary</span>
        </Link>
      </div>
    </div>
  );
}
