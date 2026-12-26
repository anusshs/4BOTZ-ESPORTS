import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from '../lib/firebase';
import type {
  AnnouncementItem,
  FreeScrimItem,
  LinkedEntityType,
  MatchItem,
  MediaCategory,
  MediaItem,
  PaidScrimItem,
  PlayerLeaderboardEntry,
  ResultItem,
  RoomDetailItem,
  TournamentItem,
  WebsiteSettings,
} from '../types/esports';
import {
  extractFirestoreImageId,
  FIRESTORE_IMAGE_PREFIX,
  generateDocId,
} from '../utils/esportsUtils';
import { compressImageToDataUrl } from '../utils/imageCompression';
import { validateImageFile } from '../utils/validation';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export async function saveAdminRegistry(uid: string, email: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await setDoc(
      doc(db, 'admins', uid),
      {
        uid,
        email,
        role: 'admin',
        createdAt: serverTimestamp(),
      },
      { merge: false }
    );
  } catch (error) {
    // Already exists is expected since update is blocked on admins registry
    console.warn('Admin registry already present or skipped:', path, error);
  }
}

export async function upsertUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'viewer';
  isNew: boolean;
}): Promise<void> {
  const path = `users/${params.uid}`;
  try {
    if (params.isNew) {
      await setDoc(doc(db, 'users', params.uid), {
        uid: params.uid,
        email: params.email,
        displayName: params.displayName.slice(0, 120) || '4B User',
        role: params.role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', params.uid), {
        displayName: params.displayName.slice(0, 120) || '4B User',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, params.isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function saveCollectionDoc<T extends { id?: string }>(
  collectionName:
    | 'matches'
    | 'freeScrims'
    | 'paidScrims'
    | 'roomDetails'
    | 'tournaments'
    | 'announcements'
    | 'results'
    | 'playerLeaderboard',
  data: Omit<T, 'createdAt' | 'updatedAt' | 'id'>,
  existingId?: string,
  removeFields?: string[]
): Promise<string> {
  const id = existingId && existingId.trim() ? existingId.trim() : generateDocId(collectionName);
  const path = `${collectionName}/${id}`;
  const clean = stripUndefined(data as Record<string, unknown>);
  try {
    if (existingId) {
      // Never resend ownerId or createdAt on update (immutable fields)
      delete clean.ownerId;
      delete clean.createdAt;
      delete clean.id;
      if (removeFields && removeFields.length > 0) {
        for (const field of removeFields) {
          if (!(field in clean)) {
            clean[field] = deleteField();
          }
        }
      }
      await updateDoc(doc(db, collectionName, id), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      delete clean.id;
      await setDoc(doc(db, collectionName, id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function togglePublishField(
  collectionName:
    | 'matches'
    | 'freeScrims'
    | 'paidScrims'
    | 'roomDetails'
    | 'tournaments'
    | 'announcements'
    | 'results'
    | 'playerLeaderboard'
    | 'mediaItems',
  id: string,
  published: boolean
): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    const payload =
      collectionName === 'mediaItems'
        ? { published }
        : { published, updatedAt: serverTimestamp() };
    await updateDoc(doc(db, collectionName, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCollectionDoc(
  collectionName:
    | 'matches'
    | 'freeScrims'
    | 'paidScrims'
    | 'roomDetails'
    | 'tournaments'
    | 'announcements'
    | 'results'
    | 'playerLeaderboard'
    | 'mediaItems',
  id: string
): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveWebsiteSettings(
  settings: Omit<WebsiteSettings, 'id' | 'updatedAt'>,
  isExisting: boolean
): Promise<void> {
  const path = 'websiteSettings/default';
  const clean = stripUndefined(settings as Record<string, unknown>);
  delete clean.id;
  try {
    if (isExisting) {
      await updateDoc(doc(db, 'websiteSettings', 'default'), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'websiteSettings', 'default'), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

const firestoreImageCache = new Map<string, string>();
const firestoreImageInflight = new Map<string, Promise<string | null>>();
let storageUnavailableForSession = false;

export async function getFirestoreImageDataUrl(assetId: string): Promise<string | null> {
  if (!assetId || !/^[a-zA-Z0-9_-]{1,128}$/.test(assetId)) return null;
  const cached = firestoreImageCache.get(assetId);
  if (cached) return cached;

  const existing = firestoreImageInflight.get(assetId);
  if (existing) return existing;

  const request = (async () => {
    try {
      const snap = await getDoc(doc(db, 'imageAssets', assetId));
      if (!snap.exists()) return null;
      const dataUrl = snap.data()?.dataUrl;
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        firestoreImageCache.set(assetId, dataUrl);
        return dataUrl;
      }
      return null;
    } catch {
      return null;
    } finally {
      firestoreImageInflight.delete(assetId);
    }
  })();

  firestoreImageInflight.set(assetId, request);
  return request;
}

function shouldFallbackToFirestore(error: unknown): boolean {
  if (!error || typeof error !== 'object') return true;
  const errObj = error as { code?: string; message?: string };
  const code = String(errObj.code || '').toLowerCase();
  const message = String(errObj.message || '').toLowerCase();
  if (
    code.includes('bucket-not-found') ||
    code.includes('object-not-found') ||
    code.includes('unauthorized') ||
    code.includes('retry-limit-exceeded') ||
    code.includes('unknown') ||
    code.includes('quota-exceeded') ||
    code.includes('canceled')
  ) {
    return true;
  }
  return (
    message.includes('404') ||
    message.includes('not found') ||
    message.includes('cors') ||
    message.includes('timeout') ||
    message.includes('network')
  );
}

async function tryUploadToFirebaseStorage(
  file: File,
  storagePath: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  const storageRef = ref(storage, storagePath);
  const task = uploadBytesResumable(storageRef, file, {
    contentType: file.type || 'image/jpeg',
  });

  return new Promise<string>((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          task.cancel();
        } catch {
          // ignore cancel errors
        }
        reject(new Error('Storage upload timeout'));
      }
    }, 6000);

    task.on(
      'state_changed',
      (snapshot) => {
        if (settled) return;
        const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        onProgress?.(pct);
      },
      (err) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        reject(err);
      },
      async () => {
        if (settled) return;
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          settled = true;
          window.clearTimeout(timer);
          resolve(downloadUrl);
        } catch (err) {
          settled = true;
          window.clearTimeout(timer);
          reject(err);
        }
      }
    );
  });
}

export async function uploadEsportsImage(params: {
  file: File;
  title: string;
  description?: string;
  category: MediaCategory;
  linkedEntityType: LinkedEntityType;
  linkedEntityId?: string;
  published: boolean;
  ownerId: string;
  onProgress?: (percent: number) => void;
}): Promise<MediaItem> {
  const fileError = validateImageFile(params.file);
  if (fileError) {
    throw new Error(fileError);
  }
  const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const folder = params.published ? 'public' : 'private';
  let storagePath = `${folder}/${params.category.toLowerCase()}/${Date.now()}-${safeName}`;
  let url = '';
  let finalContentType = (params.file.type || 'image/jpeg').slice(0, 60);
  let finalSizeBytes = params.file.size;

  params.onProgress?.(10);

  if (!storageUnavailableForSession) {
    try {
      url = await tryUploadToFirebaseStorage(params.file, storagePath, params.onProgress);
    } catch (storageErr) {
      if (!shouldFallbackToFirestore(storageErr)) {
        throw storageErr;
      }
      // Cache unavailable flag so future uploads succeed immediately without waiting for timeout
      storageUnavailableForSession = true;
    }
  }

  if (!url) {
    params.onProgress?.(35);
    const compressed = await compressImageToDataUrl(params.file, params.category);
    params.onProgress?.(65);
    const assetId = generateDocId('img');
    const assetPath = `imageAssets/${assetId}`;

    try {
      await setDoc(doc(db, 'imageAssets', assetId), {
        dataUrl: compressed.dataUrl,
        contentType: compressed.contentType,
        width: compressed.width,
        height: compressed.height,
        sizeBytes: compressed.sizeBytes,
        published: params.published,
        ownerId: params.ownerId,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, assetPath);
    }

    firestoreImageCache.set(assetId, compressed.dataUrl);
    url = `${FIRESTORE_IMAGE_PREFIX}${assetId}`;
    storagePath = `firestore/imageAssets/${assetId}`;
    finalContentType = compressed.contentType;
    finalSizeBytes = compressed.sizeBytes;
    params.onProgress?.(88);
  }

  const mediaId = generateDocId('media');
  const payload = stripUndefined({
    title: params.title.trim().slice(0, 120) || safeName,
    description: params.description?.trim().slice(0, 400),
    url,
    storagePath,
    category: params.category,
    linkedEntityType: params.linkedEntityType,
    linkedEntityId: params.linkedEntityId?.trim().slice(0, 128),
    contentType: finalContentType,
    sizeBytes: finalSizeBytes,
    published: params.published,
    ownerId: params.ownerId,
  });

  try {
    await setDoc(doc(db, 'mediaItems', mediaId), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    params.onProgress?.(100);
    return {
      ...(payload as Omit<MediaItem, 'id' | 'createdAt'>),
      id: mediaId,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mediaItems/${mediaId}`);
  }
}

export async function toggleMediaPublish(item: MediaItem, published: boolean): Promise<void> {
  await togglePublishField('mediaItems', item.id, published);
  const fsAssetId = extractFirestoreImageId(item.url);
  if (fsAssetId) {
    try {
      await updateDoc(doc(db, 'imageAssets', fsAssetId), { published });
    } catch (err) {
      console.warn('Could not sync imageAsset publish flag:', err);
    }
  }
}

export async function updateMediaItemMetadata(
  item: MediaItem,
  updates: {
    title: string;
    description?: string;
    category: MediaCategory;
    linkedEntityType: LinkedEntityType;
    linkedEntityId?: string;
    published: boolean;
  }
): Promise<void> {
  const path = `mediaItems/${item.id}`;
  const payload = {
    title: updates.title.trim().slice(0, 120) || item.title,
    description: (updates.description ?? '').trim().slice(0, 400),
    category: updates.category,
    linkedEntityType: updates.linkedEntityType,
    linkedEntityId: (updates.linkedEntityId ?? '').trim().slice(0, 128),
    published: updates.published,
  };
  try {
    await updateDoc(doc(db, 'mediaItems', item.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  const fsAssetId = extractFirestoreImageId(item.url);
  if (fsAssetId && updates.published !== item.published) {
    try {
      await updateDoc(doc(db, 'imageAssets', fsAssetId), { published: updates.published });
    } catch (err) {
      console.warn('Could not sync imageAsset publish flag:', err);
    }
  }
}

export async function deleteMediaAsset(item: MediaItem): Promise<void> {
  const fsAssetId = extractFirestoreImageId(item.url);
  if (fsAssetId) {
    firestoreImageCache.delete(fsAssetId);
    try {
      await deleteDoc(doc(db, 'imageAssets', fsAssetId));
    } catch (err) {
      console.warn('Firestore image asset removal skipped or missing:', err);
    }
  } else {
    try {
      if (item.storagePath && !item.storagePath.startsWith('/src/assets/')) {
        await deleteObject(ref(storage, item.storagePath));
      }
    } catch (err) {
      console.warn('Storage object removal skipped or missing:', err);
    }
  }
  await deleteCollectionDoc('mediaItems', item.id);
}

const CONTENT_COLLECTIONS = [
  'matches',
  'freeScrims',
  'paidScrims',
  'roomDetails',
  'tournaments',
  'announcements',
  'results',
  'playerLeaderboard',
] as const;

export async function clearAllDemoData(): Promise<number> {
  let deletedCount = 0;
  try {
    for (const colName of CONTENT_COLLECTIONS) {
      const snap = await getDocs(collection(db, colName));
      const demoDocs = snap.docs.filter(
        (d) => d.id.startsWith('demo-') || Boolean((d.data() as { isDemo?: boolean }).isDemo)
      );
      for (let i = 0; i < demoDocs.length; i += 400) {
        const batch = writeBatch(db);
        const chunk = demoDocs.slice(i, i + 400);
        for (const d of chunk) {
          batch.delete(d.ref);
        }
        await batch.commit();
        deletedCount += chunk.length;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'clearAllDemoData');
  }
  return deletedCount;
}

export type SaveMatchPayload = Omit<MatchItem, 'id' | 'createdAt' | 'updatedAt'>;
export type SaveFreeScrimPayload = Omit<FreeScrimItem, 'id' | 'createdAt' | 'updatedAt'>;
export type SavePaidScrimPayload = Omit<PaidScrimItem, 'id' | 'createdAt' | 'updatedAt'>;
export type SaveRoomPayload = Omit<RoomDetailItem, 'id' | 'createdAt' | 'updatedAt'>;
export type SaveTournamentPayload = Omit<TournamentItem, 'id' | 'createdAt' | 'updatedAt'>;
export type SaveAnnouncementPayload = Omit<AnnouncementItem, 'id' | 'createdAt' | 'updatedAt'>;
export type SaveResultPayload = Omit<ResultItem, 'id' | 'createdAt' | 'updatedAt'>;
export type SavePlayerLeaderboardPayload = Omit<PlayerLeaderboardEntry, 'id' | 'createdAt' | 'updatedAt'>;
