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

export function isValidImageUrl(url) {
  const s = String(url || '').trim();
  return s.startsWith('./') || s.startsWith('/') || s.startsWith('https://');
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
    image: item.image.trim().slice(0, 500),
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
    image: item.image.trim().slice(0, 500),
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
