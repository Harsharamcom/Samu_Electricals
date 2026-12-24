import React, { useEffect, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, Save, X, CheckCircle2, Database, Image as ImageIcon, Upload } from 'lucide-react';
import {
  PRESET_IMAGES,
  isValidImageUrl,
  compressImageFile,
  seedDefaultCollection,
  saveCategory,
  deleteCategory,
  saveProduct,
  deleteProduct,
  saveBrand,
  deleteBrand,
} from '../services/catalogService';
import { saveStoreSettings } from '../services/storeService';

function ImagePickerRow({ value, onChange, inputId }) {
  const [imgError, setImgError] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState('');
  const [uploadErr, setUploadErr] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    setImgError(false);
  }, [value]);

  const valid = isValidImageUrl(value);
  const isDataUrl = String(value || '').startsWith('data:image/');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadErr('');
    setUploadNote('');
    setUploading(true);
    try {
      const { dataUrl, sizeKb } = await compressImageFile(file);
      onChange(dataUrl);
      setUploadNote(`Uploaded · ${file.name} (${sizeKb} KB)`);
    } catch (err) {
      setUploadErr(err?.message || 'Could not upload this image.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div
          style={{
            width: '104px',
            height: '72px',
            borderRadius: '8px',
            border: '1px solid var(--color-line)',
            backgroundColor: 'var(--color-paper-2)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            color: 'var(--color-muted)',
            fontSize: '0.72rem',
            textAlign: 'center',
          }}
        >
          {valid && !imgError ? (
            <img
              src={value}
              alt="Preview"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={() => setImgError(true)}
            />
          ) : (
            <span>No preview</span>
          )}
        </div>

        <div style={{ flex: 1, minWidth: '200px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <button
              type="button"
              className="btn btn--outline btn--sm"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={15} aria-hidden="true" />
              <span>{uploading ? 'Processing…' : 'Upload File'}</span>
            </button>
            <input
              id={inputId}
              type="text"
              className="field-input"
              style={{ flex: 1, minWidth: '170px' }}
              placeholder="./images/wires-cables.jpg or https://..."
              value={isDataUrl ? '' : value}
              onChange={(e) => {
                setUploadNote('');
                setUploadErr('');
                onChange(e.target.value);
              }}
            />
          </div>
          {uploadNote && (
            <span style={{ fontSize: '0.78rem', color: 'var(--color-navy)', fontWeight: 600 }}>
              {uploadNote} — click Save to apply live.
            </span>
          )}
          {!uploadNote && isDataUrl && (
            <span style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>
              Uploaded image attached (click Upload File to replace, or choose a preset below).
            </span>
          )}
          {uploadErr && (
            <span style={{ fontSize: '0.78rem', color: '#B42318', fontWeight: 600 }}>
              {uploadErr}
            </span>
          )}
          <div className="option-wrap">
            {PRESET_IMAGES.map((img) => (
              <button
                key={img.url}
                type="button"
                className="chip"
                aria-pressed={value === img.url}
                onClick={() => {
                  setUploadNote('');
                  setUploadErr('');
                  onChange(img.url);
                }}
              >
                {img.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminCatalogManager({ catalog, storeSettings, userUid }) {
  const [subTab, setSubTab] = useState('categories'); // 'categories' | 'products' | 'brands' | 'images'
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const [catForm, setCatForm] = useState(null);
  const [prodForm, setProdForm] = useState(null);
  const [brandForm, setBrandForm] = useState(null);

  const [siteImgs, setSiteImgs] = useState({
    heroImage: storeSettings?.heroImage || './images/hero-showroom.jpg',
    aboutImage: storeSettings?.aboutImage || './images/electrical-fittings.jpg',
  });

  useEffect(() => {
    setSiteImgs({
      heroImage: storeSettings?.heroImage || './images/hero-showroom.jpg',
      aboutImage: storeSettings?.aboutImage || './images/electrical-fittings.jpg',
    });
  }, [storeSettings]);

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
      flash('', 'Upload an image file or enter a valid URL starting with ./, /, or https://');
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
      flash('', 'Upload an image file or enter a valid URL starting with ./, /, or https://');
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

  const handleSaveSiteImages = async (e) => {
    e.preventDefault();
    flash('', '');
    if (!isValidImageUrl(siteImgs.heroImage) || !isValidImageUrl(siteImgs.aboutImage)) {
      flash('', 'Upload valid image files or enter URLs starting with ./, /, or https://');
      return;
    }
    setBusy(true);
    try {
      await saveStoreSettings(
        {
          ...storeSettings,
          heroImage: siteImgs.heroImage.trim(),
          aboutImage: siteImgs.aboutImage.trim(),
        },
        userUid
      );
      flash('Site images updated live on the Home page.');
    } catch {
      flash('', 'Could not save site images. Check Firestore rules and connection.');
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
      : subTab === 'brands'
      ? catalog.brandsSeeded
      : true;

  return (
    <section className="admin-panel" aria-label="Catalog and media management">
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
        <button
          type="button"
          role="tab"
          className="admin-tab"
          aria-selected={subTab === 'images'}
          onClick={() => {
            setSubTab('images');
            flash('', '');
          }}
        >
          <ImageIcon size={15} aria-hidden="true" />
          <span>Site Images</span>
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
                <h3>{catForm.id ? 'Edit Category' : 'Add Category'}</h3>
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
                  <label htmlFor="cat-image" className="form-label">Category Image (URL or Preset) *</label>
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
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px' }}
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
                <h3>{prodForm.id ? 'Edit Product' : 'Add Product'}</h3>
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
                  <label htmlFor="prod-image" className="form-label">Product Image (URL or Preset) *</label>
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
                      style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px' }}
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
                <h3>{brandForm.id ? 'Edit Brand' : 'Add Brand'}</h3>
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

      {/* ---------------- SITE IMAGES ---------------- */}
      {subTab === 'images' && (
        <form onSubmit={handleSaveSiteImages} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <h2>Home Page Images</h2>
            <p className="field-hint" style={{ marginTop: '0.25rem' }}>
              Edit the Hero Showroom image and About Us image here. Category and Product images are
              edited directly inside their own tabs above.
            </p>
          </div>

          <div className="form-field">
            <label htmlFor="site-hero-img" className="form-label">Hero Showroom Image</label>
            <ImagePickerRow
              inputId="site-hero-img"
              value={siteImgs.heroImage}
              onChange={(heroImage) => setSiteImgs((p) => ({ ...p, heroImage }))}
            />
          </div>

          <div className="form-field">
            <label htmlFor="site-about-img" className="form-label">About Us Image</label>
            <ImagePickerRow
              inputId="site-about-img"
              value={siteImgs.aboutImage}
              onChange={(aboutImage) => setSiteImgs((p) => ({ ...p, aboutImage }))}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>
              <Save size={15} aria-hidden="true" />
              <span>{busy ? 'Saving…' : 'Save Site Images'}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
