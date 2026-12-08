import React, { useState, useEffect, useMemo } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { adminDataService } from '../../services/adminDataService';
import { SERVICE_MANAGEMENT_CATEGORIES } from './AdminServicesHome';

const EMPTY_SERVICE_FORM = {
  name: '',
  priceAmount: '',
  durationValue: '',
  durationUnit: 'min'
};

function parsePriceValue(rawPrice) {
  const cleaned = String(rawPrice || '').replace(/[₹,\s]/g, '');
  if (!cleaned) return '';
  const num = Number(cleaned);
  return !Number.isNaN(num) && num >= 0 ? String(num) : '';
}

function formatDisplayPrice(rawPrice) {
  const str = String(rawPrice || '').trim();
  if (!str) return '—';
  const cleaned = str.replace(/[₹,\s]/g, '');
  const num = Number(cleaned);
  if (!Number.isNaN(num) && cleaned !== '') {
    return `₹${num.toLocaleString('en-IN')}`;
  }
  return str.startsWith('₹') ? str : `₹${str}`;
}

function parseDurationValue(rawDuration) {
  const str = String(rawDuration || '').trim();
  if (!str) return { durationValue: '', durationUnit: 'min' };
  const match = str.match(/^(\d+(?:\.\d+)?)\s*(.*)$/i);
  if (!match) return { durationValue: '', durationUnit: 'min' };
  const value = match[1];
  const unitText = (match[2] || '').trim().toLowerCase();
  const unit = unitText.startsWith('h') ? 'hr' : 'min';
  return { durationValue: value, durationUnit: unit };
}

function formatDisplayDuration(rawDuration) {
  const str = String(rawDuration || '').trim();
  if (!str) return '—';
  const parsed = parseDurationValue(str);
  if (!parsed.durationValue) return str;
  return `${parsed.durationValue} ${parsed.durationUnit}`;
}

