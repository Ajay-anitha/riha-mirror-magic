import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';

const PERMISSION_OPTIONS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'billing', label: 'Billing & Invoices' },
  { key: 'appointments', label: 'Appointments' },
  { key: 'staffDetails', label: 'Staff Details' },
  { key: 'servicesView', label: 'Services View' }
];

const DEFAULT_STAFF_PERMISSIONS = {
  dashboard: true,
  billing: true,
  appointments: true,
  staffDetails: true,
  servicesView: true
};

function normalizePermissions(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_STAFF_PERMISSIONS };
  return {
    dashboard: raw.dashboard !== false,
    billing: raw.billing !== false,
    appointments: raw.appointments !== false,
    staffDetails: raw.staffDetails !== false,
    servicesView: raw.servicesView !== false
  };
}

export default function AdminAccountUsers() {
  const { adminUser, updateAdminUser } = useAdminAuth();
  const [activeTab, setActiveTab] = useState('account'); // 'account' | 'users'

  // 1. Owner Profile state
  const [savedProfile, setSavedProfile] = useState({
    name: adminUser?.name || 'Salon Owner',
    phone: adminUser?.phone || '',
    email: adminUser?.email || 'admin@rihamirrormagic.com'
  });
  const [profileForm, setProfileForm] = useState(savedProfile);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);

  // 2. Change Password state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState(null);

  // 3. Staff Login Accounts & Permissions state
  const [staffAccounts, setStaffAccounts] = useState([]);
  const [usersFeedback, setUsersFeedback] = useState(null);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [staffForm, setStaffForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    status: 'ACTIVE',
    permissions: { ...DEFAULT_STAFF_PERMISSIONS }
  });
  const [staffModalError, setStaffModalError] = useState('');
  const [staffSaving, setStaffSaving] = useState(false);

  const loadAccountData = useCallback(async () => {
    if (!adminUser?.token) return;
    try {
      const resp = await fetch('/api/admin/settings/accounts', {
        headers: { Authorization: `Bearer ${adminUser.token}` }
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.ownerAccount) {
          const nextOwner = {
            name: data.ownerAccount.name || 'Salon Owner',
            phone: data.ownerAccount.phone || '',
            email: data.ownerAccount.email || 'admin@rihamirrormagic.com'
          };
          setSavedProfile(nextOwner);
          setProfileForm(nextOwner);
        }
        if (Array.isArray(data.staffAccounts)) {
          setStaffAccounts(data.staffAccounts);
        }
      }
    } catch {
      // Keep existing state
    }
  }, [adminUser?.token]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const isProfileDirty =
    profileForm.name !== savedProfile.name ||
    profileForm.phone !== savedProfile.phone ||
    profileForm.email !== savedProfile.email;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const name = profileForm.name.trim();
    const phone = profileForm.phone.trim();
    const email = profileForm.email.trim().toLowerCase();

    if (!name || !email) {
      setProfileFeedback({ type: 'error', text: 'Owner Name and Email Address are required.' });
      return;
    }

    if (!adminUser?.token) {
      setProfileFeedback({ type: 'error', text: 'Active Owner session required to save profile.' });
      return;
    }

    setProfileSaving(true);
    setProfileFeedback(null);

    try {
      const resp = await fetch('/api/admin/settings/accounts/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminUser.token}`
        },
        body: JSON.stringify({ name, phone, email })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setProfileFeedback({ type: 'error', text: data.error || 'Failed to update Owner profile.' });
        setProfileSaving(false);
        return;
      }
      const updated = {
        name: data.ownerAccount?.name || name,
        phone: data.ownerAccount?.phone || phone,
        email: data.ownerAccount?.email || email
      };
      setSavedProfile(updated);
      setProfileForm(updated);
      updateAdminUser(updated);
      setProfileFeedback({ type: 'success', text: data.message || 'Owner profile updated.' });
    } catch {
      setProfileFeedback({ type: 'error', text: 'Unable to reach server to save profile.' });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleCancelProfile = () => {
    setProfileForm(savedProfile);
    setProfileFeedback(null);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        text: 'Current Password, New Password, and Confirm New Password are required.'
      });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordFeedback({
        type: 'error',
        text: 'New Password must be at least 6 characters long.'
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        text: 'New Password and Confirm New Password do not match.'
      });
      return;
    }
    if (!adminUser?.token) {
      setPasswordFeedback({
        type: 'error',
        text: 'Active Owner session required to change password.'
      });
      return;
    }

    setPasswordSaving(true);
    setPasswordFeedback(null);

    try {
      const resp = await fetch('/api/admin/settings/accounts/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminUser.token}`
        },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setPasswordFeedback({ type: 'error', text: data.error || 'Failed to change password.' });
        setPasswordSaving(false);
        return;
      }
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordFeedback({ type: 'success', text: data.message || 'Password changed successfully.' });
    } catch {
      setPasswordFeedback({ type: 'error', text: 'Unable to reach server to update password.' });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleCancelPassword = () => {
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setPasswordFeedback(null);
  };

  const handleOpenAddStaff = () => {
    setEditingStaff(null);
    setStaffForm({
      name: '',
      username: '',
      email: '',
      password: '',
      status: 'ACTIVE',
      permissions: { ...DEFAULT_STAFF_PERMISSIONS }
    });
    setStaffModalError('');
    setShowStaffModal(true);
  };

  const handleOpenEditStaff = (member) => {
    setEditingStaff(member);
    setStaffForm({
      name: member.name || '',
      username: member.username || '',
      email: member.email || '',
      password: '',
      status: String(member.status || 'ACTIVE').toUpperCase() === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      permissions: normalizePermissions(member.permissions)
    });
    setStaffModalError('');
    setShowStaffModal(true);
  };

  const handleSaveStaffAccount = async (e) => {
    e.preventDefault();
    const name = staffForm.name.trim();
    const username = staffForm.username.trim().toLowerCase();
    const email = staffForm.email.trim().toLowerCase();
    const password = staffForm.password;

    if (!name || !username || !email) {
      setStaffModalError('Staff Name, Username, and Email Address are required.');
      return;
    }
    if (!editingStaff && (!password || password.length < 6)) {
      setStaffModalError('Password must be at least 6 characters for new accounts.');
      return;
    }
    if (editingStaff && password && password.length < 6) {
      setStaffModalError('New password must be at least 6 characters.');
      return;
    }
    if (!adminUser?.token) {
      setStaffModalError('Active Owner session required to save staff accounts.');
      return;
    }

    setStaffSaving(true);
    setStaffModalError('');

    try {
      const url = editingStaff
        ? `/api/admin/settings/accounts/staff/${encodeURIComponent(editingStaff.id)}`
        : '/api/admin/settings/accounts/staff';
      const method = editingStaff ? 'PUT' : 'POST';
      const resp = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminUser.token}`
        },
        body: JSON.stringify({
          name,
          username,
          email,
          status: staffForm.status,
          permissions: staffForm.permissions,
          ...(password ? { password } : {})
        })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setStaffModalError(data.error || 'Failed to save staff account.');
        setStaffSaving(false);
        return;
      }

      if (data.staffMember) {
        setStaffAccounts((prev) => {
          if (editingStaff) {
            return prev.map((s) => (s.id === editingStaff.id ? data.staffMember : s));
          }
          return [...prev, data.staffMember];
        });
      }
      setShowStaffModal(false);
      setEditingStaff(null);
      setUsersFeedback({
        type: 'success',
        text: data.message || 'Staff account and permissions saved.'
      });
    } catch {
      setStaffModalError('Unable to reach server to save staff account.');
    } finally {
      setStaffSaving(false);
    }
  };

  return (
    <div className="admin-page-view">
      {/* Top Row: Arrow-Only Back + Two-Option Horizontal Selector */}
      <div className="admin-settings-topbar">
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

        <div className="admin-period-selector admin-settings-switch" role="tablist" aria-label="Account and Users Sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'account'}
            className={`admin-period-btn${activeTab === 'account' ? ' active' : ''}`}
            onClick={() => setActiveTab('account')}
          >
            Account
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'users'}
            className={`admin-period-btn${activeTab === 'users' ? ' active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Users &amp; Permissions
          </button>
        </div>
      </div>

      {/* Tab 1: Account (Owner Profile + Change Password) */}
      {activeTab === 'account' && (
        <>
          <section className="admin-panel-card admin-settings-section-card" aria-label="Owner Profile">
            <div className="admin-settings-section-head">
              <h2 className="admin-section-title" style={{ margin: 0 }}>
                Owner Profile
              </h2>
              <span className="admin-badge info">Owner</span>
            </div>

            <form onSubmit={handleSaveProfile} className="admin-settings-subblock">
              {profileFeedback && (
                <div className={`admin-income-alert ${profileFeedback.type}`} role="status">
                  {profileFeedback.text}
                </div>
              )}

              <div className="admin-settings-three-col">
                <div className="admin-appointment-field">
                  <label className="admin-form-label" htmlFor="owner-acct-name">
                    Owner Name
                  </label>
                  <input
                    id="owner-acct-name"
                    type="text"
                    className="admin-form-input"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
                    required
                  />
                </div>

                <div className="admin-appointment-field">
                  <label className="admin-form-label" htmlFor="owner-acct-phone">
                    Phone Number
                  </label>
                  <input
                    id="owner-acct-phone"
                    type="tel"
                    className="admin-form-input"
                    placeholder="+91 99946 12038"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                  />
                </div>

                <div className="admin-appointment-field">
                  <label className="admin-form-label" htmlFor="owner-acct-email">
                    Email Address
                  </label>
                  <input
                    id="owner-acct-email"
                    type="email"
                    className="admin-form-input"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="admin-settings-form-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={handleCancelProfile}
                  disabled={!isProfileDirty || profileSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  disabled={!isProfileDirty || profileSaving}
                >
                  {profileSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </section>

          <section className="admin-panel-card admin-settings-section-card" aria-label="Change Password">
            <div className="admin-settings-section-head">
              <h2 className="admin-section-title" style={{ margin: 0 }}>
                Change Password
              </h2>
            </div>

            <form onSubmit={handleChangePassword} className="admin-settings-subblock">
              {passwordFeedback && (
                <div className={`admin-income-alert ${passwordFeedback.type}`} role="status">
                  {passwordFeedback.text}
                </div>
              )}

              <div className="admin-settings-three-col">
                <div className="admin-appointment-field">
                  <label className="admin-form-label" htmlFor="owner-curr-pwd">
                    Current Password
                  </label>
                  <input
                    id="owner-curr-pwd"
                    type="password"
                    className="admin-form-input"
                    autoComplete="current-password"
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="admin-appointment-field">
                  <label className="admin-form-label" htmlFor="owner-new-pwd">
                    New Password
                  </label>
                  <input
                    id="owner-new-pwd"
                    type="password"
                    className="admin-form-input"
                    autoComplete="new-password"
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="admin-appointment-field">
                  <label className="admin-form-label" htmlFor="owner-confirm-pwd">
                    Confirm New Password
                  </label>
                  <input
                    id="owner-confirm-pwd"
                    type="password"
                    className="admin-form-input"
                    autoComplete="new-password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="admin-settings-form-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={handleCancelPassword}
                  disabled={passwordSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  disabled={passwordSaving}
                >
                  {passwordSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </section>
        </>
      )}

      {/* Tab 2: Users & Permissions */}
      {activeTab === 'users' && (
        <section className="admin-panel-card admin-settings-section-card" aria-label="Users and Permissions">
          <div className="admin-settings-section-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <h2 className="admin-section-title" style={{ margin: 0 }}>
                Users &amp; Permissions
              </h2>
              <span className="admin-badge success">Owner: Full Access</span>
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={handleOpenAddStaff}
            >
              + Add Staff Account
            </button>
          </div>

          {usersFeedback && (
            <div className={`admin-income-alert ${usersFeedback.type}`} role="status" style={{ marginBottom: '0.9rem' }}>
              {usersFeedback.text}
            </div>
          )}

          {staffAccounts.length > 0 ? (
            <div className="admin-table-wrap">
              <table className="admin-table admin-permissions-table">
                <thead>
                  <tr>
                    <th>Staff Account</th>
                    <th>Status</th>
                    <th>Allowed Categories</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {staffAccounts.map((member) => {
                    const perms = normalizePermissions(member.permissions);
                    const isActive = String(member.status || 'ACTIVE').toUpperCase() === 'ACTIVE';
                    const allowedLabels = PERMISSION_OPTIONS.filter((opt) => perms[opt.key]).map(
                      (opt) => opt.label
                    );
                    return (
                      <tr key={member.id}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
                            <strong style={{ color: 'var(--admin-navy)' }}>{member.name}</strong>
                            <span style={{ fontSize: '0.78rem', color: 'var(--admin-text-muted)' }}>
                              {member.username} · {member.email}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className={`admin-badge ${isActive ? 'success' : 'danger'}`}>
                            {isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontSize: '0.82rem', color: 'var(--admin-text-body)' }}>
                            {allowedLabels.length > 0 ? allowedLabels.join(', ') : 'No access granted'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="admin-btn admin-btn-secondary admin-appointments-reset-btn"
                            onClick={() => handleOpenEditStaff(member)}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-no-results">No staff login accounts found.</div>
          )}
        </section>
      )}

      {/* Add / Edit Staff Login Account & Permissions Modal */}
      {showStaffModal && (
        <div className="admin-modal-overlay" onClick={() => setShowStaffModal(false)}>
          <div className="admin-modal-card admin-appointment-form-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title">
                {editingStaff ? 'Edit Staff Account & Permissions' : 'Add Staff Account'}
              </h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                aria-label="Close staff account modal"
                onClick={() => setShowStaffModal(false)}
              >
                ✕
              </button>
            </div>

            <form className="admin-appointment-modal-form" onSubmit={handleSaveStaffAccount}>
              <div className="admin-modal-body">
                {staffModalError && (
                  <div className="admin-income-alert error" role="alert" style={{ margin: 0 }}>
                    {staffModalError}
                  </div>
                )}

                <div className="admin-settings-three-col">
                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="stf-acct-name">
                      Staff Name
                    </label>
                    <input
                      id="stf-acct-name"
                      type="text"
                      className="admin-form-input"
                      value={staffForm.name}
                      onChange={(e) => setStaffForm((f) => ({ ...f, name: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="stf-acct-username">
                      Username
                    </label>
                    <input
                      id="stf-acct-username"
                      type="text"
                      className="admin-form-input"
                      value={staffForm.username}
                      onChange={(e) => setStaffForm((f) => ({ ...f, username: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="stf-acct-email">
                      Email Address
                    </label>
                    <input
                      id="stf-acct-email"
                      type="email"
                      className="admin-form-input"
                      value={staffForm.email}
                      onChange={(e) => setStaffForm((f) => ({ ...f, email: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="admin-appointment-field">
                    <label className="admin-form-label" htmlFor="stf-acct-status">
                      Account Status
                    </label>
                    <select
                      id="stf-acct-status"
                      className="admin-form-input"
                      value={staffForm.status}
                      onChange={(e) => setStaffForm((f) => ({ ...f, status: e.target.value }))}
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </div>

                  <div className="admin-appointment-field" style={{ gridColumn: 'span 2' }}>
                    <label className="admin-form-label" htmlFor="stf-acct-password">
                      {editingStaff ? 'New Password (Leave blank to keep current)' : 'Password'}
                    </label>
                    <input
                      id="stf-acct-password"
                      type="password"
                      className="admin-form-input"
                      placeholder={editingStaff ? 'Optional new password...' : 'Min 6 characters'}
                      value={staffForm.password}
                      onChange={(e) => setStaffForm((f) => ({ ...f, password: e.target.value }))}
                      required={!editingStaff}
                    />
                  </div>
                </div>

                <div>
                  <span className="admin-form-label">Admin Panel Category Permissions</span>
                  <div className="admin-permission-checkbox-row" style={{ marginTop: '0.45rem' }}>
                    {PERMISSION_OPTIONS.map((opt) => (
                      <label key={opt.key} className="admin-permission-checkbox-label">
                        <input
                          type="checkbox"
                          checked={Boolean(staffForm.permissions?.[opt.key])}
                          onChange={() =>
                            setStaffForm((f) => ({
                              ...f,
                              permissions: {
                                ...f.permissions,
                                [opt.key]: !f.permissions?.[opt.key]
                              }
                            }))
                          }
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setShowStaffModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={staffSaving}>
                  {staffSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
