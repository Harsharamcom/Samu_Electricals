import {
  collection,
  doc,
  addDoc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { siteConfig } from '../data/siteConfig';

export const DEFAULT_STORE_SETTINGS = {
  phoneDisplay: siteConfig.phoneDisplay,
  phoneRaw: siteConfig.phoneRaw,
  whatsappNumber: siteConfig.whatsappNumber,
  whatsappDisplay: siteConfig.whatsappDisplay,
  publicEmail: siteConfig.ownerEmailDisplay,
  ownerEmail: siteConfig.ownerEmail,
  address: siteConfig.address.formatted,
  hours: siteConfig.hours,
  heroImage: siteConfig.heroImage,
  aboutImage: siteConfig.aboutImage,
  privacyPolicy: siteConfig.privacyPolicy,
  termsConditions: siteConfig.termsConditions,
};

export function normalizeStoreSettings(data = {}) {
  return {
    phoneDisplay: (data.phoneDisplay ?? DEFAULT_STORE_SETTINGS.phoneDisplay).trim() || DEFAULT_STORE_SETTINGS.phoneDisplay,
    phoneRaw: (data.phoneRaw ?? '').trim(),
    whatsappNumber: (data.whatsappNumber ?? '').replace(/\D/g, ''),
    whatsappDisplay: (data.whatsappDisplay ?? DEFAULT_STORE_SETTINGS.whatsappDisplay).trim() || DEFAULT_STORE_SETTINGS.whatsappDisplay,
    publicEmail: (data.publicEmail ?? DEFAULT_STORE_SETTINGS.publicEmail).trim() || DEFAULT_STORE_SETTINGS.publicEmail,
    ownerEmail: (data.ownerEmail ?? '').trim(),
    address: (data.address ?? DEFAULT_STORE_SETTINGS.address).trim() || DEFAULT_STORE_SETTINGS.address,
    hours: (data.hours ?? DEFAULT_STORE_SETTINGS.hours).trim() || DEFAULT_STORE_SETTINGS.hours,
    heroImage: (data.heroImage ?? DEFAULT_STORE_SETTINGS.heroImage).trim() || DEFAULT_STORE_SETTINGS.heroImage,
    aboutImage: (data.aboutImage ?? DEFAULT_STORE_SETTINGS.aboutImage).trim() || DEFAULT_STORE_SETTINGS.aboutImage,
    privacyPolicy: (data.privacyPolicy ?? DEFAULT_STORE_SETTINGS.privacyPolicy).trim() || DEFAULT_STORE_SETTINGS.privacyPolicy,
    termsConditions: (data.termsConditions ?? DEFAULT_STORE_SETTINGS.termsConditions).trim() || DEFAULT_STORE_SETTINGS.termsConditions,
  };
}

export function subscribeStoreSettings(onChange) {
  if (!isFirebaseConfigured || !db) {
    onChange(DEFAULT_STORE_SETTINGS);
    return () => {};
  }

  const ref = doc(db, 'settings', 'store');
  return onSnapshot(
    ref,
    (snap) => {
      onChange(snap.exists() ? normalizeStoreSettings(snap.data()) : DEFAULT_STORE_SETTINGS);
    },
    () => {
      onChange(DEFAULT_STORE_SETTINGS);
    }
  );
}

export async function saveStoreSettings(settings, uid) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Database is not connected yet.');
  }
  const ref = doc(db, 'settings', 'store');
  await setDoc(
    ref,
    {
      phoneDisplay: settings.phoneDisplay.trim().slice(0, 40),
      phoneRaw: settings.phoneRaw.trim().slice(0, 25),
      whatsappNumber: settings.whatsappNumber.replace(/\D/g, '').slice(0, 20),
      whatsappDisplay: settings.whatsappDisplay.trim().slice(0, 40),
      publicEmail: settings.publicEmail.trim().slice(0, 120),
      ownerEmail: settings.ownerEmail.trim().slice(0, 120),
      address: settings.address.trim().slice(0, 300),
      hours: settings.hours.trim().slice(0, 120),
      heroImage: (() => {
        const v = (settings.heroImage || DEFAULT_STORE_SETTINGS.heroImage).trim();
        return v.startsWith('data:image/') ? v.slice(0, 350000) : v.slice(0, 500);
      })(),
      aboutImage: (() => {
        const v = (settings.aboutImage || DEFAULT_STORE_SETTINGS.aboutImage).trim();
        return v.startsWith('data:image/') ? v.slice(0, 350000) : v.slice(0, 500);
      })(),
      privacyPolicy: (settings.privacyPolicy ?? DEFAULT_STORE_SETTINGS.privacyPolicy).trim().slice(0, 6000),
      termsConditions: (settings.termsConditions ?? DEFAULT_STORE_SETTINGS.termsConditions).trim().slice(0, 6000),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    },
    { merge: true }
  );
}

