import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { SETTINGS_SECTIONS } from './AdminSettingsHome';

export default function AdminSettingsSection() {
  const { sectionSlug } = useParams();
  const section = SETTINGS_SECTIONS.find((s) => s.slug === sectionSlug);

  if (!section) {
    return <Navigate to="/admin/settings" replace />;
  }

  return (
    <div className="admin-page-view">
      <div className="admin-page-header" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Link
          to="/admin/settings"
          className="admin-back-arrow-btn"
          aria-label="Back to Settings"
          title="Back to Settings"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
        </Link>
        <h1 className="admin-page-title" style={{ margin: 0 }}>
          {section.title}
        </h1>
      </div>

      <section className="admin-panel-card" aria-label={section.title}>
        <p style={{ margin: 0, color: 'var(--admin-text-muted)', fontSize: '0.9rem' }}>
          <strong>{section.title}</strong> will be configured here.
        </p>
      </section>
    </div>
  );
}
