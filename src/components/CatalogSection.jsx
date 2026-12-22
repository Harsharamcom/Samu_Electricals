import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, Eye, Plus, Check } from 'lucide-react';

export function CatalogSection({
  t,
  categories,
  brands,
  products,
  selectedCategory,
  onSelectCategory,
  basket,
  onToggleBasket,
  onViewProduct,
}) {
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      if (
        q &&
        !(
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.desc.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });
  }, [products, selectedCategory, selectedBrand, search]);

  const jumpToCategory = (categoryId) => {
    onSelectCategory(categoryId);
    const el = document.getElementById('catalogue');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <section id="products" className="section section--surface">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{t.categories.eyebrow}</span>
            <h2 className="section-title">{t.categories.title}</h2>
            <p className="section-lede">{t.categories.lede}</p>
          </div>

          <div className="category-grid">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className="cat-card"
                onClick={() => jumpToCategory(cat.id)}
              >
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="cat-card__img"
                  style={{ objectPosition: cat.imagePos }}
                  loading="lazy"
                  width="480"
                  height="360"
                />
                <span className="cat-card__body">
                  <span className="cat-card__title">{cat.name}</span>
                  <span className="cat-card__desc">{cat.summary}</span>
                  <span className="cat-card__link">
                    <span>{t.categories.viewLabel}</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="catalogue" className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{t.catalogue.eyebrow}</span>
            <h2 className="section-title">{t.catalogue.title}</h2>
            <p className="section-lede">{t.catalogue.lede}</p>
          </div>

          <div className="catalog-toolbar">
            <div className="catalog-search-row">
              <div className="search-wrap">
                <Search size={18} className="search-wrap__icon" aria-hidden="true" />
                <label htmlFor="product-search" className="sr-only">
                  {t.catalogue.searchPlaceholder}
                </label>
                <input
                  id="product-search"
                  type="search"
                  className="field-input field-input--search"
                  placeholder={t.catalogue.searchPlaceholder}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="brand-filter" className="sr-only">
                  {t.catalogue.allBrands}
                </label>
                <select
                  id="brand-filter"
                  className="field-select"
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                >
                  <option value="all">{t.catalogue.allBrands}</option>
                  {brands.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="chip-strip" role="group" aria-label="Product category filters">
              <button
                type="button"
                className="chip"
                aria-pressed={selectedCategory === 'all'}
                onClick={() => onSelectCategory('all')}
              >
                {t.catalogue.allCategories}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className="chip"
                  aria-pressed={selectedCategory === cat.id}
                  onClick={() => onSelectCategory(cat.id)}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">
              <p>{t.catalogue.empty}</p>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => {
                  setSearch('');
                  setSelectedBrand('all');
                  onSelectCategory('all');
                }}
              >
                {t.catalogue.reset}
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {filtered.map((product) => {
                const inList = basket.some((item) => item.id === product.id);
                return (
                  <article key={product.id} className="product-card">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="product-card__img"
                      loading="lazy"
                      width="480"
                      height="360"
                    />
                    <div className="product-card__body">
                      <div className="product-card__top">
                        <span>{product.category}</span>
                        <span className="product-card__brand">{product.brand}</span>
                      </div>
                      <h3 className="product-card__title">{product.name}</h3>
                      <p className="product-card__desc">{product.desc}</p>

                      <div className="product-card__actions">
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          onClick={() => onViewProduct(product)}
                        >
                          <Eye size={15} aria-hidden="true" />
                          <span>{t.catalogue.specs}</span>
                        </button>

                        <button
                          type="button"
                          className={`btn btn--sm ${inList ? 'btn--navy' : 'btn--primary'}`}
                          onClick={() => onToggleBasket(product)}
                        >
                          {inList ? (
                            <>
                              <Check size={15} aria-hidden="true" />
                              <span>{t.catalogue.added}</span>
                            </>
                          ) : (
                            <>
                              <Plus size={15} aria-hidden="true" />
                              <span>{t.catalogue.add}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