export default function AdminServiceRecords() {
  const { categorySlug } = useParams();
  const { adminUser, isOwner } = useAdminAuth();
  const [refreshTick, setRefreshTick] = useState(0);

  // Add / Edit shared modal form state
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [formState, setFormState] = useState(EMPTY_SERVICE_FORM);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Three-dot menu & Delete confirmation modal state
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState(null);
  const [deletingService, setDeletingService] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const category = SERVICE_MANAGEMENT_CATEGORIES.find((c) => c.slug === categorySlug);

  useEffect(() => {
    let active = true;
    const syncServices = async () => {
      if (!adminUser?.token) return;
      try {
        const resp = await fetch('/api/admin/services', {
          headers: { Authorization: `Bearer ${adminUser.token}` }
        });
        if (resp.ok && active) {
          const data = await resp.json();
          if (Array.isArray(data.services)) {
            adminDataService.setServices(data.services);
            setRefreshTick((t) => t + 1);
          }
        }
      } catch {
        // Fallback to existing localStorage records
      }
    };

    syncServices();
    const handleSync = () => setRefreshTick((t) => t + 1);
    window.addEventListener('storage', handleSync);
    window.addEventListener('focus', handleSync);
    return () => {
      active = false;
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, [adminUser?.token]);

  // Close three-dot menu on outside click or scroll
  useEffect(() => {
    if (!activeMenuId) return;
    const handleOutsideMouseDown = (e) => {
      if (e.target && typeof e.target.closest === 'function' && e.target.closest('[data-dots-menu]')) {
        return;
      }
      setActiveMenuId(null);
      setMenuPosition(null);
    };
    const handleScrollClose = () => {
      setActiveMenuId(null);
      setMenuPosition(null);
    };
    document.addEventListener('mousedown', handleOutsideMouseDown);
    window.addEventListener('scroll', handleScrollClose, true);
    return () => {
      document.removeEventListener('mousedown', handleOutsideMouseDown);
      window.removeEventListener('scroll', handleScrollClose, true);
    };
  }, [activeMenuId]);

  const services = useMemo(() => {
    if (!category) return [];
    const all = adminDataService.getServices();
    const slugLower = category.slug.toLowerCase();
    const nameLower = category.name.toLowerCase();
    return all.filter((svc) => {
      const sSlug = String(svc?.categorySlug || '').trim().toLowerCase();
      const sName = String(svc?.category || '').trim().toLowerCase();
      return sSlug === slugLower || sName === nameLower;
    });
  }, [category, refreshTick]);

  if (!category) {
    return <Navigate to="/admin/services" replace />;
  }

  const handleOpenAdd = () => {
    if (!isOwner) return;
    setEditingService(null);
    setFormState(EMPTY_SERVICE_FORM);
    setFormError('');
    setShowServiceModal(true);
  };

  const handleOpenEdit = (svc) => {
    if (!isOwner) return;
    setActiveMenuId(null);
    setMenuPosition(null);
    setEditingService(svc);
    const parsedDuration = parseDurationValue(svc.duration);
    setFormState({
      name: svc.name || '',
      priceAmount: parsePriceValue(svc.price),
      durationValue: parsedDuration.durationValue,
      durationUnit: parsedDuration.durationUnit
    });
    setFormError('');
    setShowServiceModal(true);
  };

  const handleCloseModal = () => {
    setShowServiceModal(false);
    setEditingService(null);
    setFormState(EMPTY_SERVICE_FORM);
    setFormError('');
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!isOwner) return;

    const name = formState.name.trim();
    const rawPriceStr = String(formState.priceAmount || '').trim();
    const rawDurationStr = String(formState.durationValue || '').trim();
    const durationUnit = formState.durationUnit === 'hr' ? 'hr' : 'min';

    const priceNum = Number(rawPriceStr);
    const durationNum = Number(rawDurationStr);

    if (!name || rawPriceStr === '' || Number.isNaN(priceNum) || priceNum < 0) {
      setFormError('Please enter a valid Service Name and non-negative Price.');
      return;
    }

    if (rawDurationStr === '' || Number.isNaN(durationNum) || durationNum <= 0) {
      setFormError('Please enter a valid positive Duration.');
      return;
    }

    const price = `₹${priceNum.toLocaleString('en-IN')}`;
    const duration = `${durationNum} ${durationUnit}`;

    setIsSaving(true);
    setFormError('');

    if (editingService) {
      let updated = null;
      if (adminUser?.token) {
        try {
          const resp = await fetch(`/api/admin/services/${encodeURIComponent(editingService.id)}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminUser.token}`
            },
            body: JSON.stringify({ name, price, duration })
          });
          if (resp.status === 403) {
            setFormError('Owner permission required to edit services.');
            setIsSaving(false);
            return;
          }
          if (resp.ok) {
            const data = await resp.json();
            updated = data.service || null;
          }
        } catch {
          // Local persistence fallback below
        }
      }
      adminDataService.updateService(editingService.id, updated || { name, price, duration });
    } else {
      const createdLocal = adminDataService.addService({
        categorySlug: category.slug,
        category: category.name,
        name,
        price,
        duration
      });

      if (adminUser?.token) {
        try {
          const resp = await fetch('/api/admin/services', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminUser.token}`
            },
            body: JSON.stringify(createdLocal)
          });
          if (resp.status === 403) {
            adminDataService.deleteService(createdLocal.id);
            setFormError('Owner permission required to add services.');
            setIsSaving(false);
            return;
          }
        } catch {
          // Local persistence already completed
        }
      }
    }

    setIsSaving(false);
    handleCloseModal();
    setRefreshTick((t) => t + 1);
  };

  const handleToggleMenu = (e, svcId) => {
    e.stopPropagation();
    if (activeMenuId === svcId) {
      setActiveMenuId(null);
      setMenuPosition(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuHeight = 84;
    const openUpward = rect.bottom + menuHeight + 8 > window.innerHeight;
    setActiveMenuId(svcId);
    setMenuPosition({
      top: openUpward ? Math.max(8, rect.top - menuHeight) : rect.bottom + 4,
      right: Math.max(12, window.innerWidth - rect.right)
    });
  };

  const handleConfirmDelete = async () => {
    if (!deletingService || !isOwner) return;
    const targetId = deletingService.id;
    setIsDeleting(true);

    if (adminUser?.token) {
      try {
        const resp = await fetch(`/api/admin/services/${encodeURIComponent(targetId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminUser.token}` }
        });
        if (resp.status === 403) {
          setIsDeleting(false);
          setDeletingService(null);
          return;
        }
      } catch {
        // Local deletion fallback below
      }
    }

    adminDataService.deleteService(targetId);
    setIsDeleting(false);
    setDeletingService(null);
    setRefreshTick((t) => t + 1);
  };

  const activeMenuService = activeMenuId
    ? services.find((s) => s.id === activeMenuId)
    : null;

  return (
    <div className="admin-page-view">
      {/* Page Heading with Arrow-Only Back Control */}
      <div className="admin-page-header" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Link
          to="/admin/services"
          className="admin-back-arrow-btn"
          aria-label="Back to Services Management"
          title="Back to Services Management"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
        </Link>
        <h1 className="admin-page-title" style={{ margin: 0 }}>
          {category.name}
        </h1>
      </div>

      {/* Service Records Card */}
      <section className="admin-panel-card" aria-label={`${category.name} Service Records`}>
        <div className="admin-service-records-header">
          <h2 className="admin-section-title" style={{ margin: 0 }}>
            Service Records
          </h2>
          {isOwner && (
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={handleOpenAdd}
            >
              + Add Service
            </button>
          )}
        </div>

        {services.length > 0 ? (
          <div className="admin-table-wrap">
            <table className="admin-table admin-service-records-table">
              <thead>
                <tr>
                  <th>Service Name</th>
                  <th>Price</th>
                  <th>Duration</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {services.map((svc) => (
                  <tr key={svc.id}>
                    <td>
                      <strong style={{ color: 'var(--admin-navy)' }}>{svc.name}</strong>
                    </td>
                    <td>{formatDisplayPrice(svc.price)}</td>
                    <td>{formatDisplayDuration(svc.duration)}</td>
                    <td style={{ textAlign: 'right' }}>
                      {isOwner ? (
                        <button
                          type="button"
                          className="admin-dots-menu-btn"
                          aria-label={`Actions for ${svc.name}`}
                          aria-expanded={activeMenuId === svc.id}
                          aria-haspopup="menu"
                          data-dots-menu="true"
                          onClick={(e) => handleToggleMenu(e, svc.id)}
                        >
                          ⋮
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-no-results">No services found in this category.</div>
        )}
      </section>

      {/* Three-Dot Dropdown Menu (Edit & Delete) */}
      {isOwner && activeMenuService && menuPosition && (
        <div
          className="admin-dots-dropdown-menu fixed-menu"
          role="menu"
          data-dots-menu="true"
          style={{
            top: `${menuPosition.top}px`,
            right: `${menuPosition.right}px`,
            zIndex: 1200
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            role="menuitem"
            className="admin-dots-menu-item"
            onClick={() => handleOpenEdit(activeMenuService)}
          >
            Edit
          </button>
          <button
            type="button"
            role="menuitem"
            className="admin-dots-menu-item danger"
            onClick={() => {
              setDeletingService(activeMenuService);
              setActiveMenuId(null);
              setMenuPosition(null);
            }}
          >
            Delete
          </button>
        </div>
      )}

      {/* Add / Edit Service Modal (3 Fields: Service Name, Price, Duration) */}
      {showServiceModal && (
        <div className="admin-modal-overlay" onClick={handleCloseModal}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">
                {editingService ? 'Edit Service' : 'Add Service'}
              </h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                aria-label="Close service form"
                onClick={handleCloseModal}
              >
                ✕
              </button>
            </div>

            <form className="admin-appointment-modal-form" onSubmit={handleSaveService}>
              <div className="admin-modal-body">
                {formError && (
                  <div className="admin-income-alert error" role="alert" style={{ margin: 0 }}>
                    {formError}
                  </div>
                )}

                <div className="admin-appointment-field">
                  <label className="admin-form-label" htmlFor="svc-form-name">
                    Service Name
                  </label>
                  <input
                    id="svc-form-name"
                    type="text"
                    className="admin-form-input"
                    placeholder="e.g. Bridal HD Makeup"
                    value={formState.name}
                    onChange={(e) => setFormState((f) => ({ ...f, name: e.target.value }))}
                    required
                  />
                </div>

                <div className="admin-appointment-field">
                  <label className="admin-form-label" htmlFor="svc-form-price">
                    Price
                  </label>
                  <div className="admin-service-price-wrap">
                    <span className="admin-service-price-prefix" aria-hidden="true">₹</span>
                    <input
                      id="svc-form-price"
                      type="number"
                      min="0"
                      step="any"
                      className="admin-form-input admin-service-price-input"
                      placeholder="0"
                      value={formState.priceAmount}
                      onChange={(e) => setFormState((f) => ({ ...f, priceAmount: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="admin-appointment-field">
                  <label className="admin-form-label" htmlFor="svc-form-duration">
                    Duration
                  </label>
                  <div className="admin-service-duration-row">
                    <input
                      id="svc-form-duration"
                      type="number"
                      min="1"
                      step="any"
                      className="admin-form-input"
                      placeholder="45"
                      value={formState.durationValue}
                      onChange={(e) => setFormState((f) => ({ ...f, durationValue: e.target.value }))}
                      required
                    />
                    <select
                      id="svc-form-duration-unit"
                      aria-label="Duration Unit"
                      className="admin-form-input admin-service-duration-unit"
                      value={formState.durationUnit}
                      onChange={(e) => setFormState((f) => ({ ...f, durationUnit: e.target.value }))}
                    >
                      <option value="min">Minutes (min)</option>
                      <option value="hr">Hours (hr)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={handleCloseModal}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingService && (
        <div className="admin-modal-overlay" onClick={() => setDeletingService(null)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Delete Service</h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                aria-label="Close delete confirmation"
                onClick={() => setDeletingService(null)}
              >
                ✕
              </button>
            </div>
            <div className="admin-modal-body">
              <p style={{ margin: 0, color: 'var(--admin-text-muted)', fontSize: '0.9rem' }}>
                Are you sure you want to permanently delete{' '}
                <strong style={{ color: 'var(--admin-text)' }}>{deletingService.name}</strong>?
                Existing historical invoices and appointments referencing this service will not be affected.
              </p>
            </div>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setDeletingService(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-danger"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
