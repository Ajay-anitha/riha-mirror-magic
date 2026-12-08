import React from 'react';
import { Link } from 'react-router-dom';

export const SETTINGS_SECTIONS = [
  {
    slug: 'accounts',
    title: 'Account & Users',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
        <circle cx="12" cy="7" r="4"></circle>
      </svg>
    )
  },
  {
    slug: 'business',
    title: 'Business Settings',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
      </svg>
    )
  }
];

export default function AdminSettingsHome() {
  return (
    <div className="admin-page-view">
      <div className="admin-page-header">
        <h1 className="admin-page-title">Settings</h1>
      </div>

      <div className="admin-settings-cards-grid" aria-label="Settings Sections">
        {SETTINGS_SECTIONS.map((section) => (
          <Link
            key={section.slug}
            to={`/admin/settings/${section.slug}`}
            className="admin-billing-vertical-card admin-settings-card"
            aria-label={section.title}
          >
            <div className="admin-billing-card-icon-wrap" aria-hidden="true">
              {section.icon}
            </div>
            <span className="admin-billing-card-label">{section.title}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
