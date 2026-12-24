import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Download,
  ClipboardCopy,
  Check,
  MessageSquare,
  Mail,
  MapPin,
  Phone,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { siteConfig } from '../data/siteConfig';
import { exportEnquiryToExcel } from '../utils/excelExport';
import { isFirebaseConfigured } from '../services/firebase';
import {
  createEnquiryRecord,
  dispatchQuotationEmail,
  formatEnquiryText,
} from '../services/storeService';

export function EnquirySection({ t, brands, prefill, storeSettings, currentUser, userProfile }) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    requirement: '',
    brand: 'Any Preferred Brand',
    quantity: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    setForm((prev) => ({
      ...prev,
      name: prev.name || userProfile?.name || '',
      phone: prev.phone || userProfile?.phone || '',
      email: prev.email || currentUser.email || '',
    }));
  }, [currentUser, userProfile]);

  useEffect(() => {
    if (!prefill) return;
    setResult(null);
    setForm((prev) => ({
      ...prev,
      requirement: prefill.requirement || prev.requirement,
      brand: prefill.brand || prev.brand,
      message: prefill.message || prev.message,
    }));
  }, [prefill]);

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = t.enquiry.errors.name;
    if (!/^[0-9+\-\s]{8,15}$/.test(form.phone.trim())) next.phone = t.enquiry.errors.phone;
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = t.enquiry.errors.email;
    }
    if (!form.requirement.trim()) next.requirement = t.enquiry.errors.requirement;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const entry = {
      refId: `SE-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
      ...form,
    };

    setSubmitting(true);
    let savedToDb = false;
    let docId = null;
    let sentRemotely = false;
    let emailReason = 'missing-email';

    try {
      if (storeSettings.ownerEmail) {
        const emailRes = await dispatchQuotationEmail(entry, storeSettings.ownerEmail);
        sentRemotely = emailRes.ok;
        emailReason = emailRes.reason;
      }

      if (isFirebaseConfigured) {
        docId = await createEnquiryRecord({
          ...entry,
          emailSent: sentRemotely,
          userId: currentUser?.uid || '',
        });
        savedToDb = Boolean(docId);
      }
    } catch {
      // Keep clean summary view with manual email / Excel options
    } finally {
      setSubmitting(false);
    }

    setResult({ entry, savedToDb, sentRemotely, emailReason });
  };

  const formattedText = result ? formatEnquiryText(result.entry) : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const mailHref =
    result && storeSettings.ownerEmail
      ? `mailto:${storeSettings.ownerEmail}?subject=${encodeURIComponent(
          `Enquiry: ${result.entry.requirement} (${result.entry.name})`
        )}&body=${encodeURIComponent(formattedText)}`
      : null;

  const waHref =
    result && storeSettings.whatsappNumber
      ? `https://wa.me/${storeSettings.whatsappNumber}?text=${encodeURIComponent(formattedText)}`
      : null;

  return (
    <section id="enquiry" className="section section--navy">
      <div className="container enquiry-layout">
        <div className="enquiry-info">
          <span className="eyebrow eyebrow--on-dark">{t.enquiry.eyebrow}</span>
          <h1 className="section-title" style={{ color: 'var(--color-ink-on-dark)' }}>
            {t.enquiry.title}
          </h1>
          <p className="section-lede">{t.enquiry.lede}</p>

          <div className="privacy-note">
            <ShieldCheck size={20} className="icon-accent-dark" aria-hidden="true" />
            <div>
              <div className="privacy-note__title">{t.enquiry.privacyTitle}</div>
              <div className="privacy-note__body">{t.enquiry.privacyBody}</div>
            </div>
          </div>
        </div>

        <div className="enquiry-panel">
          {result ? (
            <div className="summary-stack">
              <div className="status-banner">
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>
                  {result.sentRemotely
                    ? 'Quotation Sent Directly to Email'
                    : result.savedToDb
                    ? t.enquiry.sentTitle
                    : t.enquiry.readyTitle}
                </span>
              </div>
              <p>
                {result.sentRemotely
                  ? `Your quotation (${result.entry.refId}) has been sent directly to ${storeSettings.ownerEmail} and saved securely.`
                  : result.emailReason === 'pending-activation' && storeSettings.ownerEmail
                  ? `Your enquiry is saved. Please confirm the 1-time FormSubmit activation link sent to ${storeSettings.ownerEmail}, or use Send via Email below.`
                  : result.savedToDb
                  ? t.enquiry.sentSub
                  : t.enquiry.readySub}
              </p>

              <div className="summary-box">{formattedText}</div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => exportEnquiryToExcel(result.entry)}
                >
                  <Download size={16} aria-hidden="true" />
                  <span>{t.enquiry.excelBtn}</span>
                </button>

                <button type="button" className="btn btn--outline" onClick={handleCopy}>
                  {copied ? <Check size={16} aria-hidden="true" /> : <ClipboardCopy size={16} aria-hidden="true" />}
                  <span>{copied ? t.enquiry.copiedBtn : t.enquiry.copyBtn}</span>
                </button>

                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--whatsapp"
                  >
                    <MessageSquare size={16} aria-hidden="true" />
                    <span>{t.enquiry.whatsappBtn}</span>
                  </a>
                )}

                {mailHref && (
                  <a href={mailHref} className="btn btn--navy">
                    <Mail size={16} aria-hidden="true" />
                    <span>{t.enquiry.emailBtn}</span>
                  </a>
                )}

                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => setResult(null)}
                >
                  {t.enquiry.resetBtn}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="enq-name" className="form-label">
                    {t.enquiry.name} *
                  </label>
                  <input
                    id="enq-name"
                    type="text"
                    className="field-input"
                    autoComplete="name"
                    value={form.name}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby="enq-err-name"
                    onChange={(e) => {
                      setForm((p) => ({ ...p, name: e.target.value }));
                      setErrors((p) => ({ ...p, name: '' }));
                    }}
                  />
                  <span id="enq-err-name" className="field-error">
                    {errors.name || ''}
                  </span>
                </div>

                <div className="form-field">
                  <label htmlFor="enq-phone" className="form-label">
                    {t.enquiry.phone} *
                  </label>
                  <input
                    id="enq-phone"
                    type="tel"
                    className="field-input"
                    autoComplete="tel"
                    value={form.phone}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby="enq-err-phone"
                    onChange={(e) => {
                      setForm((p) => ({ ...p, phone: e.target.value }));
                      setErrors((p) => ({ ...p, phone: '' }));
                    }}
                  />
                  <span id="enq-err-phone" className="field-error">
                    {errors.phone || ''}
                  </span>
                </div>

                <div className="form-field">
                  <label htmlFor="enq-email" className="form-label">
                    {t.enquiry.email}
                  </label>
                  <input
                    id="enq-email"
                    type="email"
                    className="field-input"
                    autoComplete="email"
                    value={form.email}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby="enq-err-email"
                    onChange={(e) => {
                      setForm((p) => ({ ...p, email: e.target.value }));
                      setErrors((p) => ({ ...p, email: '' }));
                    }}
                  />
                  <span id="enq-err-email" className="field-error">
                    {errors.email || ''}
                  </span>
                </div>

                <div className="form-field">
                  <label htmlFor="enq-brand" className="form-label">
                    {t.enquiry.brand}
                  </label>
                  <select
                    id="enq-brand"
                    className="field-select"
                    value={form.brand}
                    onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                  >
                    <option value="Any Preferred Brand">Any Preferred Brand</option>
                    {brands.map((b) => (
                      <option key={b.id || b.name} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <span className="field-error" aria-hidden="true" />
                </div>

                <div className="form-field">
                  <label htmlFor="enq-req" className="form-label">
                    {t.enquiry.requirement} *
                  </label>
                  <input
                    id="enq-req"
                    type="text"
                    className="field-input"
                    value={form.requirement}
                    aria-invalid={Boolean(errors.requirement)}
                    aria-describedby="enq-err-req"
                    onChange={(e) => {
                      setForm((p) => ({ ...p, requirement: e.target.value }));
                      setErrors((p) => ({ ...p, requirement: '' }));
                    }}
                  />
                  <span id="enq-err-req" className="field-error">
                    {errors.requirement || ''}
                  </span>
                </div>

                <div className="form-field">
                  <label htmlFor="enq-qty" className="form-label">
                    {t.enquiry.quantity}
                  </label>
                  <input
                    id="enq-qty"
                    type="text"
                    className="field-input"
                    value={form.quantity}
                    onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                  />
                  <span className="field-error" aria-hidden="true" />
                </div>

                <div className="form-field form-field--full">
                  <label htmlFor="enq-msg" className="form-label">
                    {t.enquiry.message}
                  </label>
                  <textarea
                    id="enq-msg"
                    className="field-textarea"
                    value={form.message}
                    onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn--primary" disabled={submitting}>
                  {submitting ? t.enquiry.submitting : t.enquiry.submit}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export function ContactSection({ t, storeSettings }) {
  return (
    <section id="contact" className="section section--surface">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">{t.contact.eyebrow}</span>
          <h2 className="section-title">{t.contact.title}</h2>
          <p className="section-lede">{t.contact.lede}</p>
        </div>

        <div className="contact-layout">
          <ul className="nap-list">
            <li className="nap-row">
              <MapPin size={20} className="nap-icon" aria-hidden="true" />
              <div>
                <div className="nap-label">Address</div>
                <div className="nap-val">{storeSettings.address}</div>
              </div>
            </li>
            <li className="nap-row">
              <Phone size={20} className="nap-icon" aria-hidden="true" />
              <div>
                <div className="nap-label">Phone</div>
                <div className="nap-val">
                  {storeSettings.phoneRaw ? (
                    <a href={`tel:${storeSettings.phoneRaw}`}>{storeSettings.phoneDisplay}</a>
                  ) : (
                    storeSettings.phoneDisplay
                  )}
                </div>
              </div>
            </li>
            <li className="nap-row">
              <Mail size={20} className="nap-icon" aria-hidden="true" />
              <div>
                <div className="nap-label">Email</div>
                <div className="nap-val">
                  {storeSettings.publicEmail && !storeSettings.publicEmail.startsWith('[') ? (
                    <a href={`mailto:${storeSettings.publicEmail}`}>{storeSettings.publicEmail}</a>
                  ) : (
                    storeSettings.publicEmail
                  )}
                </div>
              </div>
            </li>
            <li className="nap-row">
              <Clock size={20} className="nap-icon" aria-hidden="true" />
              <div>
                <div className="nap-label">Business Hours</div>
                <div className="nap-val">{storeSettings.hours}</div>
              </div>
            </li>
            <li className="nap-row">
              <MessageSquare size={20} className="nap-icon" aria-hidden="true" />
              <div>
                <div className="nap-label">WhatsApp</div>
                <div className="nap-val">
                  {storeSettings.whatsappNumber ? (
                    <a
                      href={`https://wa.me/${storeSettings.whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {storeSettings.whatsappDisplay}
                    </a>
                  ) : (
                    storeSettings.whatsappDisplay
                  )}
                </div>
              </div>
            </li>
          </ul>

          <div className="map-panel">
            <div className="map-panel__bar">
              <span>{t.contact.mapTitle}</span>
              <a
                href={siteConfig.mapDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--outline btn--sm"
              >
                <span>{t.contact.directions}</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
            <iframe
              src={siteConfig.mapEmbedUrl}
              title="Samu Electricals location map"
              className="map-panel__frame"
              loading="lazy"
              allow="accelerometer; gyroscope"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
