import React from 'react';
import { ArrowRight, ShieldCheck, Package, Headphones, CheckCircle2 } from 'lucide-react';

const trustIcons = [ShieldCheck, Package, Headphones, CheckCircle2];

export function Hero({ t, storeSettings, onNavigate }) {
  const heroImg = storeSettings?.heroImage || './images/hero-showroom.jpg';
  return (
    <>
      <section id="home" className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <span className="eyebrow eyebrow--on-dark">{t.hero.eyebrow}</span>
            <h1 className="hero__title">{t.hero.title}</h1>
            <p className="hero__lede">{t.hero.lede}</p>

            <div className="hero__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onNavigate('products')}
              >
                <span>{t.hero.ctaPrimary}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="btn btn--outline-dark"
                onClick={() => onNavigate('enquiry')}
              >
                <span>{t.hero.ctaSecondary}</span>
              </button>
            </div>
          </div>

          <figure className="hero__figure">
            <img
              src={heroImg}
              alt="Samu Electricals showroom display of modular switches, wires, LED panels and circuit breakers"
              className="hero__img"
              width="640"
              height="480"
              fetchPriority="high"
            />
            <figcaption className="hero__caption">
              <span className="hero__caption-title">{t.hero.captionTitle}</span>
              <span className="hero__caption-sub">{t.hero.captionSub}</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <div className="trust-strip" role="region" aria-label="Highlights">
        <div className="container trust-strip__grid">
          {t.hero.trustItems.map((label, idx) => {
            const Icon = trustIcons[idx % trustIcons.length];
            return (
              <div key={label} className="trust-strip__item">
                <Icon size={18} className="trust-strip__icon" aria-hidden="true" />
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
