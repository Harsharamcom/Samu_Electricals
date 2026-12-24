import React, { useEffect, useMemo, useState } from 'react';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LogOut,
  Mail,
  Download,
  Trash2,
  Check,
  CheckCircle2,
  MessageSquare,
  ClipboardCopy,
  Settings,
  FileText,
  Save,
  Search,
  Layers,
} from 'lucide-react';
import { auth, isFirebaseConfigured } from '../services/firebase';
import {
  checkAdminAccess,
  subscribeEnquiries,
  updateEnquiryRecord,
  deleteEnquiryRecord,
  saveStoreSettings,
  dispatchQuotationEmail,
  buildGmailComposeUrl,
  formatEnquiryText,
} from '../services/storeService';
import { exportAllEnquiriesToExcel, exportEnquiryToExcel } from '../utils/excelExport';
import { BrandMark } from './Header';
import { AdminCatalogManager } from './AdminCatalogManager';

const STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'completed', label: 'Completed' },
];

export function AdminPage({ storeSettings, catalog, onBack }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [isAdmin, setIsAdmin] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [uidCopied, setUidCopied] = useState(false);

  // Dashboard state
  const [tab, setTab] = useState('quotations');
  const [enquiries, setEnquiries] = useState([]);
  const [dbError, setDbError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [noteDrafts, setNoteDrafts] = useState({});
  const [rowStatusMsg, setRowStatusMsg] = useState({});
  const [sendingEmailId, setSendingEmailId] = useState(null);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState(storeSettings);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');
  const [settingsErr, setSettingsErr] = useState('');

  useEffect(() => {
    setSettingsForm(storeSettings);
  }, [storeSettings]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return undefined;
    const unsub = onAuthStateChanged(auth, async (current) => {
      setUser(current);
      if (current) {
        const ok = await checkAdminAccess(current.uid);
        setIsAdmin(ok);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!isAdmin || !isFirebaseConfigured) return undefined;
    setDbError('');
    return subscribeEnquiries(
      (rows) => setEnquiries(rows),
      () => setDbError('Unable to load quotations. Check Firestore security rules and connection.')
    );
  }, [isAdmin]);

  const counts = useMemo(() => {
    const out = { total: enquiries.length, new: 0, quoted: 0, completed: 0 };
    enquiries.forEach((e) => {
      if (e.status === 'quoted') out.quoted += 1;
      else if (e.status === 'completed') out.completed += 1;
      else out.new += 1;
    });
    return out;
  }, [enquiries]);

  const filteredEnquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== 'all' && (e.status || 'new') !== statusFilter) return false;
      if (!q) return true;
      return [e.refId, e.name, e.phone, e.email, e.requirement, e.brand]
        .filter(Boolean)
        .some((val) => val.toLowerCase().includes(q));
    });
  }, [enquiries, search, statusFilter]);

  const handleEnterFocus = (e) => {
    if (e.key !== 'Enter') return;
    const form = e.currentTarget.form;
    if (!form) return;
    const requiredInputs = Array.from(form.querySelectorAll('input[data-enter-required="true"]'));
    const firstEmpty = requiredInputs.find((input) => !input.value.trim());
    if (firstEmpty) {
      e.preventDefault();
      firstEmpty.focus();
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError('Enter both email and password.');
      return;
    }
    setAuthBusy(true);
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      setLoginPassword('');
    } catch {
      setAuthError('Invalid email or password, or sign-in is disabled in Firebase Auth.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError('');
    setAuthInfo('');
    if (!loginEmail.trim()) {
      setAuthError('Enter your admin email first to send a reset link.');
      return;
    }
    setAuthBusy(true);
    try {
      await sendPasswordResetEmail(auth, loginEmail.trim());
      setAuthInfo('If this email is registered, a password reset link has been sent.');
    } catch {
      setAuthError('Could not send reset email. Check the address and try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStatusChange = async (docId, nextStatus) => {
    try {
      await updateEnquiryRecord(docId, { status: nextStatus });
    } catch {
      setRowStatusMsg((p) => ({ ...p, [docId]: 'Could not update status.' }));
    }
  };

  const handleSaveNote = async (docId) => {
    const value = noteDrafts[docId] ?? '';
    try {
      await updateEnquiryRecord(docId, { adminNote: value });
      setRowStatusMsg((p) => ({ ...p, [docId]: 'Note saved.' }));
    } catch {
      setRowStatusMsg((p) => ({ ...p, [docId]: 'Could not save note.' }));
    }
  };

  const handleSendEmail = async (entry) => {
    const target = storeSettings.ownerEmail || '';
    if (!target) {
      setRowStatusMsg((p) => ({
        ...p,
        [entry.id]: 'Set Quotation Receiver Email inside Store Settings first.',
      }));
      return;
    }
    setSendingEmailId(entry.id);
    setRowStatusMsg((p) => ({ ...p, [entry.id]: '' }));
    const res = await dispatchQuotationEmail(entry, target);
    if (res.ok) {
      try {
        await updateEnquiryRecord(entry.id, { emailSent: true });
      } catch {
        // email sent even if status write failed
      }
      setRowStatusMsg((p) => ({ ...p, [entry.id]: `Sent to ${target}.` }));
    } else if (res.reason === 'pending-activation') {
      setRowStatusMsg((p) => ({
        ...p,
        [entry.id]: `Confirm the FormSubmit activation link sent to ${target}, or use Open Gmail.`,
      }));
    } else {
      setRowStatusMsg((p) => ({
        ...p,
        [entry.id]: 'Email dispatch failed. Use Open Gmail below as fallback.',
      }));
    }
    setSendingEmailId(null);
  };

  const handleDelete = async (docId) => {
    try {
      await deleteEnquiryRecord(docId);
      setConfirmDeleteId(null);
    } catch {
      setRowStatusMsg((p) => ({ ...p, [docId]: 'Could not delete enquiry.' }));
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSettingsErr('');
    setSettingsMsg('');
    if (!user) return;
    setSettingsBusy(true);
    try {
      const normalized = {
        ...settingsForm,
        phoneRaw: settingsForm.phoneRaw || settingsForm.phoneDisplay.replace(/[^+\d]/g, ''),
        whatsappNumber: (settingsForm.whatsappNumber || '').replace(/\D/g, ''),
      };
      await saveStoreSettings(normalized, user.uid);
      setSettingsMsg('Store settings saved to database. The public website updates automatically.');
    } catch {
      setSettingsErr('Failed to save settings. Confirm admin permissions in Firestore.');
    } finally {
      setSettingsBusy(false);
    }
  };

  const renderTopbar = (showSignOut = false) => (
    <header className="admin-topbar">
      <div className="container admin-topbar__inner">
        <span className="admin-topbar__brand">
          <BrandMark />
          <span>Samu Electricals · Admin</span>
        </span>
        <div className="admin-topbar__actions">
          <button type="button" className="btn btn--outline-dark btn--sm" onClick={onBack}>
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Website</span>
          </button>
          {showSignOut && (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => signOut(auth)}
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );

  // State A: Firebase environment variables not connected yet
  if (!isFirebaseConfigured) {
    return (
      <div className="admin-shell">
        {renderTopbar(false)}
        <main className="container admin-auth-wrap">
          <div className="admin-auth-card admin-auth-card--wide">
            <div>
              <span className="eyebrow">Database Setup Required</span>
              <h1 style={{ fontSize: '1.6rem', marginTop: '0.4rem' }}>
                Connect Firebase to Enable Admin Login
              </h1>
            </div>
            <p>
              Real authentication, Firestore storage for quotations, and live store settings are
              wired into this app. Add your Firebase project keys to activate them:
            </p>
            <div className="admin-code">
{`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...`}
            </div>
            <div className="admin-info">
              Copy <strong>.env.example</strong> to <strong>.env</strong>, add your Firebase Web
              App values, enable <strong>Email/Password Auth</strong> and{' '}
              <strong>Cloud Firestore</strong>, deploy <strong>firestore.rules</strong>, and add
              your admin user UID under <strong>admins/&#123;uid&#125;</strong>.
            </div>
            <div>
              <button type="button" className="btn btn--navy" onClick={onBack}>
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Back to Website</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="admin-shell">
        {renderTopbar(false)}
        <main className="container admin-auth-wrap">
          <p>Checking session…</p>
        </main>
      </div>
    );
  }

  // State B1: Signed out → real Firebase Email/Password login
  if (!user) {
    return (
      <div className="admin-shell">
        {renderTopbar(false)}
        <main className="container admin-auth-wrap">
          <div className="admin-auth-card">
            <div>
              <span className="eyebrow">Admin Access</span>
              <h1 style={{ fontSize: '1.6rem', marginTop: '0.4rem' }}>Sign in to Admin</h1>
              <p style={{ marginTop: '0.4rem', fontSize: '0.92rem' }}>
                Manage store contact details, view total quotations, and send enquiries to email.
              </p>
            </div>

            {authError && <div className="admin-error">{authError}</div>}
            {authInfo && <div className="admin-info">{authInfo}</div>}

            <form className="admin-auth-form" onSubmit={handleLogin} noValidate>
              <div className="form-field">
                <label htmlFor="admin-email" className="form-label">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  className="field-input"
                  data-enter-required="true"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  onKeyDown={handleEnterFocus}
                />
              </div>

              <div className="form-field">
                <label htmlFor="admin-password" className="form-label">
                  Password
                </label>
                <div className="admin-pw-wrap">
                  <input
                    id="admin-password"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="field-input"
                    data-enter-required="true"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    onKeyDown={handleEnterFocus}
                  />
                  <button
                    type="button"
                    className="admin-pw-btn"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPw((v) => !v)}
                  >
                    {showPw ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn--primary" disabled={authBusy}>
                {authBusy ? 'Signing in…' : 'Sign In'}
              </button>

              <button
                type="button"
                className="btn btn--outline btn--sm"
                disabled={authBusy}
                onClick={handlePasswordReset}
              >
                Forgot password?
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  // State B2: Authenticated but UID not authorized inside admins/{uid}
  if (!isAdmin) {
    return (
      <div className="admin-shell">
        {renderTopbar(true)}
        <main className="container admin-auth-wrap">
          <div className="admin-auth-card admin-auth-card--wide">
            <div>
              <span className="eyebrow">Access Denied</span>
              <h1 style={{ fontSize: '1.5rem', marginTop: '0.4rem' }}>
                Admin Role Not Enabled for This Account
              </h1>
            </div>
            <p>
              Signed in as <strong>{user.email}</strong>. To grant access, create a document in
              Firestore under collection <strong>admins</strong> using the UID below:
            </p>
            <div className="uid-copy-box">
              <span>{user.uid}</span>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(user.uid);
                  setUidCopied(true);
                  window.setTimeout(() => setUidCopied(false), 2000);
                }}
              >
                {uidCopied ? <Check size={14} aria-hidden="true" /> : <ClipboardCopy size={14} aria-hidden="true" />}
                <span>{uidCopied ? 'Copied' : 'Copy UID'}</span>
              </button>
            </div>
            <p className="field-hint">
              Add field <strong>role</strong> = <strong>admin</strong>, then refresh this page.
            </p>
          </div>
        </main>
      </div>
    );
  }

  // State C: Authorized Admin Dashboard
  return (
    <div className="admin-shell">
      {renderTopbar(true)}

      <main className="container admin-main">
        <div className="admin-stats" role="region" aria-label="Quotation totals">
          <div className="stat-card stat-card--accent">
            <span className="stat-card__label">Total Quotations</span>
            <span className="stat-card__value">{counts.total}</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">New</span>
            <span className="stat-card__value">{counts.new}</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Quoted</span>
            <span className="stat-card__value">{counts.quoted}</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Completed</span>
            <span className="stat-card__value">{counts.completed}</span>
          </div>
        </div>

        <div className="admin-tabs" role="tablist" aria-label="Admin sections">
          <button
            type="button"
            role="tab"
            className="admin-tab"
            aria-selected={tab === 'quotations'}
            onClick={() => setTab('quotations')}
          >
            <FileText size={16} aria-hidden="true" />
            <span>Quotations ({counts.total})</span>
          </button>

          <button
            type="button"
            role="tab"
            className="admin-tab"
            aria-selected={tab === 'catalog'}
            onClick={() => setTab('catalog')}
          >
            <Layers size={16} aria-hidden="true" />
            <span>Catalog &amp; Brands</span>
          </button>

          <button
            type="button"
            role="tab"
            className="admin-tab"
            aria-selected={tab === 'settings'}
            onClick={() => setTab('settings')}
          >
            <Settings size={16} aria-hidden="true" />
            <span>Store Settings</span>
          </button>
        </div>

        {tab === 'quotations' && (
          <section className="admin-panel" aria-label="Quotations management">
            {dbError && <div className="admin-error">{dbError}</div>}

            <div className="admin-toolbar">
              <div className="search-wrap" style={{ flex: 1, maxWidth: '28rem' }}>
                <Search size={18} className="search-wrap__icon" aria-hidden="true" />
                <label htmlFor="admin-search" className="sr-only">
                  Search quotations
                </label>
                <input
                  id="admin-search"
                  type="search"
                  className="field-input field-input--search"
                  placeholder="Search name, phone, item, ref…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="btn btn--primary btn--sm"
                disabled={enquiries.length === 0}
                onClick={() => exportAllEnquiriesToExcel(enquiries)}
              >
                <Download size={15} aria-hidden="true" />
                <span>Export All (.xlsx)</span>
              </button>
            </div>

            <div className="chip-strip" role="group" aria-label="Filter by status">
              {[
                { id: 'all', label: `All (${counts.total})` },
                { id: 'new', label: `New (${counts.new})` },
                { id: 'quoted', label: `Quoted (${counts.quoted})` },
                { id: 'completed', label: `Completed (${counts.completed})` },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="chip"
                  aria-pressed={statusFilter === item.id}
                  onClick={() => setStatusFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {filteredEnquiries.length === 0 ? (
              <div className="empty-state">
                <p>No quotations found matching your filter.</p>
              </div>
            ) : (
              <div className="admin-quote-list">
                {filteredEnquiries.map((entry) => {
                  const fullText = formatEnquiryText(entry);
                  const subject = `Quotation ${entry.refId} — ${entry.name}`;
                  const ownerGmailUrl = buildGmailComposeUrl(
                    storeSettings.ownerEmail || '',
                    subject,
                    fullText
                  );
                  const customerWa = entry.phone
                    ? `https://wa.me/${entry.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                        `Hello ${entry.name}, regarding your Samu Electricals enquiry (${entry.refId}): `
                      )}`
                    : null;
                  const noteValue =
                    noteDrafts[entry.id] !== undefined
                      ? noteDrafts[entry.id]
                      : entry.adminNote || '';

                  return (
                    <article key={entry.id} className="quote-row-card">
                      <div className="quote-row-card__head">
                        <div className="quote-row-card__meta">
                          <span className="quote-ref">{entry.refId}</span>
                          <span>{entry.timestamp}</span>
                          {entry.emailSent && (
                            <span className="status-badge status-badge--sent">Email Sent</span>
                          )}
                        </div>

                        <select
                          aria-label={`Status for ${entry.refId}`}
                          className="admin-status-select"
                          value={entry.status || 'new'}
                          onChange={(e) => handleStatusChange(entry.id, e.target.value)}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="quote-row-card__grid">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div className="quote-kv">
                            <strong>Name:</strong> {entry.name}
                          </div>
                          <div className="quote-kv">
                            <strong>Phone:</strong> {entry.phone}
                          </div>
                          {entry.email && (
                            <div className="quote-kv">
                              <strong>Email:</strong> {entry.email}
                            </div>
                          )}
                          <div className="quote-kv">
                            <strong>Requirement:</strong> {entry.requirement}
                          </div>
                          <div className="quote-kv">
                            <strong>Brand:</strong> {entry.brand || 'Any'} ·{' '}
                            <strong>Qty:</strong> {entry.quantity || 'To confirm'}
                          </div>
                        </div>

                        {entry.message && <div className="quote-msg">{entry.message}</div>}
                      </div>

                      <div className="quote-note-row">
                        <input
                          type="text"
                          className="field-input"
                          placeholder="Internal note (quoted amount, follow-up date…)"
                          value={noteValue}
                          onChange={(e) =>
                            setNoteDrafts((p) => ({ ...p, [entry.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          onClick={() => handleSaveNote(entry.id)}
                        >
                          <Save size={14} aria-hidden="true" />
                          <span>Save Note</span>
                        </button>
                      </div>

                      {rowStatusMsg[entry.id] && (
                        <div className="field-hint">{rowStatusMsg[entry.id]}</div>
                      )}

                      <div className="quote-actions">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          disabled={sendingEmailId === entry.id}
                          onClick={() => handleSendEmail(entry)}
                        >
                          <Mail size={14} aria-hidden="true" />
                          <span>
                            {sendingEmailId === entry.id ? 'Sending…' : 'Send to Email'}
                          </span>
                        </button>

                        <a
                          href={ownerGmailUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn--navy btn--sm"
                        >
                          <Mail size={14} aria-hidden="true" />
                          <span>Open Gmail</span>
                        </a>

                        {customerWa && (
                          <a
                            href={customerWa}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn--whatsapp btn--sm"
                          >
                            <MessageSquare size={14} aria-hidden="true" />
                            <span>WhatsApp</span>
                          </a>
                        )}

                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          onClick={() => exportEnquiryToExcel(entry)}
                        >
                          <Download size={14} aria-hidden="true" />
                          <span>Excel</span>
                        </button>

                        {confirmDeleteId === entry.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn--outline btn--sm"
                              onClick={() => handleDelete(entry.id)}
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              className="btn btn--outline btn--sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn--outline btn--sm"
                            onClick={() => setConfirmDeleteId(entry.id)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {tab === 'catalog' && (
          <AdminCatalogManager
            catalog={catalog}
            storeSettings={storeSettings}
            userUid={user.uid}
          />
        )}

        {tab === 'settings' && (
          <section className="admin-panel" aria-label="Store contact settings">
            <div>
              <h2>Store Contact Settings</h2>
              <p style={{ marginTop: '0.35rem' }}>
                Changes saved here update the Contact section, Footer, and Mobile Call / WhatsApp
                buttons on the live website immediately.
              </p>
            </div>

            {settingsMsg && (
              <div className="status-banner">
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>{settingsMsg}</span>
              </div>
            )}
            {settingsErr && <div className="admin-error">{settingsErr}</div>}

            <form onSubmit={handleSaveSettings}>
              <div className="admin-settings-grid">
                <div className="form-field">
                  <label htmlFor="set-phone" className="form-label">
                    Phone Number (Shown on Site)
                  </label>
                  <input
                    id="set-phone"
                    type="text"
                    className="field-input"
                    value={settingsForm.phoneDisplay}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, phoneDisplay: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="set-phone-raw" className="form-label">
                    Dial Number (for Call button)
                  </label>
                  <input
                    id="set-phone-raw"
                    type="tel"
                    className="field-input"
                    placeholder="+91XXXXXXXXXX"
                    value={settingsForm.phoneRaw}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, phoneRaw: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="set-wa-display" className="form-label">
                    WhatsApp Display Text
                  </label>
                  <input
                    id="set-wa-display"
                    type="text"
                    className="field-input"
                    value={settingsForm.whatsappDisplay}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, whatsappDisplay: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="set-wa-num" className="form-label">
                    WhatsApp Digits (Country code, no +)
                  </label>
                  <input
                    id="set-wa-num"
                    type="text"
                    className="field-input"
                    placeholder="91XXXXXXXXXX"
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, whatsappNumber: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="set-public-email" className="form-label">
                    Public Contact Email (Shown on Site)
                  </label>
                  <input
                    id="set-public-email"
                    type="email"
                    className="field-input"
                    value={settingsForm.publicEmail}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, publicEmail: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="set-owner-email" className="form-label">
                    Quotation Receiver Email
                  </label>
                  <input
                    id="set-owner-email"
                    type="email"
                    className="field-input"
                    placeholder="owner@example.com"
                    value={settingsForm.ownerEmail}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, ownerEmail: e.target.value }))
                    }
                  />
                  <span className="field-hint">
                    Incoming quotations email directly to this address (confirm 1-time FormSubmit
                    activation link on first send).
                  </span>
                </div>

                <div className="form-field form-field--full">
                  <label htmlFor="set-address" className="form-label">
                    Business Address
                  </label>
                  <textarea
                    id="set-address"
                    className="field-textarea"
                    value={settingsForm.address}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, address: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field form-field--full">
                  <label htmlFor="set-hours" className="form-label">
                    Business Hours
                  </label>
                  <input
                    id="set-hours"
                    type="text"
                    className="field-input"
                    value={settingsForm.hours}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, hours: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field form-field--full">
                  <label htmlFor="set-privacy" className="form-label">
                    Privacy Policy Description
                  </label>
                  <textarea
                    id="set-privacy"
                    className="field-textarea"
                    rows={4}
                    maxLength={6000}
                    value={settingsForm.privacyPolicy || ''}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, privacyPolicy: e.target.value }))
                    }
                  />
                  <span className="field-hint">
                    Shown when visitors click Privacy Policy in the footer.
                  </span>
                </div>

                <div className="form-field form-field--full">
                  <label htmlFor="set-terms" className="form-label">
                    Terms &amp; Conditions Description
                  </label>
                  <textarea
                    id="set-terms"
                    className="field-textarea"
                    rows={4}
                    maxLength={6000}
                    value={settingsForm.termsConditions || ''}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, termsConditions: e.target.value }))
                    }
                  />
                  <span className="field-hint">
                    Shown when visitors click Terms &amp; Conditions in the footer.
                  </span>
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn--primary" disabled={settingsBusy}>
                  <Save size={16} aria-hidden="true" />
                  <span>{settingsBusy ? 'Saving…' : 'Save Store Settings'}</span>
                </button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
