import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import {
  categories as defaultCategories,
  products as defaultProducts,
  brands as defaultBrands,
} from '../data/catalog';

export const PRESET_IMAGES = [
  { label: 'Showroom', url: './images/hero-showroom.jpg' },
  { label: 'Wires & Cables', url: './images/wires-cables.jpg' },
  { label: 'Switches', url: './images/switches-accessories.jpg' },
  { label: 'LED Lighting', url: './images/led-lighting.jpg' },
  { label: 'DB & MCBs', url: './images/distribution-boards.jpg' },
  { label: 'Fittings', url: './images/electrical-fittings.jpg' },
];

export function slugifyId(text) {
  const cleaned = String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `item-${Date.now().toString(36)}`;
}

const DATA_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const MAX_DATA_IMAGE_CHARS = 350000;

export function isValidImageUrl(url) {
  const s = String(url || '').trim();
  if (!s) return false;
  if (s.startsWith('data:image/')) {
    return s.length <= MAX_DATA_IMAGE_CHARS && DATA_IMAGE_RE.test(s);
  }
  return s.length <= 500 && (s.startsWith('./') || s.startsWith('/') || s.startsWith('https://'));
}

export function normalizeImageValue(url) {
  const s = String(url || '').trim();
  if (s.startsWith('data:image/')) {
    return s.slice(0, MAX_DATA_IMAGE_CHARS);
  }
  return s.slice(0, 500);
}

export async function compressImageFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, WebP, or GIF).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image is too large (max 15 MB).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image file.'));
      el.src = objectUrl;
    });

    const render = (maxDim, quality) => {
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/jpeg', quality);
    };

    let dataUrl = render(900, 0.78);
    if (dataUrl.length > 220000) {
      dataUrl = render(720, 0.65);
    }
    if (dataUrl.length > MAX_DATA_IMAGE_CHARS) {
      dataUrl = render(560, 0.52);
    }
    if (dataUrl.length > MAX_DATA_IMAGE_CHARS) {
      throw new Error('Image could not be compressed small enough. Please choose a simpler photo.');
    }

    const sizeKb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
    return { dataUrl, sizeKb };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function makeDefaultBrandId(name) {
  return slugifyId(name);
}

// Track live catalog snapshot — falls back to bundled defaults only when collection is empty
export function subscribeCatalog(onUpdate) {
  const state = {
    categories: defaultCategories.map((c, i) => ({ ...c, sortOrder: i + 1 })),
    products: defaultProducts.map((p, i) => ({ ...p, sortOrder: i + 1 })),
    brands: defaultBrands.map((b, i) => ({ id: makeDefaultBrandId(b.name), ...b, sortOrder: i + 1 })),
    categoriesSeeded: false,
    productsSeeded: false,
    brandsSeeded: false,
  };

  const emit = () => onUpdate({ ...state });
  emit();

  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  const unsubCats = onSnapshot(
    query(collection(db, 'categories'), orderBy('sortOrder', 'asc')),
    (snap) => {
      if (!snap.empty) {
        state.categories = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        state.categoriesSeeded = true;
      } else {
        state.categories = defaultCategories.map((c, i) => ({ ...c, sortOrder: i + 1 }));
        state.categoriesSeeded = false;
      }
      emit();
    },
    () => {}
  );

  const unsubProds = onSnapshot(
    query(collection(db, 'products'), orderBy('sortOrder', 'asc')),
    (snap) => {
      if (!snap.empty) {
        state.products = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        state.productsSeeded = true;
      } else {
        state.products = defaultProducts.map((p, i) => ({ ...p, sortOrder: i + 1 }));
        state.productsSeeded = false;
      }
      emit();
    },
    () => {}
  );

  const unsubBrands = onSnapshot(
    query(collection(db, 'brands'), orderBy('sortOrder', 'asc')),
    (snap) => {
      if (!snap.empty) {
        state.brands = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        state.brandsSeeded = true;
      } else {
        state.brands = defaultBrands.map((b, i) => ({
          id: makeDefaultBrandId(b.name),
          ...b,
          sortOrder: i + 1,
        }));
        state.brandsSeeded = false;
      }
      emit();
    },
    () => {}
  );

  return () => {
    unsubCats();
    unsubProds();
    unsubBrands();
  };
}

export async function seedDefaultCollection(type, uid) {
  if (!isFirebaseConfigured || !db || !uid) {
    throw new Error('Database is not connected.');
  }
  const batch = writeBatch(db);
  if (type === 'categories') {
    defaultCategories.forEach((c, idx) => {
      batch.set(doc(db, 'categories', c.id), {
        name: c.name.slice(0, 80),
        summary: (c.summary || '').slice(0, 300),
        image: c.image.slice(0, 500),
        imagePos: (c.imagePos || 'center').slice(0, 40),
        sortOrder: idx + 1,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    });
  } else if (type === 'products') {
    defaultProducts.forEach((p, idx) => {
      batch.set(doc(db, 'products', p.id), {
        name: p.name.slice(0, 120),
        categoryId: p.categoryId.slice(0, 100),
        category: p.category.slice(0, 80),
        brand: p.brand.slice(0, 80),
        image: p.image.slice(0, 500),
        desc: (p.desc || '').slice(0, 600),
        specs: (p.specs || []).slice(0, 12),
        sortOrder: idx + 1,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    });
  } else if (type === 'brands') {
    defaultBrands.forEach((b, idx) => {
      batch.set(doc(db, 'brands', makeDefaultBrandId(b.name)), {
        name: b.name.slice(0, 80),
        focus: (b.focus || '').slice(0, 200),
        sortOrder: idx + 1,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    });
  }
  await batch.commit();
}

export async function saveCategory(item, uid) {
  const id = item.id || slugifyId(item.name);
  await setDoc(doc(db, 'categories', id), {
    name: item.name.trim().slice(0, 80),
    summary: (item.summary || '').trim().slice(0, 300),
    image: normalizeImageValue(item.image),
    imagePos: (item.imagePos || 'center').trim().slice(0, 40),
    sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : 1,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });
  return id;
}

export async function deleteCategory(id) {
  await deleteDoc(doc(db, 'categories', id));
}

export async function saveProduct(item, uid) {
  const id = item.id || slugifyId(item.name);
  const specsList = Array.isArray(item.specs)
    ? item.specs.map((s) => String(s).trim()).filter(Boolean).slice(0, 12)
    : [];
  await setDoc(doc(db, 'products', id), {
    name: item.name.trim().slice(0, 120),
    categoryId: item.categoryId.trim().slice(0, 100),
    category: item.category.trim().slice(0, 80),
    brand: item.brand.trim().slice(0, 80),
    image: normalizeImageValue(item.image),
    desc: (item.desc || '').trim().slice(0, 600),
    specs: specsList,
    sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : 1,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });
  return id;
}

export async function deleteProduct(id) {
  await deleteDoc(doc(db, 'products', id));
}

export async function saveBrand(item, uid) {
  const id = item.id || slugifyId(item.name);
  await setDoc(doc(db, 'brands', id), {
    name: item.name.trim().slice(0, 80),
    focus: (item.focus || '').trim().slice(0, 200),
    sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : 1,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });
  return id;
}

export async function deleteBrand(id) {
  await deleteDoc(doc(db, 'brands', id));
}
