import React, { useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LogOut,
  Download,
  Save,
  CheckCircle2,
  User,
  FileText,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { auth, isFirebaseConfigured } from '../services/firebase';
import {
  saveUserProfile,
  subscribeUserEnquiries,
} from '../services/storeService';
import { exportEnquiryToExcel } from '../utils/excelExport';
import { BrandMark } from './Header';

export function AccountPage({ user, userProfile, isAdminUser, onOpenAdmin, onProfileUpdated, onBack, onStartEnquiry }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState('quotations');
  const [myEnquiries, setMyEnquiries] = useState([]);
  const [listError, setListError] = useState('');

  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [profileBusy, setProfileBusy] = useState(false);

  useEffect(() => {
    setProfileForm({
      name: userProfile?.name || '',
      phone: userProfile?.phone || '',
    });
  }, [userProfile]);

  useEffect(() => {
    if (!user || !isFirebaseConfigured) {
      setMyEnquiries([]);
      return undefined;
    }
    setListError('');
    return subscribeUserEnquiries(
      user.uid,
      (rows) => setMyEnquiries(rows),
      () => setListError('Could not load your enquiries right now. Please try again in a moment.')
    );
  }, [user]);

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
    if (!authEmail.trim() || !authPassword) {
      setAuthError('Enter both email and password.');
      return;
    }
    setAuthBusy(true);
    try {
      await signInWithEmailAndPassword(auth, authEmail.trim(), authPassword);
      setAuthPassword('');
    } catch {
      setAuthError('Invalid email or password.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');
    if (!signupName.trim()) {
      setAuthError('Enter your full name.');
      return;
    }
    if (!authEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authEmail.trim())) {
      setAuthError('Enter a valid email address.');
      return;
    }
    if (authPassword.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    setAuthBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, authEmail.trim(), authPassword);
      const profile = {
        name: signupName.trim(),
        phone: signupPhone.trim(),
        email: authEmail.trim(),
      };
      await saveUserProfile(cred.user.uid, profile, true);
      if (onProfileUpdated) onProfileUpdated({ uid: cred.user.uid, ...profile });
      setAuthPassword('');
    } catch (err) {
      if (err?.code === 'auth/email-already-in-use') {
        setAuthError('This email is already registered. Please sign in instead.');
      } else {
        setAuthError('Could not create account. Check your details and try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleReset = async () => {
    setAuthError('');
    setAuthInfo('');
    if (!authEmail.trim()) {
      setAuthError('Enter your email address first.');
      return;
    }
    setAuthBusy(true);
    try {
      await sendPasswordResetEmail(auth, authEmail.trim());
      setAuthInfo('If this email is registered, a password reset link has been sent.');
    } catch {
      setAuthError('Could not send password reset email.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    if (!profileForm.name.trim()) {
      setProfileErr('Name is required.');
      return;
    }
    setProfileBusy(true);
    try {
      const next = {
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
        email: user.email || '',
      };
      await saveUserProfile(user.uid, next, !userProfile);
      if (onProfileUpdated) onProfileUpdated({ uid: user.uid, ...next });
      setProfileMsg('Profile updated.');
    } catch {
      setProfileErr('Could not save profile.');
    } finally {
      setProfileBusy(false);
    }
  };

  const renderTopbar = (showSignOut = false) => (
    <header className="admin-topbar">
      <div className="container admin-topbar__inner">
        <span className="admin-topbar__brand">
          <BrandMark />
          <span>Samu Electricals · Account</span>
        </span>
        <div className="admin-topbar__actions">
          {isAdminUser && (
            <button type="button" className="btn btn--outline-dark btn--sm" onClick={onOpenAdmin}>
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Admin</span>
            </button>
          )}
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

  if (!isFirebaseConfigured) {
    return (
      <div className="admin-shell">
        {renderTopbar(false)}
        <main className="container admin-auth-wrap">
          <div className="admin-auth-card">
            <h1 style={{ fontSize: '1.5rem' }}>Account Unavailable</h1>
            <p>Customer login is temporarily unavailable. You can still submit an enquiry directly on the website.</p>
            <button type="button" className="btn btn--navy" onClick={onBack}>
              Back to Website
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-shell">
        {renderTopbar(false)}
        <main className="container admin-auth-wrap">
          <div className="admin-auth-card">
            <div>
              <span className="eyebrow">Customer Account</span>
              <h1 style={{ fontSize: '1.55rem', marginTop: '0.35rem' }}>
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </h1>
              <p style={{ marginTop: '0.35rem', fontSize: '0.9rem' }}>
                Track your submitted electrical quotations and auto-fill future enquiry forms.
              </p>
            </div>

            <div className="admin-tabs" role="tablist" aria-label="Account mode" style={{ paddingBottom: '0.75rem' }}>
              <button
                type="button"
                role="tab"
                className="admin-tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setAuthError('');
                  setAuthInfo('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                className="admin-tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setAuthError('');
                  setAuthInfo('');
                }}
              >
                Sign Up
              </button>
            </div>

            {authError && <div className="admin-error">{authError}</div>}
            {authInfo && <div className="admin-info">{authInfo}</div>}

            {mode === 'login' ? (
              <form className="admin-auth-form" onSubmit={handleLogin} noValidate>
                <div className="form-field">
                  <label htmlFor="usr-email" className="form-label">Email</label>
                  <input
                    id="usr-email"
                    type="email"
                    autoComplete="email"
                    className="field-input"
                    data-enter-required="true"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    onKeyDown={handleEnterFocus}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="usr-pw" className="form-label">Password</label>
                  <div className="admin-pw-wrap">
                    <input
                      id="usr-pw"
                      type={showPw ? 'text' : 'password'}
                      autoComplete="current-password"
                      className="field-input"
                      data-enter-required="true"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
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
                <button type="button" className="btn btn--outline btn--sm" disabled={authBusy} onClick={handleReset}>
                  Forgot password?
                </button>
              </form>
            ) : (
              <form className="admin-auth-form" onSubmit={handleSignup} noValidate>
                <div className="form-field">
                  <label htmlFor="reg-name" className="form-label">Full Name *</label>
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    className="field-input"
                    data-enter-required="true"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    onKeyDown={handleEnterFocus}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="reg-phone" className="form-label">Phone Number</label>
                  <input
                    id="reg-phone"
                    type="tel"
                    autoComplete="tel"
                    className="field-input"
                    value={signupPhone}
                    onChange={(e) => setSignupPhone(e.target.value)}
                    onKeyDown={handleEnterFocus}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="reg-email" className="form-label">Email *</label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    className="field-input"
                    data-enter-required="true"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    onKeyDown={handleEnterFocus}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="reg-pw" className="form-label">Password (min 6 chars) *</label>
                  <div className="admin-pw-wrap">
                    <input
                      id="reg-pw"
                      type={showPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="field-input"
                      data-enter-required="true"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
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
                  {authBusy ? 'Creating account…' : 'Create Account'}
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      {renderTopbar(true)}
      <main className="container admin-main">
        <div>
          <span className="eyebrow">Welcome</span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', marginTop: '0.25rem' }}>
            {userProfile?.name || user.email}
          </h1>
        </div>

        <div className="admin-tabs" role="tablist" aria-label="Account sections">
          <button
            type="button"
            role="tab"
            className="admin-tab"
            aria-selected={tab === 'quotations'}
            onClick={() => setTab('quotations')}
          >
            <FileText size={16} aria-hidden="true" />
            <span>My Quotations ({myEnquiries.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            className="admin-tab"
            aria-selected={tab === 'profile'}
            onClick={() => setTab('profile')}
          >
            <User size={16} aria-hidden="true" />
            <span>Profile</span>
          </button>
        </div>

        {tab === 'quotations' && (
          <section className="admin-panel" aria-label="My quotations">
            {listError && <div className="admin-error">{listError}</div>}

            {myEnquiries.length === 0 ? (
              <div className="empty-state">
                <p>You have not submitted any enquiries under this account yet.</p>
                <button type="button" className="btn btn--primary btn--sm" onClick={onStartEnquiry}>
                  <Send size={15} aria-hidden="true" />
                  <span>Submit an Enquiry</span>
                </button>
              </div>
            ) : (
              <div className="admin-quote-list">
                {myEnquiries.map((entry) => (
                  <article key={entry.id} className="quote-row-card">
                    <div className="quote-row-card__head">
                      <div className="quote-row-card__meta">
                        <span className="quote-ref">{entry.refId}</span>
                        <span>{entry.timestamp}</span>
                      </div>
                      <span className="status-badge">
                        {(entry.status || 'new').toUpperCase()}
                      </span>
                    </div>

                    <div className="quote-kv">
                      <strong>Requirement:</strong> {entry.requirement}
                    </div>
                    <div className="quote-kv">
                      <strong>Brand:</strong> {entry.brand || 'Any'} ·{' '}
                      <strong>Qty:</strong> {entry.quantity || 'To confirm'}
                    </div>
                    {entry.message && <div className="quote-msg">{entry.message}</div>}

                    <div className="quote-actions">
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => exportEnquiryToExcel(entry)}
                      >
                        <Download size={14} aria-hidden="true" />
                        <span>Download Excel</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'profile' && (
          <section className="admin-panel" aria-label="Profile settings">
            <h2>Profile Details</h2>
            {profileMsg && (
              <div className="status-banner">
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>{profileMsg}</span>
              </div>
            )}
            {profileErr && <div className="admin-error">{profileErr}</div>}

            <form onSubmit={handleSaveProfile}>
              <div className="admin-settings-grid">
                <div className="form-field">
                  <label htmlFor="prof-name" className="form-label">Full Name *</label>
                  <input
                    id="prof-name"
                    type="text"
                    className="field-input"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="prof-phone" className="form-label">Phone Number</label>
                  <input
                    id="prof-phone"
                    type="tel"
                    className="field-input"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="form-field form-field--full">
                  <label htmlFor="prof-email" className="form-label">Email</label>
                  <input
                    id="prof-email"
                    type="email"
                    className="field-input"
                    value={user.email || ''}
                    disabled
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn--primary" disabled={profileBusy}>
                  <Save size={16} aria-hidden="true" />
                  <span>{profileBusy ? 'Saving…' : 'Save Profile'}</span>
                </button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
