import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { adminDataService, formatLocalDateYMD } from '../../services/adminDataService';
import { ALL_SERVICES } from '../../../data/servicesData';
import AdminCalendarPopup from '../../components/AdminCalendarPopup';

function getAppointmentSource(appt) {
  const rawSource = String(appt?.source || '').trim().toUpperCase();
  if (rawSource === 'MANUAL') return 'MANUAL';
  if (rawSource === 'ONLINE') return 'ONLINE';
  if (
    String(appt?.bookingRef || '').startsWith('RMM-MAN-') ||
    String(appt?.id || '').startsWith('apt_man_')
  ) {
    return 'MANUAL';
  }
  return 'ONLINE';
}

function formatStatusBadge(rawStatus) {
  const st = String(rawStatus || '').trim().toUpperCase();
  if (st === 'PENDING') return { label: 'Pending', className: 'warning' };
  if (st === 'WAITLISTED' || st === 'WAITLIST') return { label: 'Waitlisted', className: 'warning' };
  if (st === 'CONFIRMED') return { label: 'Confirmed', className: 'success' };
  if (st === 'COMPLETED') return { label: 'Completed', className: 'info' };
  if (st === 'IN_SERVICE' || st === 'IN SERVICE') return { label: 'In Service', className: 'info' };
  if (st === 'REJECTED') return { label: 'Rejected', className: 'danger' };
  if (st === 'CANCELLED') return { label: 'Cancelled', className: 'danger' };
  return { label: rawStatus || 'Unknown', className: 'info' };
}

function buildLocalWhatsAppFallback(appt, nextStatus, reason = '') {
  const rawDigits = String(appt?.customerPhone || '').replace(/\D/g, '');
  const waPhone = rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
  const name = appt?.customerName || 'Customer';
  const ref = appt?.bookingRef || appt?.id || '';
  const svc = appt?.serviceName || 'your requested service';
  const dateStr = appt?.date || '';
  const timeStr = appt?.time || '';

  let message = '';
  if (nextStatus === 'CONFIRMED') {
    message = `Hello ${name}, your appointment (${ref}) at Riha Mirror Magic for ${svc} on ${dateStr} at ${timeStr} is CONFIRMED. We look forward to seeing you!`;
  } else if (nextStatus === 'REJECTED') {
    const suffix = reason ? ` Reason: ${reason}` : '';
    message = `Hello ${name}, your appointment request (${ref}) at Riha Mirror Magic for ${svc} on ${dateStr} at ${timeStr} could not be confirmed.${suffix}`;
  } else if (nextStatus === 'WAITLISTED') {
    message = `Hello ${name}, your appointment request (${ref}) at Riha Mirror Magic for ${svc} on ${dateStr} at ${timeStr} is currently WAITLISTED. We will update you as soon as a slot opens.`;
  }

  return {
    phone: waPhone,
    message,
    waUrl: waPhone ? `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}` : '',
    mode: 'queued',
    sent: false
  };
}

const EMPTY_FORM = () => ({
  customerName: '',
  customerPhone: '',
  serviceName: ALL_SERVICES[0]?.name || '',
  date: formatLocalDateYMD(),
  time: '10:00 AM',
  notes: ''
});

