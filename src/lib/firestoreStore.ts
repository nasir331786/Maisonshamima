import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { CURRENCIES, type CurrencyCode } from '../data/catalog';
import { GARMENT_RECOLOUR_REGIONS, type GarmentRegionId } from '../data/recolourLibrary';
import type { BagLine, ClientProfile, EnquiryRecord } from '../context/StoreContext';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

const VALID_CURRENCIES = new Set<string>(CURRENCIES.map((c) => c.code));
const VALID_GARMENT_REGIONS = new Set<string>(GARMENT_RECOLOUR_REGIONS.map((r) => r.id));

function sanitizeText(val: unknown, maxLength: number): string {
  return String(val ?? '').trim().slice(0, maxLength);
}

export function sanitizeValidId(raw: string, fallback = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 128);
  return cleaned || fallback;
}

function stableHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function toBagDocId(slug: string, size: string, colour?: string): string {
  const base = sanitizeValidId(`${slug}_${size}`, 'bag');
  const suffix = stableHash(`${slug}|${size}|${colour ?? ''}`);
  return `${base.slice(0, 110)}_${suffix}`.slice(0, 128);
}

function normalizeLanguage(val: unknown): 'en' | 'ar' {
  return val === 'ar' ? 'ar' : 'en';
}

function normalizeRegionCode(val: unknown): string {
  const cleaned = String(val ?? 'AE')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 8);
  return cleaned.length >= 2 ? cleaned : 'AE';
}

function normalizeCurrencyCode(val: unknown): CurrencyCode {
  const candidate = String(val ?? 'USD').toUpperCase();
  return VALID_CURRENCIES.has(candidate) ? (candidate as CurrencyCode) : 'USD';
}

function timestampToIso(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function isVerifiedAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
}

export interface HydratedUserData {
  profile: ClientProfile;
  regionCode: string;
  currencyCode: CurrencyCode;
}

export async function ensureUserDocuments(
  user: User,
  defaults: {
    language: 'en' | 'ar';
    regionCode: string;
    currencyCode: CurrencyCode;
  }
): Promise<HydratedUserData> {
  const uid = sanitizeValidId(user.uid);
  const prefPath = `users/${uid}`;
  const piiPath = `users/${uid}/private/info`;

  let prefData: Record<string, unknown> | null = null;
  let piiData: Record<string, unknown> | null = null;

  try {
    const prefSnap = await getDoc(doc(db, 'users', uid));
    if (prefSnap.exists()) {
      prefData = prefSnap.data() as Record<string, unknown>;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, prefPath);
  }

  if (!prefData) {
    const initialPref = {
      uid,
      displayName: sanitizeText(user.displayName || '', 150),
      language: normalizeLanguage(defaults.language),
      regionCode: normalizeRegionCode(defaults.regionCode),
      currencyCode: normalizeCurrencyCode(defaults.currencyCode),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', uid), initialPref);
      prefData = initialPref;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, prefPath);
    }
  }

  try {
    const piiSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    if (piiSnap.exists()) {
      piiData = piiSnap.data() as Record<string, unknown>;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, piiPath);
  }

  if (!piiData) {
    const initialPii = {
      uid,
      fullName: sanitizeText(user.displayName || '', 150),
      email: sanitizeText(user.email || '', 254),
      phone: '',
      country: '',
      address: '',
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', uid, 'private', 'info'), initialPii);
      piiData = initialPii;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, piiPath);
    }
  }

  const language = normalizeLanguage(prefData?.language);
  const regionCode = normalizeRegionCode(prefData?.regionCode);
  const currencyCode = normalizeCurrencyCode(prefData?.currencyCode);

  return {
    profile: {
      full_name: sanitizeText(piiData?.fullName ?? prefData?.displayName ?? user.displayName ?? '', 150),
      email: sanitizeText(piiData?.email ?? user.email ?? '', 254),
      phone: sanitizeText(piiData?.phone ?? '', 150),
      country: sanitizeText(piiData?.country ?? '', 150),
      address: sanitizeText(piiData?.address ?? '', 1000),
      language,
    },
    regionCode,
    currencyCode,
  };
}

