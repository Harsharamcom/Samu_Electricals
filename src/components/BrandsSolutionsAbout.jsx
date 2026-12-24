import React, { useState } from 'react';
import { Check, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { solutions, faqs } from '../data/catalog';

export function BrandsSection({ t, brands }) {
  return (
    <section id="brands" className="section section--surface">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">{t.brands.eyebrow}</span>
          <h1 className="section-title">{t.brands.title}</h1>
          <p className="section-lede">{t.brands.lede}</p>
        </div>

        <div className="ledger-grid">
          {brands.map((b) => (
            <div key={b.id || b.name} className="ledger-row">
              <span className="ledger-row__name">{b.name}</span>
              <span className="ledger-row__focus">{b.focus}</span>
            </div>
          ))}
        </div>

        <p className="footnote">{t.brands.disclaimer}</p>
      </div>
    </section>
  );
}

export function ServicesSection({ t }) {
  return (
    <section id="services" className="section section--surface">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">{t.services.eyebrow}</span>
          <h1 className="section-title">{t.services.title}</h1>
          <p className="section-lede">{t.services.lede}</p>
        </div>

        <div className="solution-rows">
          {solutions.map((item) => (
            <div key={item.num} className="solution-row">
              <span className="solution-row__num">{item.num}</span>
              <div>
                <h2 className="solution-row__title">{item.title}</h2>
                <p>{item.desc}</p>
              </div>
              <ul className="solution-row__points">
                {item.points.map((pt) => (
                  <li key={pt}>
                    <Check size={16} className="icon-accent" aria-hidden="true" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutSection({ t, storeSettings, onNavigate }) {
  const aboutImg = storeSettings?.aboutImage || './images/electrical-fittings.jpg';

  return (
    <section id="about" className="section section--paper-2">
      <div className="container about-grid">
        <div className="about-media">
          <img
            src={aboutImg}
            alt="Samu Electricals electrical fittings, conduits, switches, and installation accessories"
            loading="lazy"
            width="640"
            height="480"
          />
        </div>

        <div className="about-body">
          <span className="eyebrow">{t.about.eyebrow}</span>
          <h2 className="section-title">{t.about.title}</h2>
          <p>{t.about.p1}</p>
          <p>{t.about.p2}</p>

          <ul className="about-points">
            {t.about.points.map((pt) => (
              <li key={pt}>
                <Check size={16} className="icon-accent" aria-hidden="true" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className="btn btn--navy"
            onClick={() => onNavigate('products')}
          >
            <span>{t.about.cta}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

export function FaqSection({ t, isPage = false }) {
  const [openFaq, setOpenFaq] = useState(0);
  const Heading = isPage ? 'h1' : 'h2';

  return (
    <section id="faq" className="section section--surface">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">{t.faq.eyebrow}</span>
          <Heading className="section-title">{t.faq.title}</Heading>
        </div>

        <div className="faq-list">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="faq-item">
                <button
                  type="button"
                  className="faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                >
                  <span>{item.q}</span>
                  {isOpen ? (
                    <ChevronUp size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                  ) : (
                    <ChevronDown size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                  )}
                </button>
                {isOpen && <div className="faq-answer">{item.a}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