export default function AdminAppointments() {
  const { adminUser } = useAdminAuth();
  const [refreshTick, setRefreshTick] = useState(0);
  const [sourceFilter, setSourceFilter] = useState('ALL'); // 'ALL' | 'MANUAL' | 'ONLINE'
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'CONFIRMED'

  // Selected notification for details modal & decision feedback
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [rejectionNote, setRejectionNote] = useState('');
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [decisionBanner, setDecisionBanner] = useState(null);

  // Add Appointment modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState(EMPTY_FORM);
  const [showAddCalendar, setShowAddCalendar] = useState(false);
  const [addError, setAddError] = useState('');

  // Three-dot menu & Edit / Delete modals
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState(null);
  const [editingAppt, setEditingAppt] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [showEditCalendar, setShowEditCalendar] = useState(false);
  const [editError, setEditError] = useState('');
  const [deletingAppt, setDeletingAppt] = useState(null);

  // Synchronise appointments with backend database across mobile & desktop Admin sessions
  const syncFromBackend = useCallback(async () => {
    if (!adminUser?.token) return;
    try {
      const resp = await fetch('/api/admin/appointments', {
        headers: { Authorization: `Bearer ${adminUser.token}` }
      });
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data.appointments)) {
          adminDataService.setAppointments(data.appointments);
          setRefreshTick((t) => t + 1);
        }
      }
    } catch {
      // Offline / client-only fallback continues using localStorage seamlessly
    }
  }, [adminUser?.token]);

  useEffect(() => {
    syncFromBackend();
    const intervalId = setInterval(syncFromBackend, 8000);
    const handleSync = () => {
      syncFromBackend();
      setRefreshTick((t) => t + 1);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromBackend();
      }
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('focus', handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('focus', handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [syncFromBackend]);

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

  const allAppointments = useMemo(() => {
    const list = adminDataService.getAppointments();
    return Array.isArray(list) ? list : [];
  }, [refreshTick]);

  const sourceFilteredAppointments = useMemo(() => {
    if (sourceFilter === 'MANUAL') {
      return allAppointments.filter((a) => getAppointmentSource(a) === 'MANUAL');
    }
    if (sourceFilter === 'ONLINE') {
      return allAppointments.filter((a) => getAppointmentSource(a) === 'ONLINE');
    }
    return allAppointments;
  }, [allAppointments, sourceFilter]);

  // Summary counts update dynamically according to the selected source switch
  const summaryCounts = useMemo(() => {
    const total = sourceFilteredAppointments.length;
    const pending = sourceFilteredAppointments.filter(
      (a) =>
        getAppointmentSource(a) === 'ONLINE' &&
        String(a.status || '').trim().toUpperCase() === 'PENDING'
    ).length;
    const confirmed = sourceFilteredAppointments.filter(
      (a) => String(a.status || '').trim().toUpperCase() === 'CONFIRMED'
    ).length;
    return { total, pending, confirmed };
  }, [sourceFilteredAppointments]);

  // Notifications area composes source switch + summary card filter without conflict
  const displayedAppointments = useMemo(() => {
    if (statusFilter === 'PENDING') {
      return sourceFilteredAppointments.filter(
        (a) =>
          getAppointmentSource(a) === 'ONLINE' &&
          String(a.status || '').trim().toUpperCase() === 'PENDING'
      );
    }
    if (statusFilter === 'CONFIRMED') {
      return sourceFilteredAppointments.filter(
        (a) => String(a.status || '').trim().toUpperCase() === 'CONFIRMED'
      );
    }
    return sourceFilteredAppointments;
  }, [sourceFilteredAppointments, statusFilter]);

  const handleOpenAddModal = () => {
    setAddForm(EMPTY_FORM());
    setAddError('');
    setShowAddCalendar(false);
    setShowAddModal(true);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const customerName = addForm.customerName.trim();
    const customerPhone = addForm.customerPhone.trim();
    const serviceName = addForm.serviceName.trim();
    const date = addForm.date.trim();
    const time = addForm.time.trim();

    if (!customerName || !customerPhone || !serviceName || !date || !time) {
      setAddError('Please fill in Customer Name, Phone Number, Service, Date, and Time.');
      return;
    }

    const matchedService = ALL_SERVICES.find((s) => s.name === serviceName);
    const created = adminDataService.addManualAppointment({
      customerName,
      customerPhone,
      serviceId: matchedService?.id || '',
      serviceName,
      servicePrice: matchedService?.price || '',
      serviceDuration: matchedService?.duration || '',
      date,
      time,
      notes: addForm.notes.trim()
    });

    if (adminUser?.token) {
      try {
        await fetch('/api/admin/appointments', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminUser.token}`
          },
          body: JSON.stringify(created)
        });
      } catch {
        // Local persistence already completed
      }
    }

    setShowAddModal(false);
    setShowAddCalendar(false);
    setAddError('');
    setRefreshTick((t) => t + 1);
  };

  const handleToggleMenu = (e, apptId) => {
    e.stopPropagation();
    if (activeMenuId === apptId) {
      setActiveMenuId(null);
      setMenuPosition(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuHeight = 84;
    const openUpward = rect.bottom + menuHeight + 8 > window.innerHeight;
    setActiveMenuId(apptId);
    setMenuPosition({
      top: openUpward ? Math.max(8, rect.top - menuHeight) : rect.bottom + 4,
      right: Math.max(12, window.innerWidth - rect.right)
    });
  };

  const handleOpenEdit = (appt) => {
    setActiveMenuId(null);
    setMenuPosition(null);
    setSelectedAppt(null);
    setEditingAppt(appt);
    setEditForm({
      customerName: appt.customerName || '',
      customerPhone: appt.customerPhone || '',
      serviceName: appt.serviceName || '',
      date: appt.date || formatLocalDateYMD(),
      time: appt.time || '',
      notes: appt.notes || ''
    });
    setEditError('');
    setShowEditCalendar(false);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingAppt) return;
    const customerName = editForm.customerName.trim();
    const customerPhone = editForm.customerPhone.trim();
    const serviceName = editForm.serviceName.trim();
    const date = editForm.date.trim();
    const time = editForm.time.trim();

    if (!customerName || !customerPhone || !serviceName || !date || !time) {
      setEditError('Please fill in Customer Name, Phone Number, Service, Date, and Time.');
      return;
    }

    const matchedService = ALL_SERVICES.find((s) => s.name === serviceName);
    const updates = {
      customerName,
      customerPhone,
      serviceId: matchedService?.id || editingAppt.serviceId || '',
      serviceName,
      servicePrice: matchedService?.price || editingAppt.servicePrice || '',
      serviceDuration: matchedService?.duration || editingAppt.serviceDuration || '',
      date,
      time,
      notes: editForm.notes.trim()
    };
    adminDataService.updateAppointment(editingAppt.id, updates);

    if (adminUser?.token) {
      try {
        await fetch(`/api/admin/appointments/${encodeURIComponent(editingAppt.id)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminUser.token}`
          },
          body: JSON.stringify(updates)
        });
      } catch {
        // Local persistence already completed
      }
    }

    setEditingAppt(null);
    setShowEditCalendar(false);
    setEditError('');
    setRefreshTick((t) => t + 1);
  };

  const handleConfirmDelete = async () => {
    if (!deletingAppt) return;
    const targetId = deletingAppt.id;
    adminDataService.deleteAppointment(targetId);

    if (adminUser?.token) {
      try {
        await fetch(`/api/admin/appointments/${encodeURIComponent(targetId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminUser.token}` }
        });
      } catch {
        // Local deletion already completed
      }
    }

    if (selectedAppt?.id === targetId) {
      setSelectedAppt(null);
    }
    setDeletingAppt(null);
    setRefreshTick((t) => t + 1);
  };

  const handleOnlineDecision = async (appt, action) => {
    if (!appt) return;
    const actionLower = String(action || '').toLowerCase();
    const statusMap = {
      accept: 'CONFIRMED',
      reject: 'REJECTED',
      waitlist: 'WAITLISTED',
      complete: 'COMPLETED'
    };
    const nextStatus = statusMap[actionLower] || String(action).toUpperCase();
    const reasonText = actionLower === 'reject' ? rejectionNote.trim() : '';

    setDecisionLoading(true);
    setDecisionBanner(null);

    let updatedAppt = null;
    let whatsappInfo = null;

    if (adminUser?.token) {
      try {
        const bodyPayload =
          actionLower === 'complete'
            ? { status: 'COMPLETED' }
            : { action: actionLower, rejectionReason: reasonText };
        const resp = await fetch(`/api/admin/appointments/${encodeURIComponent(appt.id)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminUser.token}`
          },
          body: JSON.stringify(bodyPayload)
        });
        if (resp.ok) {
          const data = await resp.json();
          updatedAppt = data.appointment || null;
          whatsappInfo = data.whatsapp || null;
        }
      } catch {
        // Fallback to local update below
      }
    }

    if (updatedAppt) {
      adminDataService.updateAppointment(appt.id, updatedAppt);
    } else {
      updatedAppt = adminDataService.updateAppointment(appt.id, {
        status: nextStatus,
        ...(actionLower === 'reject' ? { rejectionReason: reasonText || 'Slot not available.' } : { rejectionReason: null })
      });
    }

    if (!whatsappInfo && (actionLower === 'accept' || actionLower === 'reject' || actionLower === 'waitlist')) {
      whatsappInfo = buildLocalWhatsAppFallback(updatedAppt || appt, nextStatus, reasonText);
    }

    setDecisionLoading(false);
    setRefreshTick((t) => t + 1);
    if (updatedAppt) {
      setSelectedAppt(updatedAppt);
    }
    if (whatsappInfo) {
      setDecisionBanner({
        status: nextStatus,
        whatsapp: whatsappInfo
      });
    }
  };

  const activeMenuAppt = activeMenuId
    ? displayedAppointments.find((a) => a.id === activeMenuId)
    : null;

  const showAddButton = sourceFilter === 'ALL' || sourceFilter === 'MANUAL';

  return (
    <div className="admin-appointments-shell">
      {/* Fixed Top Region: Header + 3 Summary Cards + 3 Switches */}
      <div className="admin-appointments-fixed-top">
        <div className="admin-appointments-header-row">
          <h1 className="admin-page-title" style={{ margin: 0 }}>
            Customers &amp; Appointments
          </h1>

          {showAddButton && (
            <button
              type="button"
              className="admin-btn admin-btn-primary admin-appointments-add-btn"
              onClick={handleOpenAddModal}
            >
              + Add Appointment
            </button>
          )}
        </div>

        {/* Exactly Three Clickable Summary Cards */}
        <section className="admin-appointments-summary-grid" aria-label="Appointments Summary">
          <button
            type="button"
            className={`admin-panel-card admin-staff-stat-card admin-appointments-stat-btn${
              statusFilter === 'ALL' ? ' active' : ''
            }`}
            aria-pressed={statusFilter === 'ALL'}
            onClick={() => setStatusFilter('ALL')}
          >
            <span className="admin-staff-stat-label">Total Appointments</span>
            <strong className="admin-staff-stat-value">{summaryCounts.total}</strong>
          </button>

          <button
            type="button"
            className={`admin-panel-card admin-staff-stat-card admin-appointments-stat-btn${
              statusFilter === 'PENDING' ? ' active warning' : ''
            }`}
            aria-pressed={statusFilter === 'PENDING'}
            onClick={() => setStatusFilter((prev) => (prev === 'PENDING' ? 'ALL' : 'PENDING'))}
          >
            <span className="admin-staff-stat-label">Pending</span>
            <strong className="admin-staff-stat-value warning">{summaryCounts.pending}</strong>
          </button>

          <button
            type="button"
            className={`admin-panel-card admin-staff-stat-card admin-appointments-stat-btn${
              statusFilter === 'CONFIRMED' ? ' active success' : ''
            }`}
            aria-pressed={statusFilter === 'CONFIRMED'}
            onClick={() => setStatusFilter((prev) => (prev === 'CONFIRMED' ? 'ALL' : 'CONFIRMED'))}
          >
            <span className="admin-staff-stat-label">Confirmed</span>
            <strong className="admin-staff-stat-value success">{summaryCounts.confirmed}</strong>
          </button>
        </section>

        {/* Three Switches Directly Below Summary */}
        <div className="admin-appointments-switch-bar">
          <div className="admin-workspace-switch" role="tablist" aria-label="Appointment Source Filter">
            <button
              type="button"
              role="tab"
              aria-selected={sourceFilter === 'ALL'}
              className={`admin-workspace-switch-btn${sourceFilter === 'ALL' ? ' active' : ''}`}
              onClick={() => setSourceFilter('ALL')}
            >
              All
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceFilter === 'MANUAL'}
              className={`admin-workspace-switch-btn${sourceFilter === 'MANUAL' ? ' active' : ''}`}
              onClick={() => setSourceFilter('MANUAL')}
            >
              Manual
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceFilter === 'ONLINE'}
              className={`admin-workspace-switch-btn${sourceFilter === 'ONLINE' ? ' active' : ''}`}
              onClick={() => setSourceFilter('ONLINE')}
            >
              Online
            </button>
          </div>
        </div>
      </div>

      {/* Vertically Scrollable Appointment Notifications Area */}
      <section className="admin-panel-card admin-appointments-notifications-panel" aria-label="Appointment Notifications">
        <div className="admin-appointments-notifications-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <h2 className="admin-section-title" style={{ margin: 0 }}>
              Appointment Notifications
            </h2>
            {statusFilter !== 'ALL' && (
              <span className="admin-badge warning">
                {statusFilter === 'PENDING' ? 'Pending Only' : 'Confirmed Only'}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {(statusFilter !== 'ALL' || sourceFilter !== 'ALL') && (
              <button
                type="button"
                className="admin-btn admin-btn-secondary admin-appointments-reset-btn"
                onClick={() => {
                  setSourceFilter('ALL');
                  setStatusFilter('ALL');
                }}
              >
                Show All
              </button>
            )}
            <span className="admin-badge info">{displayedAppointments.length}</span>
          </div>
        </div>

        <div className="admin-appointments-notifications-scroll">
          {displayedAppointments.length > 0 ? (
            <div className="admin-appointments-notif-list">
              {displayedAppointments.map((appt) => {
                const source = getAppointmentSource(appt);
                const statusInfo = formatStatusBadge(appt.status);
                return (
                  <div
                    key={appt.id}
                    className="admin-appointment-notif-item"
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedAppt(appt);
                      setRejectionNote('');
                      setDecisionBanner(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedAppt(appt);
                        setRejectionNote('');
                        setDecisionBanner(null);
                      }
                    }}
                  >
                    <div className="admin-appointment-notif-main">
                      <div className="admin-appointment-notif-top">
                        <strong className="admin-appointment-notif-name">
                          {appt.customerName || 'Customer'}
                        </strong>
                        <span
                          className={`admin-appointment-source-pill ${source === 'MANUAL' ? 'manual' : 'online'}`}
                        >
                          {source === 'MANUAL' ? 'Manual' : 'Online'}
                        </span>
                      </div>
                      <div className="admin-appointment-notif-meta">
                        <span>{appt.serviceName || 'Service'}</span>
                        <span>•</span>
                        <span>{appt.date}</span>
                        {appt.time && (
                          <>
                            <span>•</span>
                            <span>{appt.time}</span>
                          </>
                        )}
                        {appt.customerPhone && (
                          <>
                            <span>•</span>
                            <span>{appt.customerPhone}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="admin-appointment-notif-right">
                      <span className={`admin-badge ${statusInfo.className}`}>
                        {statusInfo.label}
                      </span>
                      <button
                        type="button"
                        className="admin-dots-menu-btn"
                        aria-label={`Actions for ${appt.customerName || 'appointment'}`}
                        aria-expanded={activeMenuId === appt.id}
                        aria-haspopup="menu"
                        data-dots-menu="true"
                        onClick={(e) => handleToggleMenu(e, appt.id)}
                      >
                        ⋮
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="admin-no-results" style={{ padding: '2rem 1rem' }}>
              No appointments found for this filter.
            </div>
          )}
        </div>
      </section>

      {/* Fixed-position Three-dot Dropdown Menu */}
      {activeMenuAppt && menuPosition && (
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
            onClick={() => handleOpenEdit(activeMenuAppt)}
          >
            Edit
          </button>
          <button
            type="button"
            role="menuitem"
            className="admin-dots-menu-item danger"
            onClick={() => {
              setDeletingAppt(activeMenuAppt);
              setActiveMenuId(null);
              setMenuPosition(null);
            }}
          >
            Delete
          </button>
        </div>
      )}

      {/* Appointment Details Modal */}
      {selectedAppt && (
        <div className="admin-modal-overlay" onClick={() => setSelectedAppt(null)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h3 className="admin-modal-title" style={{ margin: 0 }}>
                  Appointment Details
                </h3>
                <span
                  className={`admin-appointment-source-pill ${
                    getAppointmentSource(selectedAppt) === 'MANUAL' ? 'manual' : 'online'
                  }`}
                >
                  {getAppointmentSource(selectedAppt) === 'MANUAL' ? 'Manual' : 'Online'}
                </span>
                <span className={`admin-badge ${formatStatusBadge(selectedAppt.status).className}`}>
                  {formatStatusBadge(selectedAppt.status).label}
                </span>
              </div>
              <button
                type="button"
                className="admin-modal-close-btn"
                aria-label="Close appointment details"
                onClick={() => setSelectedAppt(null)}
              >
                ✕
              </button>
            </div>

            <div className="admin-modal-body">
              <div className="admin-appointment-details-grid" style={{ marginBottom: 0 }}>
              <div className="admin-appointment-detail-cell">
                <span className="admin-appointment-detail-label">Customer Name</span>
                <span className="admin-appointment-detail-value">{selectedAppt.customerName || '—'}</span>
              </div>
              <div className="admin-appointment-detail-cell">
                <span className="admin-appointment-detail-label">Phone Number</span>
                <span className="admin-appointment-detail-value">{selectedAppt.customerPhone || '—'}</span>
              </div>
              <div className="admin-appointment-detail-cell">
                <span className="admin-appointment-detail-label">Booking Reference</span>
                <span className="admin-appointment-detail-value">{selectedAppt.bookingRef || selectedAppt.id}</span>
              </div>
              <div className="admin-appointment-detail-cell">
                <span className="admin-appointment-detail-label">Service</span>
                <span className="admin-appointment-detail-value">{selectedAppt.serviceName || '—'}</span>
              </div>
              <div className="admin-appointment-detail-cell">
                <span className="admin-appointment-detail-label">Date &amp; Time</span>
                <span className="admin-appointment-detail-value">
                  {selectedAppt.date || '—'} {selectedAppt.time ? `at ${selectedAppt.time}` : ''}
                </span>
              </div>
              {selectedAppt.customerEmail && (
                <div className="admin-appointment-detail-cell">
                  <span className="admin-appointment-detail-label">Email</span>
                  <span className="admin-appointment-detail-value">{selectedAppt.customerEmail}</span>
                </div>
              )}
              {(selectedAppt.servicePrice || selectedAppt.serviceDuration) && (
                <div className="admin-appointment-detail-cell">
                  <span className="admin-appointment-detail-label">Service Info</span>
                  <span className="admin-appointment-detail-value">
                    {[selectedAppt.servicePrice, selectedAppt.serviceDuration].filter(Boolean).join(' · ')}
                  </span>
                </div>
              )}
              <div className="admin-appointment-detail-cell full">
                <span className="admin-appointment-detail-label">Notes</span>
                <span className="admin-appointment-detail-value">{selectedAppt.notes || 'No notes provided.'}</span>
              </div>
              {selectedAppt.rejectionReason && (
                <div className="admin-appointment-detail-cell full">
                  <span className="admin-appointment-detail-label">Rejection Reason</span>
                  <span className="admin-appointment-detail-value">{selectedAppt.rejectionReason}</span>
                </div>
              )}
              </div>

              {decisionBanner && (
                <div className="admin-income-alert success" role="status" style={{ margin: 0 }}>
                  <div>
                    Status updated to <strong>{formatStatusBadge(decisionBanner.status).label}</strong>.{' '}
                    {decisionBanner.whatsapp?.sent
                      ? 'WhatsApp update sent to customer via backend integration.'
                      : 'WhatsApp update prepared for customer.'}
                    {decisionBanner.whatsapp?.waUrl && !decisionBanner.whatsapp?.sent && (
                      <>
                        {' '}
                        <a
                          href={decisionBanner.whatsapp.waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontWeight: 600, textDecoration: 'underline', color: 'inherit' }}
                        >
                          Send via WhatsApp
                        </a>
                      </>
                    )}
                  </div>
                </div>
              )}

              {getAppointmentSource(selectedAppt) === 'ONLINE' &&
                (String(selectedAppt.status || '').toUpperCase() === 'PENDING' ||
                  String(selectedAppt.status || '').toUpperCase() === 'WAITLISTED') && (
                  <div>
                    <label className="admin-form-label" htmlFor="apt-rejection-note">
                      Rejection Reason (Optional)
                    </label>
                    <input
                      id="apt-rejection-note"
                      type="text"
                      className="admin-form-input"
                      placeholder="Reason if rejecting this request..."
                      value={rejectionNote}
                      onChange={(e) => setRejectionNote(e.target.value)}
                    />
                  </div>
                )}
            </div>

            <div className="admin-modal-footer" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {getAppointmentSource(selectedAppt) === 'ONLINE' &&
                  (String(selectedAppt.status || '').toUpperCase() === 'PENDING' ||
                    String(selectedAppt.status || '').toUpperCase() === 'WAITLISTED') && (
                    <>
                      <button
                        type="button"
                        className="admin-btn admin-btn-primary"
                        disabled={decisionLoading}
                        onClick={() => handleOnlineDecision(selectedAppt, 'accept')}
                      >
                        Accept
                      </button>
                      {String(selectedAppt.status || '').toUpperCase() === 'PENDING' && (
                        <button
                          type="button"
                          className="admin-btn admin-btn-secondary"
                          disabled={decisionLoading}
                          onClick={() => handleOnlineDecision(selectedAppt, 'waitlist')}
                        >
                          Waitlist
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-btn admin-btn-danger-outline"
                        disabled={decisionLoading}
                        onClick={() => handleOnlineDecision(selectedAppt, 'reject')}
                      >
                        Reject
                      </button>
                    </>
                  )}
                {(String(selectedAppt.status || '').toUpperCase() === 'CONFIRMED' ||
                  String(selectedAppt.status || '').toUpperCase() === 'IN_SERVICE') && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    disabled={decisionLoading}
                    onClick={() => handleOnlineDecision(selectedAppt, 'complete')}
                  >
                    Mark Completed
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => handleOpenEdit(selectedAppt)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger-outline"
                  onClick={() => setDeletingAppt(selectedAppt)}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Appointment Modal (All & Manual views, 6 fields, 3 per row on desktop) */}
      {showAddModal && (
        <div className="admin-modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="admin-modal-card admin-appointment-form-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Add Appointment</h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                aria-label="Close Add Appointment"
                onClick={() => setShowAddModal(false)}
              >
                ✕
              </button>
            </div>

            <form className="admin-appointment-modal-form" onSubmit={handleAddSubmit}>
              <div className="admin-modal-body">
                {addError && (
                  <div className="admin-income-alert error" role="alert" style={{ margin: 0 }}>
                    {addError}
                  </div>
                )}

                <div className="admin-appointment-three-col-grid">
                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="add-apt-name">
                      Customer Name
                    </label>
                    <input
                      id="add-apt-name"
                      type="text"
                      className="admin-form-input"
                      placeholder="Customer full name"
                      value={addForm.customerName}
                      onChange={(e) => setAddForm((f) => ({ ...f, customerName: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="add-apt-phone">
                      Phone Number
                    </label>
                    <input
                      id="add-apt-phone"
                      type="tel"
                      className="admin-form-input"
                      placeholder="+91 98765 43210"
                      value={addForm.customerPhone}
                      onChange={(e) => setAddForm((f) => ({ ...f, customerPhone: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="add-apt-service">
                      Service
                    </label>
                    <select
                      id="add-apt-service"
                      className="admin-form-input"
                      value={addForm.serviceName}
                      onChange={(e) => setAddForm((f) => ({ ...f, serviceName: e.target.value }))}
                      required
                    >
                      {ALL_SERVICES.map((svc) => (
                        <option key={svc.id} value={svc.name}>
                          {svc.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="admin-appointment-field" style={{ position: 'relative' }}>
                    <label className="admin-form-label" htmlFor="add-apt-date">
                      Appointment Date
                    </label>
                    <div className="admin-search-input-box">
                      <input
                        id="add-apt-date"
                        type="text"
                        readOnly
                        className="admin-form-input admin-date-picker-trigger"
                        placeholder="YYYY-MM-DD"
                        value={addForm.date}
                        onClick={() => setShowAddCalendar((p) => !p)}
                        required
                      />
                      <button
                        type="button"
                        className="admin-calendar-icon-btn"
                        aria-label="Open calendar"
                        onClick={() => setShowAddCalendar((p) => !p)}
                      >
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                          <line x1="16" y1="2" x2="16" y2="6"></line>
                          <line x1="8" y1="2" x2="8" y2="6"></line>
                          <line x1="3" y1="10" x2="21" y2="10"></line>
                        </svg>
                      </button>
                      {showAddCalendar && (
                        <AdminCalendarPopup
                          selectedDate={addForm.date}
                          onSelectDate={(d) => {
                            setAddForm((f) => ({ ...f, date: d }));
                            setShowAddCalendar(false);
                          }}
                          onClear={() => {
                            setAddForm((f) => ({ ...f, date: '' }));
                            setShowAddCalendar(false);
                          }}
                          onClose={() => setShowAddCalendar(false)}
                        />
                      )}
                    </div>
                  </div>

                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="add-apt-time">
                      Appointment Time
                    </label>
                    <input
                      id="add-apt-time"
                      type="text"
                      className="admin-form-input"
                      placeholder="10:00 AM"
                      value={addForm.time}
                      onChange={(e) => setAddForm((f) => ({ ...f, time: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="add-apt-notes">
                      Notes
                    </label>
                    <input
                      id="add-apt-notes"
                      type="text"
                      className="admin-form-input"
                      placeholder="Optional notes..."
                      value={addForm.notes}
                      onChange={(e) => setAddForm((f) => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary">
                  Save Appointment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Appointment Modal */}
      {editingAppt && (
        <div className="admin-modal-overlay" onClick={() => setEditingAppt(null)}>
          <div className="admin-modal-card admin-appointment-form-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Edit Appointment</h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                aria-label="Close Edit Appointment"
                onClick={() => setEditingAppt(null)}
              >
                ✕
              </button>
            </div>

            <form className="admin-appointment-modal-form" onSubmit={handleEditSubmit}>
              <div className="admin-modal-body">
                {editError && (
                  <div className="admin-income-alert error" role="alert" style={{ margin: 0 }}>
                    {editError}
                  </div>
                )}

                <div className="admin-appointment-three-col-grid">
                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="edit-apt-name">
                      Customer Name
                    </label>
                    <input
                      id="edit-apt-name"
                      type="text"
                      className="admin-form-input"
                      value={editForm.customerName}
                      onChange={(e) => setEditForm((f) => ({ ...f, customerName: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="edit-apt-phone">
                      Phone Number
                    </label>
                    <input
                      id="edit-apt-phone"
                      type="tel"
                      className="admin-form-input"
                      value={editForm.customerPhone}
                      onChange={(e) => setEditForm((f) => ({ ...f, customerPhone: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="edit-apt-service">
                      Service
                    </label>
                    <select
                      id="edit-apt-service"
                      className="admin-form-input"
                      value={editForm.serviceName}
                      onChange={(e) => setEditForm((f) => ({ ...f, serviceName: e.target.value }))}
                      required
                    >
                      {editForm.serviceName &&
                        !ALL_SERVICES.some((s) => s.name === editForm.serviceName) && (
                          <option value={editForm.serviceName}>{editForm.serviceName}</option>
                        )}
                      {ALL_SERVICES.map((svc) => (
                        <option key={svc.id} value={svc.name}>
                          {svc.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="admin-appointment-field" style={{ position: 'relative' }}>
                    <label className="admin-form-label" htmlFor="edit-apt-date">
                      Appointment Date
                    </label>
                    <div className="admin-search-input-box">
                      <input
                        id="edit-apt-date"
                        type="text"
                        readOnly
                        className="admin-form-input admin-date-picker-trigger"
                        placeholder="YYYY-MM-DD"
                        value={editForm.date}
                        onClick={() => setShowEditCalendar((p) => !p)}
                        required
                      />
                      <button
                        type="button"
                        className="admin-calendar-icon-btn"
                        aria-label="Open calendar"
                        onClick={() => setShowEditCalendar((p) => !p)}
                      >
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                          <line x1="16" y1="2" x2="16" y2="6"></line>
                          <line x1="8" y1="2" x2="8" y2="6"></line>
                          <line x1="3" y1="10" x2="21" y2="10"></line>
                        </svg>
                      </button>
                      {showEditCalendar && (
                        <AdminCalendarPopup
                          selectedDate={editForm.date}
                          onSelectDate={(d) => {
                            setEditForm((f) => ({ ...f, date: d }));
                            setShowEditCalendar(false);
                          }}
                          onClear={() => {
                            setEditForm((f) => ({ ...f, date: '' }));
                            setShowEditCalendar(false);
                          }}
                          onClose={() => setShowEditCalendar(false)}
                        />
                      )}
                    </div>
                  </div>

                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="edit-apt-time">
                      Appointment Time
                    </label>
                    <input
                      id="edit-apt-time"
                      type="text"
                      className="admin-form-input"
                      value={editForm.time}
                      onChange={(e) => setEditForm((f) => ({ ...f, time: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="edit-apt-notes">
                      Notes
                    </label>
                    <input
                      id="edit-apt-notes"
                      type="text"
                      className="admin-form-input"
                      value={editForm.notes}
                      onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setEditingAppt(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingAppt && (
        <div className="admin-modal-overlay" onClick={() => setDeletingAppt(null)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">Delete Appointment</h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                aria-label="Close delete confirmation"
                onClick={() => setDeletingAppt(null)}
              >
                ✕
              </button>
            </div>
            <div className="admin-modal-body">
              <p style={{ margin: 0, color: 'var(--admin-text-muted)', fontSize: '0.9rem' }}>
                Are you sure you want to delete the appointment for{' '}
                <strong style={{ color: 'var(--admin-text)' }}>
                  {deletingAppt.customerName || 'this customer'}
                </strong>{' '}
                ({deletingAppt.serviceName})?
              </p>
            </div>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setDeletingAppt(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-danger"
                onClick={handleConfirmDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
