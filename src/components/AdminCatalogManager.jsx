import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Save, X, CheckCircle2, Database } from 'lucide-react';
import {
  PRESET_IMAGES,
  isValidImageUrl,
  seedDefaultCollection,
  saveCategory,
  deleteCategory,
  saveProduct,
  deleteProduct,
  saveBrand,
  deleteBrand,
} from '../services/catalogService';

function ImagePickerRow({ value, onChange, inputId }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <input
        id={inputId}
        type="text"
        className="field-input"
        placeholder="./images/wires-cables.jpg or https://..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="option-wrap">
        {PRESET_IMAGES.map((img) => (
          <button
            key={img.url}
            type="button"
            className="chip"
            aria-pressed={value === img.url}
            onClick={() => onChange(img.url)}
          >
            {img.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AdminCatalogManager({ catalog, userUid }) {
  const [subTab, setSubTab] = useState('categories'); // 'categories' | 'products' | 'brands'
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null); // { type, id }

  const [catForm, setCatForm] = useState(null);
  const [prodForm, setProdForm] = useState(null);
  const [brandForm, setBrandForm] = useState(null);

  const flash = (okMsg, errMsg = '') => {
    setMsg(okMsg);
    setErr(errMsg);
  };

  const ensureSeeded = async (type) => {
    setBusy(true);
    flash('', '');
    try {
      await seedDefaultCollection(type, userUid);
      flash(`Loaded default ${type} into Firestore. You can now edit or delete any item.`);
    } catch {
      flash('', `Could not load default ${type}. Check Firestore permissions.`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    flash('', '');
    if (!catForm.name.trim()) {
      flash('', 'Category name is required.');
      return;
    }
    if (!isValidImageUrl(catForm.image)) {
      flash('', 'Image path must start with ./, /, or https://');
      return;
    }
    setBusy(true);
    try {
      if (!catalog.categoriesSeeded) {
        await seedDefaultCollection('categories', userUid);
      }
      await saveCategory(catForm, userUid);
      setCatForm(null);
      flash('Category saved live.');
    } catch {
      flash('', 'Could not save category. Check inputs and Firestore rules.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    flash('', '');
    if (!prodForm.name.trim()) {
      flash('', 'Product name is required.');
      return;
    }
    if (!prodForm.categoryId) {
      flash('', 'Select a category.');
      return;
    }
    if (!prodForm.brand.trim()) {
      flash('', 'Brand name is required.');
      return;
    }
    if (!isValidImageUrl(prodForm.image)) {
      flash('', 'Image path must start with ./, /, or https://');
      return;
    }
    const matchedCat = catalog.categories.find((c) => c.id === prodForm.categoryId);
    const specsArr = String(prodForm.specsText || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    setBusy(true);
    try {
      if (!catalog.productsSeeded) {
        await seedDefaultCollection('products', userUid);
      }
      await saveProduct(
        {
          id: prodForm.id,
          name: prodForm.name,
          categoryId: prodForm.categoryId,
          category: matchedCat ? matchedCat.name : prodForm.category || prodForm.categoryId,
          brand: prodForm.brand,
          image: prodForm.image,
          desc: prodForm.desc,
          specs: specsArr,
          sortOrder: prodForm.sortOrder,
        },
        userUid
      );
      setProdForm(null);
      flash('Product saved live.');
    } catch {
      flash('', 'Could not save product. Check inputs and Firestore rules.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBrand = async (e) => {
    e.preventDefault();
    flash('', '');
    if (!brandForm.name.trim()) {
      flash('', 'Brand name is required.');
      return;
    }
    setBusy(true);
    try {
      if (!catalog.brandsSeeded) {
        await seedDefaultCollection('brands', userUid);
      }
      await saveBrand(brandForm, userUid);
      setBrandForm(null);
      flash('Brand saved live.');
    } catch {
      flash('', 'Could not save brand. Check inputs and Firestore rules.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteItem = async (type, id) => {
    setBusy(true);
    flash('', '');
    try {
      if (type === 'categories') {
        if (!catalog.categoriesSeeded) await seedDefaultCollection('categories', userUid);
        await deleteCategory(id);
      } else if (type === 'products') {
        if (!catalog.productsSeeded) await seedDefaultCollection('products', userUid);
        await deleteProduct(id);
      } else if (type === 'brands') {
        if (!catalog.brandsSeeded) await seedDefaultCollection('brands', userUid);
        await deleteBrand(id);
      }
      setConfirmDelete(null);
      flash('Item deleted.');
    } catch {
      flash('', 'Could not delete item.');
    } finally {
      setBusy(false);
    }
  };

  const currentSeeded =
    subTab === 'categories'
      ? catalog.categoriesSeeded
      : subTab === 'products'
      ? catalog.productsSeeded
      : catalog.brandsSeeded;

  return (
    <section className="admin-panel" aria-label="Catalog management">
      <div className="admin-tabs" role="tablist" aria-label="Catalog sections" style={{ paddingBottom: '0.75rem' }}>
        <button
          type="button"
          role="tab"
          className="admin-tab"
          aria-selected={subTab === 'categories'}
          onClick={() => {
            setSubTab('categories');
            flash('', '');
          }}
        >
          Categories ({catalog.categories.length})
        </button>
        <button
          type="button"
          role="tab"
          className="admin-tab"
          aria-selected={subTab === 'products'}
          onClick={() => {
            setSubTab('products');
            flash('', '');
          }}
        >
          Products ({catalog.products.length})
        </button>
        <button
          type="button"
          role="tab"
          className="admin-tab"
          aria-selected={subTab === 'brands'}
          onClick={() => {
            setSubTab('brands');
            flash('', '');
          }}
        >
          Brands ({catalog.brands.length})
        </button>
      </div>

      {msg && (
        <div className="status-banner">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{msg}</span>
        </div>
      )}
      {err && <div className="admin-error">{err}</div>}

      {!currentSeeded && (
        <div className="admin-info" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <span>
            Showing default <strong>{subTab}</strong>. Load them into Firestore once to keep full
            live control (or simply click Add / Edit below and it will sync automatically).
          </span>
          <button
            type="button"
            className="btn btn--navy btn--sm"
            disabled={busy}
            onClick={() => ensureSeeded(subTab)}
          >
            <Database size={15} aria-hidden="true" />
            <span>Load Defaults to DB</span>
          </button>
        </div>
      )}

      {/* ---------------- CATEGORIES ---------------- */}
      {subTab === 'categories' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="admin-toolbar">
            <h2>Product Categories</h2>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() =>
                setCatForm({
                  id: '',
                  name: '',
                  summary: '',
                  image: './images/wires-cables.jpg',
                  imagePos: 'center',
                  sortOrder: catalog.categories.length + 1,
                })
              }
            >
              <Plus size={15} aria-hidden="true" />
              <span>Add Category</span>
            </button>
          </div>

          {catForm && (
            <form className="quote-row-card" onSubmit={handleSaveCategory}>
              <div className="panel-head">
                <h3>{catForm.id ? 'Edit Category' : 'New Category'}</h3>
                <button type="button" className="btn btn--outline btn--icon" onClick={() => setCatForm(null)} aria-label="Close form">
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <div className="admin-settings-grid">
                <div className="form-field">
                  <label htmlFor="cat-name" className="form-label">Category Name *</label>
                  <input
                    id="cat-name"
                    type="text"
                    className="field-input"
                    value={catForm.name}
                    onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="cat-order" className="form-label">Sort Order</label>
                  <input
                    id="cat-order"
                    type="number"
                    min="0"
                    className="field-input"
                    value={catForm.sortOrder}
                    onChange={(e) => setCatForm((p) => ({ ...p, sortOrder: e.target.value }))}
                  />
                </div>
                <div className="form-field form-field--full">
                  <label htmlFor="cat-summary" className="form-label">Short Description</label>
                  <input
                    id="cat-summary"
                    type="text"
                    className="field-input"
                    value={catForm.summary}
                    onChange={(e) => setCatForm((p) => ({ ...p, summary: e.target.value }))}
                  />
                </div>
                <div className="form-field form-field--full">
                  <label htmlFor="cat-image" className="form-label">Image URL / Preset *</label>
                  <ImagePickerRow
                    inputId="cat-image"
                    value={catForm.image}
                    onChange={(image) => setCatForm((p) => ({ ...p, image }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>
                  <Save size={15} aria-hidden="true" />
                  <span>{busy ? 'Saving…' : 'Save Category'}</span>
                </button>
                <button type="button" className="btn btn--outline btn--sm" onClick={() => setCatForm(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="admin-quote-list">
            {catalog.categories.map((cat) => (
              <article key={cat.id} className="quote-row-card">
                <div className="quote-row-card__head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img
                      src={cat.image}
                      alt={cat.name}
                      style={{ width: '52px', height: '40px', objectFit: 'cover', borderRadius: '6px' }}
                    />
                    <div>
                      <div className="quote-ref">{cat.name}</div>
                      <div className="field-hint">{cat.summary}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => setCatForm({ ...cat, imagePos: cat.imagePos || 'center' })}
                    >
                      <Pencil size={14} aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    {confirmDelete?.type === 'categories' && confirmDelete?.id === cat.id ? (
                      <>
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          disabled={busy}
                          onClick={() => handleDeleteItem('categories', cat.id)}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          onClick={() => setConfirmDelete(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => setConfirmDelete({ type: 'categories', id: cat.id })}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ---------------- PRODUCTS ---------------- */}
      {subTab === 'products' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="admin-toolbar">
            <h2>Product Showcase</h2>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() =>
                setProdForm({
                  id: '',
                  name: '',
                  categoryId: catalog.categories[0]?.id || '',
                  category: catalog.categories[0]?.name || '',
                  brand: catalog.brands[0]?.name || '',
                  image: './images/wires-cables.jpg',
                  desc: '',
                  specsText: '',
                  sortOrder: catalog.products.length + 1,
                })
              }
            >
              <Plus size={15} aria-hidden="true" />
              <span>Add Product</span>
            </button>
          </div>

          {prodForm && (
            <form className="quote-row-card" onSubmit={handleSaveProduct}>
              <div className="panel-head">
                <h3>{prodForm.id ? 'Edit Product' : 'New Product'}</h3>
                <button type="button" className="btn btn--outline btn--icon" onClick={() => setProdForm(null)} aria-label="Close form">
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <div className="admin-settings-grid">
                <div className="form-field">
                  <label htmlFor="prod-name" className="form-label">Product Name *</label>
                  <input
                    id="prod-name"
                    type="text"
                    className="field-input"
                    value={prodForm.name}
                    onChange={(e) => setProdForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="prod-cat" className="form-label">Category *</label>
                  <select
                    id="prod-cat"
                    className="field-select"
                    value={prodForm.categoryId}
                    onChange={(e) => setProdForm((p) => ({ ...p, categoryId: e.target.value }))}
                  >
                    {catalog.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="prod-brand" className="form-label">Brand *</label>
                  <input
                    id="prod-brand"
                    type="text"
                    list="brand-suggestions"
                    className="field-input"
                    value={prodForm.brand}
                    onChange={(e) => setProdForm((p) => ({ ...p, brand: e.target.value }))}
                  />
                  <datalist id="brand-suggestions">
                    {catalog.brands.map((b) => (
                      <option key={b.id || b.name} value={b.name} />
                    ))}
                  </datalist>
                </div>
                <div className="form-field">
                  <label htmlFor="prod-order" className="form-label">Sort Order</label>
                  <input
                    id="prod-order"
                    type="number"
                    min="0"
                    className="field-input"
                    value={prodForm.sortOrder}
                    onChange={(e) => setProdForm((p) => ({ ...p, sortOrder: e.target.value }))}
                  />
                </div>
                <div className="form-field form-field--full">
                  <label htmlFor="prod-desc" className="form-label">Description</label>
                  <input
                    id="prod-desc"
                    type="text"
                    className="field-input"
                    value={prodForm.desc}
                    onChange={(e) => setProdForm((p) => ({ ...p, desc: e.target.value }))}
                  />
                </div>
                <div className="form-field form-field--full">
                  <label htmlFor="prod-specs" className="form-label">Specs (one per line, up to 12)</label>
                  <textarea
                    id="prod-specs"
                    className="field-textarea"
                    value={prodForm.specsText}
                    onChange={(e) => setProdForm((p) => ({ ...p, specsText: e.target.value }))}
                  />
                </div>
                <div className="form-field form-field--full">
                  <label htmlFor="prod-image" className="form-label">Image URL / Preset *</label>
                  <ImagePickerRow
                    inputId="prod-image"
                    value={prodForm.image}
                    onChange={(image) => setProdForm((p) => ({ ...p, image }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>
                  <Save size={15} aria-hidden="true" />
                  <span>{busy ? 'Saving…' : 'Save Product'}</span>
                </button>
                <button type="button" className="btn btn--outline btn--sm" onClick={() => setProdForm(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="admin-quote-list">
            {catalog.products.map((prod) => (
              <article key={prod.id} className="quote-row-card">
                <div className="quote-row-card__head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img
                      src={prod.image}
                      alt={prod.name}
                      style={{ width: '52px', height: '40px', objectFit: 'cover', borderRadius: '6px' }}
                    />
                    <div>
                      <div className="quote-ref">{prod.name}</div>
                      <div className="field-hint">
                        {prod.category} · {prod.brand}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() =>
                        setProdForm({
                          ...prod,
                          specsText: (prod.specs || []).join('\n'),
                        })
                      }
                    >
                      <Pencil size={14} aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    {confirmDelete?.type === 'products' && confirmDelete?.id === prod.id ? (
                      <>
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          disabled={busy}
                          onClick={() => handleDeleteItem('products', prod.id)}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          onClick={() => setConfirmDelete(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => setConfirmDelete({ type: 'products', id: prod.id })}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ---------------- BRANDS ---------------- */}
      {subTab === 'brands' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="admin-toolbar">
            <h2>Brands Directory</h2>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() =>
                setBrandForm({
                  id: '',
                  name: '',
                  focus: '',
                  sortOrder: catalog.brands.length + 1,
                })
              }
            >
              <Plus size={15} aria-hidden="true" />
              <span>Add Brand</span>
            </button>
          </div>

          {brandForm && (
            <form className="quote-row-card" onSubmit={handleSaveBrand}>
              <div className="panel-head">
                <h3>{brandForm.id ? 'Edit Brand' : 'New Brand'}</h3>
                <button type="button" className="btn btn--outline btn--icon" onClick={() => setBrandForm(null)} aria-label="Close form">
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <div className="admin-settings-grid">
                <div className="form-field">
                  <label htmlFor="br-name" className="form-label">Brand Name *</label>
                  <input
                    id="br-name"
                    type="text"
                    className="field-input"
                    value={brandForm.name}
                    onChange={(e) => setBrandForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="br-order" className="form-label">Sort Order</label>
                  <input
                    id="br-order"
                    type="number"
                    min="0"
                    className="field-input"
                    value={brandForm.sortOrder}
                    onChange={(e) => setBrandForm((p) => ({ ...p, sortOrder: e.target.value }))}
                  />
                </div>
                <div className="form-field form-field--full">
                  <label htmlFor="br-focus" className="form-label">Products / Focus</label>
                  <input
                    id="br-focus"
                    type="text"
                    className="field-input"
                    placeholder="e.g. Wires, switches, LED lighting & MCBs"
                    value={brandForm.focus}
                    onChange={(e) => setBrandForm((p) => ({ ...p, focus: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>
                  <Save size={15} aria-hidden="true" />
                  <span>{busy ? 'Saving…' : 'Save Brand'}</span>
                </button>
                <button type="button" className="btn btn--outline btn--sm" onClick={() => setBrandForm(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="admin-quote-list">
            {catalog.brands.map((br) => (
              <article key={br.id || br.name} className="quote-row-card">
                <div className="quote-row-card__head">
                  <div>
                    <div className="quote-ref">{br.name}</div>
                    <div className="field-hint">{br.focus}</div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => setBrandForm({ ...br })}
                    >
                      <Pencil size={14} aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    {confirmDelete?.type === 'brands' && confirmDelete?.id === br.id ? (
                      <>
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          disabled={busy}
                          onClick={() => handleDeleteItem('brands', br.id)}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          onClick={() => setConfirmDelete(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => setConfirmDelete({ type: 'brands', id: br.id })}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
