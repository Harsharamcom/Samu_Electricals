import React, { useEffect, useState } from 'react';
import { Menu, X, ShoppingBag, ChevronRight, User, ShieldCheck } from 'lucide-react';
import { siteConfig } from '../data/siteConfig';

export function BrandMark() {
  return (
    <svg
      className="brand-mark__icon"
      viewBox="0 0 40 40"
      width="38"
      height="38"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="9" fill="#102A43" />
      <path
        d="M11.5 14.5C11.5 11 14.9 8.7 20 8.7c4.5 0 7.5 1.7 8.4 4.7l-4.4 1.3c-.5-1.3-1.8-2.1-4.1-2.1-2.2 0-3.6.7-3.6 2 0 1.1.9 1.7 3.5 2.1l2 .4c5 .9 7.4 2.8 7.4 6.5 0 4-3.4 6.5-9 6.5-5 0-8.4-1.8-9.3-5.1l4.6-1.2c.6 1.7 2.1 2.6 4.7 2.6 2.5 0 3.9-.8 3.9-2.2 0-1.2-.9-1.8-3.6-2.3l-1.9-.4c-4.7-.9-7.1-2.8-7.1-6.9Z"
        fill="#D99A2B"
      />
      <rect x="9" y="32" width="22" height="2.6" rx="1.3" fill="#F8FAFC" />
    </svg>
  );
}

export function Header({
  t,
  lang,
  onToggleLang,
  basketCount,
  onOpenBasket,
  activeRoute,
  onNavigate,
  currentUser,
  isAdminUser,
  onOpenAccount,
  onOpenAdmin,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { id: 'products', label: t.nav.products },
    { id: 'planner', label: t.nav.planner },
    { id: 'brands', label: t.nav.brands },
    { id: 'services', label: t.nav.services },
    { id: 'contact', label: t.nav.contact },
  ];

  const handleLink = (id) => {
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        {t.skip}
      </a>

      <header className={`site-nav ${scrolled ? 'site-nav--scrolled' : ''}`}>
        <div className="container site-nav__inner">
          <a
            href="#home"
            className="brand-mark"
            onClick={(e) => {
              e.preventDefault();
              handleLink('home');
            }}
          >
            <BrandMark />
            <span className="brand-mark__text">
              <span className="brand-mark__name">{siteConfig.businessName}</span>
              <span className="brand-mark__sub">{siteConfig.subtitle}</span>
            </span>
          </a>

          <nav aria-label="Primary">
            <ul className="nav-links">
              {links.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`nav-links__btn ${activeRoute === item.id ? 'nav-links__btn--active' : ''}`}
                    aria-current={activeRoute === item.id ? 'page' : undefined}
                    onClick={() => handleLink(item.id)}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="site-nav__actions">
            <button
              type="button"
              className="lang-toggle lang-toggle--top"
              aria-label={lang === 'en' ? 'Switch to Tamil' : 'Switch to English'}
              onClick={() => onToggleLang(lang === 'en' ? 'ta' : 'en')}
            >
              {lang === 'en' ? 'தமிழ்' : 'EN'}
            </button>

            {isAdminUser && (
              <button
                type="button"
                className="btn btn--navy btn--sm nav-account-btn"
                onClick={onOpenAdmin}
              >
                <ShieldCheck size={15} aria-hidden="true" />
                <span>Admin</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn--outline btn--sm nav-account-btn"
              onClick={onOpenAccount}
            >
              <User size={15} aria-hidden="true" />
              <span>{currentUser ? (lang === 'ta' ? 'கணக்கு' : 'Account') : (lang === 'ta' ? 'உள்நுழை' : 'Login')}</span>
            </button>

            <button
              type="button"
              className="btn btn--primary btn--sm nav-quote-btn"
              onClick={onOpenBasket}
            >
              <ShoppingBag size={16} aria-hidden="true" />
              <span>{t.nav.quote}</span>
              <span className="quote-count tabular">{basketCount}</span>
            </button>

            <button
              type="button"
              className="menu-toggle"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={22} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="overlay overlay--right"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          onClick={() => setMenuOpen(false)}
        >
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="panel-head">
              <span className="brand-mark">
                <BrandMark />
                <span className="brand-mark__name">{siteConfig.businessName}</span>
              </span>
              <button
                type="button"
                className="btn btn--outline btn--icon"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <ul className="drawer-links">
              {[
                { id: 'home', label: t.nav.home },
                ...links,
              ].map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={activeRoute === item.id ? 'page' : undefined}
                    onClick={() => handleLink(item.id)}
                  >
                    <span>{item.label}</span>
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>

            {isAdminUser && (
              <button
                type="button"
                className="btn btn--navy"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAdmin();
                }}
              >
                <ShieldCheck size={18} aria-hidden="true" />
                <span>Admin Dashboard</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn--outline"
              onClick={() => {
                setMenuOpen(false);
                onOpenAccount();
              }}
            >
              <User size={18} aria-hidden="true" />
              <span>{currentUser ? (lang === 'ta' ? 'என் கணக்கு' : 'My Account') : (lang === 'ta' ? 'உள்நுழை / பதிவு' : 'Login / Sign Up')}</span>
            </button>

            <button
              type="button"
              className="btn btn--outline"
              onClick={() => {
                onToggleLang(lang === 'en' ? 'ta' : 'en');
                setMenuOpen(false);
              }}
            >
              <span>{lang === 'en' ? 'தமிழ் மொழிக்கு மாற்றுக' : 'Switch to English'}</span>
            </button>

            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setMenuOpen(false);
                onOpenBasket();
              }}
            >
              <ShoppingBag size={18} aria-hidden="true" />
              <span>
                {t.nav.quote} ({basketCount})
              </span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
