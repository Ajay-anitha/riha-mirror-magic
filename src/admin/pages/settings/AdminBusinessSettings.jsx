import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { adminDataService } from '../../services/adminDataService';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const UPI_ID_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
const PAYMENT_METHODS = ['Cash', 'UPI', 'Cheque'];

export default function AdminBusinessSettings() {
  const { adminUser } = useAdminAuth();
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'gst' | 'invoice' | 'payment'

  const [savedSettings, setSavedSettings] = useState(() => adminDataService.getBusinessSettings());
  const [profileForm, setProfileForm] = useState(() => savedSettings.profile);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);

  const [gstForm, setGstForm] = useState(() => savedSettings.gst);
  const [gstSaving, setGstSaving] = useState(false);
  const [gstFeedback, setGstFeedback] = useState(null);

  const [invoiceForm, setInvoiceForm] = useState(() => savedSettings.invoice);
  const [invoiceSaving, setInvoiceSaving] = useState(false);
  const [invoiceFeedback, setInvoiceFeedback] = useState(null);

  const [paymentForm, setPaymentForm] = useState(() => savedSettings.payment);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [paymentFeedback, setPaymentFeedback] = useState(null);

  const loadSettings = useCallback(async () => {
    if (!adminUser?.token) return;
    try {
      const resp = await fetch('/api/admin/settings/business', {
        headers: { Authorization: `Bearer ${adminUser.token}` }
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.settings) {
          adminDataService.saveBusinessSettings(data.settings);
          setSavedSettings(data.settings);
          setProfileForm(data.settings.profile);
          setGstForm(data.settings.gst);
          setInvoiceForm(data.settings.invoice);
          setPaymentForm(data.settings.payment);
        }
      }
    } catch {
      // Keep local persisted settings
    }
  }, [adminUser?.token]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleLogoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileFeedback({ type: 'error', text: 'Please select a valid image file for the Business Logo.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfileForm((p) => ({ ...p, logo: reader.result }));
        setProfileFeedback(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const businessName = String(profileForm.businessName || '').trim();
    const phone = String(profileForm.phone || '').trim();
    const email = String(profileForm.email || '').trim();
    const address = String(profileForm.address || '').trim();
    const logo = String(profileForm.logo || '/assets/images/logo.png').trim();

    if (!businessName || !phone || !email || !address) {
      setProfileFeedback({
        type: 'error',
        text: 'Business Name, Phone Number, Email Address, and Business Address are required.'
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setProfileFeedback({ type: 'error', text: 'Please enter a valid Email Address.' });
      return;
    }

    if (!adminUser?.token) {
      setProfileFeedback({
        type: 'error',
        text: 'Active Owner session is required to save Business Profile.'
      });
      return;
    }

    setProfileSaving(true);
    setProfileFeedback(null);

    const nextProfile = { businessName, phone, email, address, logo };

    try {
      const resp = await fetch('/api/admin/settings/business', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminUser.token}`
        },
        body: JSON.stringify({ profile: nextProfile })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setProfileFeedback({ type: 'error', text: data.error || 'Failed to save Business Profile.' });
        setProfileSaving(false);
        return;
      }

      const serverSettings = data.settings || { ...savedSettings, profile: nextProfile };
      adminDataService.saveBusinessSettings(serverSettings);
      setSavedSettings(serverSettings);
      setProfileForm(serverSettings.profile);
      setProfileFeedback({ type: 'success', text: 'Business Profile saved successfully.' });
    } catch {
      setProfileFeedback({ type: 'error', text: 'Unable to reach server to save Business Profile.' });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSaveGst = async (e) => {
    e.preventDefault();
    const gstin = String(gstForm.gstin || '').trim().toUpperCase();
    const gstApplicable = Boolean(gstForm.gstApplicable);
    const cgst = Number(gstForm.cgstPercent);
    const sgst = Number(gstForm.sgstPercent);

    if (gstin && !GSTIN_REGEX.test(gstin)) {
      setGstFeedback({
        type: 'error',
        text: 'Please enter a valid 15-character GSTIN (e.g., 33AABCU9603R1ZM).'
      });
      return;
    }

    if (
      String(gstForm.cgstPercent ?? '').trim() === '' ||
      Number.isNaN(cgst) ||
      cgst < 0 ||
      cgst > 50 ||
      String(gstForm.sgstPercent ?? '').trim() === '' ||
      Number.isNaN(sgst) ||
      sgst < 0 ||
      sgst > 50
    ) {
      setGstFeedback({
        type: 'error',
        text: 'CGST and SGST rates must be valid numbers between 0 and 50.'
      });
      return;
    }

    if (!adminUser?.token) {
      setGstFeedback({
        type: 'error',
        text: 'Active Owner session is required to save GST Settings.'
      });
      return;
    }

    setGstSaving(true);
    setGstFeedback(null);

    const nextGst = {
      gstin,
      gstApplicable,
      cgstPercent: String(cgst),
      sgstPercent: String(sgst)
    };

    try {
      const resp = await fetch('/api/admin/settings/business', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminUser.token}`
        },
        body: JSON.stringify({ gst: nextGst })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setGstFeedback({ type: 'error', text: data.error || 'Failed to save GST Settings.' });
        setGstSaving(false);
        return;
      }

      const serverSettings = data.settings || { ...savedSettings, gst: nextGst };
      adminDataService.saveBusinessSettings(serverSettings);
      setSavedSettings(serverSettings);
      setGstForm(serverSettings.gst);
      setGstFeedback({ type: 'success', text: 'GST Settings saved successfully.' });
    } catch {
      setGstFeedback({ type: 'error', text: 'Unable to reach server to save GST Settings.' });
    } finally {
      setGstSaving(false);
    }
  };

  const handleSaveInvoice = async (e) => {
    e.preventDefault();
    const invoicePrefix = String(invoiceForm.invoicePrefix || '').trim();
    const nextInvoiceSeq = Number(invoiceForm.nextInvoiceSeq);

    if (!invoicePrefix) {
      setInvoiceFeedback({ type: 'error', text: 'Invoice Prefix cannot be empty.' });
      return;
    }
    if (
      String(invoiceForm.nextInvoiceSeq ?? '').trim() === '' ||
      Number.isNaN(nextInvoiceSeq) ||
      nextInvoiceSeq < 1 ||
      !Number.isInteger(nextInvoiceSeq)
    ) {
      setInvoiceFeedback({
        type: 'error',
        text: 'Next Invoice Number must be a positive whole number (at least 1).'
      });
      return;
    }
    if (!adminUser?.token) {
      setInvoiceFeedback({
        type: 'error',
        text: 'Active Owner session is required to save Invoice Settings.'
      });
      return;
    }

    setInvoiceSaving(true);
    setInvoiceFeedback(null);

    const nextInvoice = {
      invoicePrefix,
      nextInvoiceSeq: Math.floor(nextInvoiceSeq)
    };

    try {
      const resp = await fetch('/api/admin/settings/business', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminUser.token}`
        },
        body: JSON.stringify({ invoice: nextInvoice })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setInvoiceFeedback({ type: 'error', text: data.error || 'Failed to save Invoice Settings.' });
        setInvoiceSaving(false);
        return;
      }

      const serverSettings = data.settings || { ...savedSettings, invoice: nextInvoice };
      adminDataService.saveBusinessSettings(serverSettings);
      setSavedSettings(serverSettings);
      setInvoiceForm(serverSettings.invoice);
      setInvoiceFeedback({ type: 'success', text: 'Invoice Settings saved successfully.' });
    } catch {
      setInvoiceFeedback({ type: 'error', text: 'Unable to reach server to save Invoice Settings.' });
    } finally {
      setInvoiceSaving(false);
    }
  };

  const enabledPaymentMethods = PAYMENT_METHODS.filter(
    (m) => paymentForm.acceptedMethods?.[m]
  );

  const handleTogglePaymentMethod = (method) => {
    const nextAccepted = {
      ...paymentForm.acceptedMethods,
      [method]: !paymentForm.acceptedMethods?.[method]
    };
    const remaining = PAYMENT_METHODS.filter((m) => nextAccepted[m]);
    const nextDefault = remaining.includes(paymentForm.defaultMethod)
      ? paymentForm.defaultMethod
      : remaining[0] || 'Cash';

    setPaymentForm((p) => ({
      ...p,
      acceptedMethods: nextAccepted,
      defaultMethod: nextDefault
    }));
    setPaymentFeedback(null);
  };

  const handleSavePayment = async (e) => {
    e.preventDefault();
    if (enabledPaymentMethods.length === 0) {
      setPaymentFeedback({
        type: 'error',
        text: 'Enable at least one payment method (Cash, UPI, or Cheque).'
      });
      return;
    }

    const upiEnabled = Boolean(paymentForm.acceptedMethods?.UPI);
    const upiId = String(paymentForm.upiId || '').trim();
    if (upiEnabled && upiId && !UPI_ID_REGEX.test(upiId)) {
      setPaymentFeedback({
        type: 'error',
        text: 'Please enter a valid UPI ID (e.g., rihamirrormagic@upi).'
      });
      return;
    }

    if (!adminUser?.token) {
      setPaymentFeedback({
        type: 'error',
        text: 'Active Owner session is required to save Payment Settings.'
      });
      return;
    }

    setPaymentSaving(true);
    setPaymentFeedback(null);

    const nextPayment = {
      acceptedMethods: paymentForm.acceptedMethods,
      defaultMethod: enabledPaymentMethods.includes(paymentForm.defaultMethod)
        ? paymentForm.defaultMethod
        : enabledPaymentMethods[0],
      upiId
    };

    try {
      const resp = await fetch('/api/admin/settings/business', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminUser.token}`
        },
        body: JSON.stringify({ payment: nextPayment })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setPaymentFeedback({ type: 'error', text: data.error || 'Failed to save Payment Settings.' });
        setPaymentSaving(false);
        return;
      }

      const serverSettings = data.settings || { ...savedSettings, payment: nextPayment };
      adminDataService.saveBusinessSettings(serverSettings);
      setSavedSettings(serverSettings);
      setPaymentForm(serverSettings.payment);
      setPaymentFeedback({ type: 'success', text: 'Payment Settings saved successfully.' });
    } catch {
      setPaymentFeedback({ type: 'error', text: 'Unable to reach server to save Payment Settings.' });
    } finally {
      setPaymentSaving(false);
    }
  };

  return (
    <div className="admin-page-view">
      {/* Top Row: Arrow-Only Back + Four-Option Horizontal Selector */}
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

        <div className="admin-workspace-switch" role="tablist" aria-label="Business Settings Sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'profile'}
            className={`admin-workspace-switch-btn${activeTab === 'profile' ? ' active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            Business Profile
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'gst'}
            className={`admin-workspace-switch-btn${activeTab === 'gst' ? ' active' : ''}`}
            onClick={() => setActiveTab('gst')}
          >
            GST Settings
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'invoice'}
            className={`admin-workspace-switch-btn${activeTab === 'invoice' ? ' active' : ''}`}
            onClick={() => setActiveTab('invoice')}
          >
            Invoice Settings
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'payment'}
            className={`admin-workspace-switch-btn${activeTab === 'payment' ? ' active' : ''}`}
            onClick={() => setActiveTab('payment')}
          >
            Payment Settings
          </button>
        </div>
      </div>

      {/* 1. Business Profile */}
      {activeTab === 'profile' && (
        <section className="admin-panel-card admin-settings-section-card" aria-label="Business Profile">
          <div className="admin-settings-section-head">
            <h2 className="admin-section-title" style={{ margin: 0 }}>
              Business Profile
            </h2>
          </div>

          <form onSubmit={handleSaveProfile} className="admin-settings-subblock">
            {profileFeedback && (
              <div className={`admin-income-alert ${profileFeedback.type}`} role="status">
                {profileFeedback.text}
              </div>
            )}

            <div className="admin-settings-three-col">
              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-prof-name">
                  Business Name
                </label>
                <input
                  id="biz-prof-name"
                  type="text"
                  className="admin-form-input"
                  value={profileForm.businessName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, businessName: e.target.value }))}
                  required
                />
              </div>

              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-prof-phone">
                  Phone Number
                </label>
                <input
                  id="biz-prof-phone"
                  type="tel"
                  className="admin-form-input"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                  required
                />
              </div>

              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-prof-email">
                  Email Address
                </label>
                <input
                  id="biz-prof-email"
                  type="email"
                  className="admin-form-input"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                  required
                />
              </div>

              <div className="admin-appointment-field" style={{ gridColumn: 'span 2' }}>
                <label className="admin-form-label" htmlFor="biz-prof-address">
                  Business Address
                </label>
                <input
                  id="biz-prof-address"
                  type="text"
                  className="admin-form-input"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                  required
                />
              </div>

              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-prof-logo-file">
                  Business Logo
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  {profileForm.logo && (
                    <img
                      src={profileForm.logo}
                      alt="Business Logo Preview"
                      style={{
                        width: 40,
                        height: 40,
                        objectFit: 'contain',
                        borderRadius: 6,
                        border: '1px solid var(--admin-border-cool)',
                        background: '#fff',
                        flexShrink: 0
                      }}
                    />
                  )}
                  <input
                    id="biz-prof-logo-file"
                    type="file"
                    accept="image/*"
                    className="admin-form-input"
                    style={{ padding: '0.35rem 0.5rem' }}
                    onChange={handleLogoFileChange}
                  />
                </div>
              </div>
            </div>

            <div className="admin-settings-form-actions">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  setProfileForm(savedSettings.profile);
                  setProfileFeedback(null);
                }}
                disabled={profileSaving}
              >
                Cancel
              </button>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={profileSaving}>
                {profileSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* 2. GST Settings */}
      {activeTab === 'gst' && (
        <section className="admin-panel-card admin-settings-section-card" aria-label="GST Settings">
          <div className="admin-settings-section-head">
            <h2 className="admin-section-title" style={{ margin: 0 }}>
              GST Settings
            </h2>
          </div>

          <form onSubmit={handleSaveGst} className="admin-settings-subblock">
            {gstFeedback && (
              <div className={`admin-income-alert ${gstFeedback.type}`} role="status">
                {gstFeedback.text}
              </div>
            )}

            <div className="admin-settings-three-col">
              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-gst-toggle">
                  Default GST
                </label>
                <select
                  id="biz-gst-toggle"
                  className="admin-form-input"
                  value={gstForm.gstApplicable ? 'YES' : 'NO'}
                  onChange={(e) =>
                    setGstForm((g) => ({ ...g, gstApplicable: e.target.value === 'YES' }))
                  }
                >
                  <option value="NO">Disabled</option>
                  <option value="YES">Enabled</option>
                </select>
              </div>

              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-gstin">
                  GSTIN
                </label>
                <input
                  id="biz-gstin"
                  type="text"
                  maxLength={15}
                  className="admin-form-input"
                  placeholder="e.g. 33AABCU9603R1ZM"
                  value={gstForm.gstin || ''}
                  onChange={(e) =>
                    setGstForm((g) => ({ ...g, gstin: e.target.value.toUpperCase() }))
                  }
                />
              </div>

              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-cgst">
                  Default CGST (%)
                </label>
                <input
                  id="biz-cgst"
                  type="number"
                  min="0"
                  max="50"
                  step="any"
                  className="admin-form-input"
                  value={gstForm.cgstPercent}
                  onChange={(e) => setGstForm((g) => ({ ...g, cgstPercent: e.target.value }))}
                  required
                />
              </div>

              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-sgst">
                  Default SGST (%)
                </label>
                <input
                  id="biz-sgst"
                  type="number"
                  min="0"
                  max="50"
                  step="any"
                  className="admin-form-input"
                  value={gstForm.sgstPercent}
                  onChange={(e) => setGstForm((g) => ({ ...g, sgstPercent: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="admin-settings-form-actions">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  setGstForm(savedSettings.gst);
                  setGstFeedback(null);
                }}
                disabled={gstSaving}
              >
                Cancel
              </button>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={gstSaving}>
                {gstSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* 3. Invoice Settings */}
      {activeTab === 'invoice' && (
        <section className="admin-panel-card admin-settings-section-card" aria-label="Invoice Settings">
          <div className="admin-settings-section-head">
            <h2 className="admin-section-title" style={{ margin: 0 }}>
              Invoice Settings
            </h2>
            <span className="admin-badge info">
              Format Preview:{' '}
              {(String(invoiceForm.invoicePrefix || 'RMM-INV-').trim() || 'RMM-INV-') +
                String(Math.max(1, Math.floor(Number(invoiceForm.nextInvoiceSeq) || 1001))).padStart(4, '0')}
            </span>
          </div>

          <form onSubmit={handleSaveInvoice} className="admin-settings-subblock">
            {invoiceFeedback && (
              <div className={`admin-income-alert ${invoiceFeedback.type}`} role="status">
                {invoiceFeedback.text}
              </div>
            )}

            <div className="admin-settings-three-col">
              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-inv-prefix">
                  Invoice Prefix
                </label>
                <input
                  id="biz-inv-prefix"
                  type="text"
                  className="admin-form-input"
                  placeholder="RMM-INV-"
                  value={invoiceForm.invoicePrefix}
                  onChange={(e) =>
                    setInvoiceForm((inv) => ({ ...inv, invoicePrefix: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-inv-seq">
                  Next Invoice Number
                </label>
                <input
                  id="biz-inv-seq"
                  type="number"
                  min="1"
                  step="1"
                  className="admin-form-input"
                  value={invoiceForm.nextInvoiceSeq}
                  onChange={(e) =>
                    setInvoiceForm((inv) => ({ ...inv, nextInvoiceSeq: e.target.value }))
                  }
                  required
                />
              </div>
            </div>

            <div className="admin-settings-form-actions">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  setInvoiceForm(savedSettings.invoice);
                  setInvoiceFeedback(null);
                }}
                disabled={invoiceSaving}
              >
                Cancel
              </button>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={invoiceSaving}>
                {invoiceSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* 4. Payment Settings */}
      {activeTab === 'payment' && (
        <section className="admin-panel-card admin-settings-section-card" aria-label="Payment Settings">
          <div className="admin-settings-section-head">
            <h2 className="admin-section-title" style={{ margin: 0 }}>
              Payment Settings
            </h2>
          </div>

          <form onSubmit={handleSavePayment} className="admin-settings-subblock">
            {paymentFeedback && (
              <div className={`admin-income-alert ${paymentFeedback.type}`} role="status">
                {paymentFeedback.text}
              </div>
            )}

            <div className="admin-settings-three-col">
              <div className="admin-appointment-field">
                <label className="admin-form-label">Accepted Payment Methods</label>
                <div className="admin-permission-checkbox-row" style={{ paddingTop: '0.45rem' }}>
                  {PAYMENT_METHODS.map((method) => (
                    <label key={method} className="admin-permission-checkbox-label">
                      <input
                        type="checkbox"
                        checked={Boolean(paymentForm.acceptedMethods?.[method])}
                        onChange={() => handleTogglePaymentMethod(method)}
                      />
                      <span>{method}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-upi-id">
                  UPI ID
                </label>
                <input
                  id="biz-upi-id"
                  type="text"
                  className="admin-form-input"
                  placeholder="e.g. rihamirrormagic@upi"
                  disabled={!paymentForm.acceptedMethods?.UPI}
                  value={paymentForm.upiId || ''}
                  onChange={(e) => setPaymentForm((p) => ({ ...p, upiId: e.target.value }))}
                />
              </div>

              <div className="admin-appointment-field">
                <label className="admin-form-label" htmlFor="biz-default-pay">
                  Default Payment Method
                </label>
                <select
                  id="biz-default-pay"
                  className="admin-form-input"
                  value={paymentForm.defaultMethod}
                  onChange={(e) => setPaymentForm((p) => ({ ...p, defaultMethod: e.target.value }))}
                >
                  {enabledPaymentMethods.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="admin-settings-form-actions">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  setPaymentForm(savedSettings.payment);
                  setPaymentFeedback(null);
                }}
                disabled={paymentSaving}
              >
                Cancel
              </button>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={paymentSaving}>
                {paymentSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