export async function checkAdminAccess(uid) {
  if (!isFirebaseConfigured || !db || !uid) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function saveUserProfile(uid, profile, isNew = false) {
  if (!isFirebaseConfigured || !db || !uid) {
    throw new Error('Database is not connected yet.');
  }
  const ref = doc(db, 'users', uid);
  const payload = {
    uid,
    name: (profile.name || '').trim().slice(0, 100),
    phone: (profile.phone || '').trim().slice(0, 20),
    email: (profile.email || '').trim().slice(0, 120),
    updatedAt: serverTimestamp(),
  };
  if (isNew) {
    payload.createdAt = serverTimestamp();
    await setDoc(ref, payload);
  } else {
    await updateDoc(ref, payload);
  }
}

export async function getUserProfile(uid) {
  if (!isFirebaseConfigured || !db || !uid) return null;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? snap.data() : null;
  } catch {
    return null;
  }
}

export function subscribeUserEnquiries(uid, onRows, onError) {
  if (!isFirebaseConfigured || !db || !uid) {
    onRows([]);
    return () => {};
  }

  const q = query(
    collection(db, 'enquiries'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => {
        const data = d.data();
        const createdDate =
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? data.createdAt.toDate()
            : null;
        return {
          id: d.id,
          ...data,
          timestamp: createdDate
            ? createdDate.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
            : 'Pending',
        };
      });
      onRows(rows);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function createEnquiryRecord(entry) {
  if (!isFirebaseConfigured || !db) return null;

  const payload = {
    refId: entry.refId.slice(0, 32),
    name: entry.name.trim().slice(0, 100),
    phone: entry.phone.trim().slice(0, 20),
    email: (entry.email || '').trim().slice(0, 120),
    requirement: entry.requirement.trim().slice(0, 250),
    brand: (entry.brand || '').trim().slice(0, 80),
    quantity: (entry.quantity || '').trim().slice(0, 80),
    message: (entry.message || '').trim().slice(0, 3000),
    status: 'new',
    emailSent: Boolean(entry.emailSent),
    source: 'website',
    userId: entry.userId || '',
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'enquiries'), payload);
  return docRef.id;
}

export async function updateEnquiryRecord(docId, patch) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Database is not connected yet.');
  }
  const allowed = {};
  if (typeof patch.status === 'string') allowed.status = patch.status;
  if (typeof patch.emailSent === 'boolean') allowed.emailSent = patch.emailSent;
  if (typeof patch.adminNote === 'string') allowed.adminNote = patch.adminNote.slice(0, 1000);
  allowed.updatedAt = serverTimestamp();

  await updateDoc(doc(db, 'enquiries', docId), allowed);
}

export async function deleteEnquiryRecord(docId) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Database is not connected yet.');
  }
  await deleteDoc(doc(db, 'enquiries', docId));
}

export function subscribeEnquiries(onRows, onError) {
  if (!isFirebaseConfigured || !db) {
    onRows([]);
    return () => {};
  }

  const q = query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => {
        const data = d.data();
        const createdDate =
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? data.createdAt.toDate()
            : null;
        return {
          id: d.id,
          ...data,
          timestamp: createdDate
            ? createdDate.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
            : 'Pending',
        };
      });
      onRows(rows);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function dispatchQuotationEmail(entry, recipientEmail) {
  const email = (recipientEmail || '').trim();
  if (!email) {
    return { ok: false, reason: 'missing-email' };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(email)}`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        _subject: `Quotation ${entry.refId} from ${entry.name} — ${siteConfig.businessName}`,
        _template: 'table',
        Reference: entry.refId,
        Name: entry.name,
        Phone: entry.phone,
        Email: entry.email || 'Not provided',
        Requirement: entry.requirement,
        Brand: entry.brand || 'Any Preferred Brand',
        Quantity: entry.quantity || 'Not specified',
        Message: entry.message || 'None',
        Submitted: entry.timestamp || new Date().toLocaleString('en-IN'),
      }),
    });

    const data = await response.json().catch(() => ({}));
    const ok = response.ok && (data.success === true || data.success === 'true');
    return { ok, reason: ok ? 'sent' : 'pending-activation', raw: data.message || '' };
  } catch {
    return { ok: false, reason: 'network-error' };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function buildGmailComposeUrl(toEmail, subject, body) {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    toEmail || ''
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function formatEnquiryText(entry) {
  return [
    `${siteConfig.businessName} — Quotation Enquiry`,
    `Ref: ${entry.refId}`,
    `Date: ${entry.timestamp || 'Just now'}`,
    `Name: ${entry.name}`,
    `Phone: ${entry.phone}`,
    entry.email ? `Email: ${entry.email}` : null,
    `Requirement: ${entry.requirement}`,
    `Brand: ${entry.brand || 'Any Preferred Brand'}`,
    `Quantity: ${entry.quantity || 'To confirm'}`,
    entry.message ? `\nDetails:\n${entry.message}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}
