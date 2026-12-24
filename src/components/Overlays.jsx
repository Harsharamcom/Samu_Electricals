import React from 'react';
import { X, Trash2, Check, Send, Phone, MessageSquare, ArrowRight } from 'lucide-react';
import { siteConfig } from '../data/siteConfig';

export function QuoteBasketSheet({
  open,
  onClose,
  basket,
  submittedQuotes = [],
  onRemove,
  onProceed,
  onOpenAccount,
}) {
  if (!open) return null;
  const totalCount = basket.length + submittedQuotes.length;

  return (
    <div
      className="overlay overlay--right"
      role="dialog"
      aria-modal="true"
      aria-label="Quote list"
      onClick={onClose}
    >
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <h3>Quote List ({totalCount})</h3>
          <button type="button" className="btn btn--outline btn--icon" aria-label="Close" onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {totalCount === 0 ? (
          <p>Your quote list is empty. Browse products and select Enquire to add items here.</p>
        ) : (
          <>
            {basket.length > 0 && (
              <>
                <p className="eyebrow" style={{ marginBottom: '0.5rem' }}>
                  Pending Items ({basket.length})
                </p>
                <ul className="basket-list">
                  {basket.map((item) => (
                    <li key={item.id} className="basket-row">
                      <div>
                        <div className="basket-row__name">{item.name}</div>
                        <div className="basket-row__meta">
                          {item.category} · {item.brand}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn--outline btn--icon"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => onRemove(item.id)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    onProceed();
                    onClose();
                  }}
                >
                  <span>Load Into Enquiry</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </>
            )}

            {submittedQuotes.length > 0 && (
              <div style={{ marginTop: basket.length > 0 ? '1.25rem' : 0 }}>
                <p className="eyebrow" style={{ marginBottom: '0.5rem' }}>
                  Submitted Quotations ({submittedQuotes.length})
                </p>
                <ul className="basket-list">
                  {submittedQuotes.map((entry) => (
                    <li key={entry.id} className="basket-row">
                      <div>
                        <div className="basket-row__name">{entry.requirement}</div>
                        <div className="basket-row__meta">
                          {entry.refId} · {entry.timestamp} · {(entry.status || 'new').toUpperCase()}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                {onOpenAccount && (
                  <button
                    type="button"
                    className="btn btn--outline"
                    style={{ width: '100%' }}
                    onClick={onOpenAccount}
                  >
                    <span>View in My Account</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function ProductSpecModal({ product, onClose, onEnquire }) {
  if (!product) return null;

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <h3>{product.name}</h3>
          <button type="button" className="btn btn--outline btn--icon" aria-label="Close" onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <img src={product.image} alt={product.name} className="spec-img" width="560" height="350" />
        <p className="eyebrow">
          {product.category} · {product.brand}
        </p>
        <p>{product.desc}</p>

        <ul className="spec-list">
          {product.specs.map((spec) => (
            <li key={spec}>
              <Check size={16} className="icon-accent" aria-hidden="true" />
              <span>{spec}</span>
            </li>
          ))}
        </ul>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              onEnquire(product);
              onClose();
            }}
          >
            <Send size={16} aria-hidden="true" />
            <span>Enquire Now</span>
          </button>
          <button type="button" className="btn btn--outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function LegalModal({ type, storeSettings, onClose }) {
  if (!type) return null;
  const isPrivacy = type === 'privacy';
  const bodyText = isPrivacy
    ? storeSettings?.privacyPolicy || siteConfig.privacyPolicy
    : storeSettings?.termsConditions || siteConfig.termsConditions;

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label={isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <h3>{isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}</h3>
          <button type="button" className="btn btn--outline btn--icon" aria-label="Close" onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <p style={{ whiteSpace: 'pre-line' }}>{bodyText}</p>
        <div className="form-actions">
          <button type="button" className="btn btn--outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function Footer({ t, onNavigate, onOpenLegal }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <p className="site-footer__statement">{t.footer.statement}</p>
        <p className="site-footer__sub">{t.footer.sub}</p>

        <div className="site-footer__meta">
          <span>© 2026 {siteConfig.businessName}. All Rights Reserved.</span>
          <div className="site-footer__links">
            <button type="button" className="site-footer__link" onClick={() => onNavigate('home')}>
              Home
            </button>
            <button type="button" className="site-footer__link" onClick={() => onNavigate('products')}>
              {t.nav.products}
            </button>
            <button type="button" className="site-footer__link" onClick={() => onNavigate('planner')}>
              {t.nav.planner}
            </button>
            <button type="button" className="site-footer__link" onClick={() => onNavigate('brands')}>
              {t.nav.brands}
            </button>
            <button type="button" className="site-footer__link" onClick={() => onNavigate('services')}>
              {t.nav.services}
            </button>
            <button type="button" className="site-footer__link" onClick={() => onNavigate('contact')}>
              {t.nav.contact}
            </button>
            <button type="button" className="site-footer__link" onClick={() => onOpenLegal('privacy')}>
              {t.footer.privacy}
            </button>
            <button type="button" className="site-footer__link" onClick={() => onOpenLegal('terms')}>
              {t.footer.terms}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function MobileActionBar({ t, onNavigate, storeSettings }) {
  return (
    <div className="mobile-bar" role="navigation" aria-label="Quick actions">
      <div className="mobile-bar__grid">
        {storeSettings.phoneRaw ? (
          <a href={`tel:${storeSettings.phoneRaw}`} className="mobile-bar__btn mobile-bar__btn--call">
            <Phone size={15} aria-hidden="true" />
            <span>{t.mobileBar.call}</span>
          </a>
        ) : (
          <button
            type="button"
            className="mobile-bar__btn mobile-bar__btn--call"
            onClick={() => onNavigate('contact')}
          >
            <Phone size={15} aria-hidden="true" />
            <span>{t.mobileBar.call}</span>
          </button>
        )}

        {storeSettings.whatsappNumber ? (
          <a
            href={`https://wa.me/${storeSettings.whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mobile-bar__btn mobile-bar__btn--wa"
          >
            <MessageSquare size={15} aria-hidden="true" />
            <span>{t.mobileBar.whatsapp}</span>
          </a>
        ) : (
          <button
            type="button"
            className="mobile-bar__btn mobile-bar__btn--wa"
            onClick={() => onNavigate('enquiry')}
          >
            <MessageSquare size={15} aria-hidden="true" />
            <span>{t.mobileBar.whatsapp}</span>
          </button>
        )}

        <button
          type="button"
          className="mobile-bar__btn mobile-bar__btn--quote"
          onClick={() => onNavigate('enquiry')}
        >
          <Send size={15} aria-hidden="true" />
          <span>{t.mobileBar.quote}</span>
        </button>
      </div>
    </div>
  );
}