export async function saveUserProfileToFirestore(
  uid: string,
  nextProfile: ClientProfile,
  regionCode: string,
  currencyCode: CurrencyCode
): Promise<void> {
  const safeUid = sanitizeValidId(uid);
  const prefPath = `users/${safeUid}`;
  const piiPath = `users/${safeUid}/private/info`;
  const prefRef = doc(db, 'users', safeUid);
  const piiRef = doc(db, 'users', safeUid, 'private', 'info');

  const safeDisplayName = sanitizeText(nextProfile.full_name, 150);
  const safeLanguage = normalizeLanguage(nextProfile.language);
  const safeRegion = normalizeRegionCode(regionCode);
  const safeCurrency = normalizeCurrencyCode(currencyCode);

  let prefExists = true;
  try {
    const snap = await getDoc(prefRef);
    prefExists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, prefPath);
  }

  try {
    if (prefExists) {
      await updateDoc(prefRef, {
        displayName: safeDisplayName,
        language: safeLanguage,
        regionCode: safeRegion,
        currencyCode: safeCurrency,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(prefRef, {
        uid: safeUid,
        displayName: safeDisplayName,
        language: safeLanguage,
        regionCode: safeRegion,
        currencyCode: safeCurrency,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, prefExists ? OperationType.UPDATE : OperationType.CREATE, prefPath);
  }

  const safeFullName = sanitizeText(nextProfile.full_name, 150);
  const safeEmail = sanitizeText(nextProfile.email, 254);
  const safePhone = sanitizeText(nextProfile.phone, 150);
  const safeCountry = sanitizeText(nextProfile.country, 150);
  const safeAddress = sanitizeText(nextProfile.address, 1000);

  let piiExists = true;
  try {
    const snap = await getDoc(piiRef);
    piiExists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, piiPath);
  }

  try {
    if (piiExists) {
      await updateDoc(piiRef, {
        fullName: safeFullName,
        email: safeEmail,
        phone: safePhone,
        country: safeCountry,
        address: safeAddress,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(piiRef, {
        uid: safeUid,
        fullName: safeFullName,
        email: safeEmail,
        phone: safePhone,
        country: safeCountry,
        address: safeAddress,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, piiExists ? OperationType.UPDATE : OperationType.CREATE, piiPath);
  }
}

export async function saveUserRegionPreferences(
  uid: string,
  regionCode: string,
  currencyCode: CurrencyCode
): Promise<void> {
  const safeUid = sanitizeValidId(uid);
  const prefPath = `users/${safeUid}`;
  const prefRef = doc(db, 'users', safeUid);
  const safeRegion = normalizeRegionCode(regionCode);
  const safeCurrency = normalizeCurrencyCode(currencyCode);

  let prefExists = true;
  try {
    const snap = await getDoc(prefRef);
    prefExists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, prefPath);
  }

  try {
    if (prefExists) {
      await updateDoc(prefRef, {
        regionCode: safeRegion,
        currencyCode: safeCurrency,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(prefRef, {
        uid: safeUid,
        displayName: '',
        language: 'en',
        regionCode: safeRegion,
        currencyCode: safeCurrency,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, prefExists ? OperationType.UPDATE : OperationType.CREATE, prefPath);
  }
}

export function subscribeUserWishlist(
  uid: string,
  onChange: (slugs: string[]) => void
): Unsubscribe {
  const safeUid = sanitizeValidId(uid);
  const path = `users/${safeUid}/wishlist`;
  return onSnapshot(
    collection(db, 'users', safeUid, 'wishlist'),
    (snapshot) => {
      const slugs = snapshot.docs
        .map((d) => sanitizeText(d.data().productSlug ?? d.id, 128))
        .filter(Boolean);
      onChange(slugs);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addWishlistDoc(uid: string, productSlug: string): Promise<void> {
  const safeUid = sanitizeValidId(uid);
  const safeSlug = sanitizeValidId(productSlug);
  const path = `users/${safeUid}/wishlist/${safeSlug}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'wishlist', safeSlug), {
      uid: safeUid,
      productSlug: safeSlug,
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeWishlistDoc(uid: string, productSlug: string): Promise<void> {
  const safeUid = sanitizeValidId(uid);
  const safeSlug = sanitizeValidId(productSlug);
  const path = `users/${safeUid}/wishlist/${safeSlug}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'wishlist', safeSlug));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeUserBag(
  uid: string,
  onChange: (lines: BagLine[]) => void
): Unsubscribe {
  const safeUid = sanitizeValidId(uid);
  const path = `users/${safeUid}/bag`;
  return onSnapshot(
    collection(db, 'users', safeUid, 'bag'),
    (snapshot) => {
      const next: BagLine[] = snapshot.docs.map((d) => {
        const data = d.data();
        const customisation = {
          ...(typeof data.colour === 'string' && data.colour ? { colour: data.colour } : {}),
          ...(typeof data.colourCode === 'string' && data.colourCode
            ? { colourCode: data.colourCode }
            : {}),
          ...(typeof data.garmentRegion === 'string' && VALID_GARMENT_REGIONS.has(data.garmentRegion)
            ? { garmentRegion: data.garmentRegion as GarmentRegionId }
            : {}),
          ...(typeof data.embellishment === 'string' && data.embellishment
            ? { embellishment: data.embellishment }
            : {}),
          ...(typeof data.sleeve === 'string' && data.sleeve ? { sleeve: data.sleeve } : {}),
          ...(typeof data.length === 'string' && data.length ? { length: data.length } : {}),
          ...(typeof data.notes === 'string' && data.notes ? { notes: data.notes } : {}),
          ...(typeof data.previewReference === 'string' && data.previewReference
            ? { previewReference: data.previewReference }
            : {}),
          ...(typeof data.isAiPreview === 'boolean' ? { isAiPreview: data.isAiPreview } : {}),
          ...(typeof data.isCustomColourRequest === 'boolean'
            ? { isCustomColourRequest: data.isCustomColourRequest }
            : {}),
          ...(typeof data.requiresConfirmation === 'boolean'
            ? { requiresConfirmation: data.requiresConfirmation }
            : {}),
        };
        return {
          slug: String(data.slug || ''),
          size: String(data.size || ''),
          qty: typeof data.qty === 'number' ? data.qty : 1,
          ...(typeof data.colour === 'string' ? { colour: data.colour } : {}),
          ...(typeof data.colourCode === 'string' ? { colourCode: data.colourCode } : {}),
          ...(Object.keys(customisation).length > 0 ? { customisation } : {}),
        };
      });
      onChange(next);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function upsertBagDoc(uid: string, line: BagLine): Promise<void> {
  const safeUid = sanitizeValidId(uid);
  const safeSlug = sanitizeValidId(line.slug);
  const docId = toBagDocId(safeSlug, line.size, line.colour);
  const path = `users/${safeUid}/bag/${docId}`;

  const payload: Record<string, unknown> = {
    uid: safeUid,
    slug: safeSlug,
    size: sanitizeText(line.size || 'M', 32) || 'M',
    qty: Math.min(50, Math.max(1, Math.round(line.qty || 1))),
    updatedAt: serverTimestamp(),
  };

  if (line.colour) payload.colour = sanitizeText(line.colour, 80);
  if (line.colourCode || line.customisation?.colourCode) {
    payload.colourCode = sanitizeText(line.colourCode || line.customisation?.colourCode, 32);
  }
  if (line.customisation?.garmentRegion) {
    payload.garmentRegion = sanitizeText(line.customisation.garmentRegion, 40);
  }
  if (line.customisation?.embellishment) {
    payload.embellishment = sanitizeText(line.customisation.embellishment, 120);
  }
  if (line.customisation?.sleeve) {
    payload.sleeve = sanitizeText(line.customisation.sleeve, 120);
  }
  if (line.customisation?.length) {
    payload.length = sanitizeText(line.customisation.length, 120);
  }
  if (line.customisation?.notes) {
    payload.notes = sanitizeText(line.customisation.notes, 500);
  }
  if (line.customisation?.previewReference) {
    payload.previewReference = sanitizeText(line.customisation.previewReference, 64);
  }
  if (typeof line.customisation?.isAiPreview === 'boolean') {
    payload.isAiPreview = line.customisation.isAiPreview;
  }
  if (typeof line.customisation?.isCustomColourRequest === 'boolean') {
    payload.isCustomColourRequest = line.customisation.isCustomColourRequest;
  }
  if (typeof line.customisation?.requiresConfirmation === 'boolean') {
    payload.requiresConfirmation = line.customisation.requiresConfirmation;
  }

  try {
    await setDoc(doc(db, 'users', safeUid, 'bag', docId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBagDoc(
  uid: string,
  slug: string,
  size: string,
  colour?: string
): Promise<void> {
  const safeUid = sanitizeValidId(uid);
  const docId = toBagDocId(sanitizeValidId(slug), size, colour);
  const path = `users/${safeUid}/bag/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'bag', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearBagDocs(uid: string): Promise<void> {
  const safeUid = sanitizeValidId(uid);
  const path = `users/${safeUid}/bag`;
  try {
    const snap = await getDocs(collection(db, 'users', safeUid, 'bag'));
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeClientEnquiries(
  uid: string,
  isAdminUser: boolean,
  onChange: (records: EnquiryRecord[]) => void
): Unsubscribe {
  const safeUid = sanitizeValidId(uid);
  const path = 'enquiries';
  const enquiriesRef = collection(db, 'enquiries');
  const q = isAdminUser
    ? enquiriesRef
    : query(enquiriesRef, where('ownerUid', '==', safeUid));

  return onSnapshot(
    q,
    (snapshot) => {
      const mapped: EnquiryRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const details: Record<string, string> = {};
        if (data.clientName) details.name = String(data.clientName);
        if (data.clientEmail) details.email = String(data.clientEmail);
        if (data.clientPhone) details.phone = String(data.clientPhone);
        if (data.country) details.country = String(data.country);
        if (data.garment) details.garment = String(data.garment);
        if (data.occasion) details.occasion = String(data.occasion);
        if (data.message) details.message = String(data.message);
        if (data.destination) details.destination = String(data.destination);
        if (data.subtotal) details.subtotal = String(data.subtotal);
        if (data.itemsSummary) details.items = String(data.itemsSummary);

        return {
          id: String(data.id || d.id),
          reference: String(data.reference || ''),
          kind: (data.kind as EnquiryRecord['kind']) || 'contact',
          status: (data.status as EnquiryRecord['status']) || 'received',
          created_at: timestampToIso(data.createdAt),
          details,
        };
      });
      mapped.sort((a, b) => b.created_at.localeCompare(a.created_at));
      onChange(mapped);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createEnquiryDoc(
  uid: string,
  record: EnquiryRecord
): Promise<void> {
  const safeUid = sanitizeValidId(uid);
  const safeId = sanitizeValidId(record.id);
  const safeReference = record.reference
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 40) || `SHM-${Date.now()}`;
  const path = `enquiries/${safeId}`;

  const payload: Record<string, unknown> = {
    id: safeId,
    reference: safeReference,
    ownerUid: safeUid,
    kind: record.kind,
    status: 'received',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (record.details.name) payload.clientName = sanitizeText(record.details.name, 150);
  if (record.details.email) payload.clientEmail = sanitizeText(record.details.email, 254);
  if (record.details.phone) payload.clientPhone = sanitizeText(record.details.phone, 150);
  if (record.details.country) payload.country = sanitizeText(record.details.country, 150);
  if (record.details.garment) payload.garment = sanitizeText(record.details.garment, 200);
  const occasion = record.details.occasion || record.details.subject;
  if (occasion) payload.occasion = sanitizeText(occasion, 200);
  if (record.details.message) payload.message = sanitizeText(record.details.message, 2000);
  const destination = record.details.destination || record.details.region;
  if (destination) payload.destination = sanitizeText(destination, 150);
  if (record.details.subtotal) payload.subtotal = sanitizeText(record.details.subtotal, 64);
  if (record.details.items) payload.itemsSummary = sanitizeText(record.details.items, 2000);

  try {
    await setDoc(doc(db, 'enquiries', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEnquiryStatusDoc(
  enquiryId: string,
  status: EnquiryRecord['status']
): Promise<void> {
  const safeId = sanitizeValidId(enquiryId);
  const path = `enquiries/${safeId}`;
  try {
    await updateDoc(doc(db, 'enquiries', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
