import { toAudioProxyUrl } from './audioSpeech';
import type { TawasheehTrack } from '../data/tawasheehData';

export const TAWASHEEH_CACHE_NAME = 'yaqeen-tawasheeh-offline-v1';
const DB_NAME = 'yaqeen_tawasheeh_db';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

export interface OfflineTrackMeta {
  id: string;
  url: string;
  title: string;
  artistName: string;
  artistId: TawasheehTrack['artistId'];
  durationSec: number;
  sizeBytes: number;
  downloadedAt: number;
  mimeType: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function putMeta(meta: OfflineTrackMeta): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(meta);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save metadata'));
    };
  });
}

async function deleteMeta(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to delete metadata'));
    };
  });
}

export async function listOfflineTawasheeh(): Promise<Record<string, OfflineTrackMeta>> {
  try {
    const db = await openDb();
    const list: OfflineTrackMeta[] = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        db.close();
        resolve((req.result as OfflineTrackMeta[]) || []);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to read metadata'));
      };
    });
    const map: Record<string, OfflineTrackMeta> = {};
    for (const item of list) {
      if (item && item.id) map[item.id] = item;
    }
    return map;
  } catch {
    return {};
  }
}

export async function getOfflineTawasheehBlobUrl(trackUrl: string): Promise<string | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await caches.open(TAWASHEEH_CACHE_NAME);
    const match = await cache.match(trackUrl);
    if (!match) return null;
    const blob = await match.blob();
    if (!blob || blob.size === 0) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export interface DownloadProgress {
  loadedBytes: number;
  totalBytes: number;
  percent: number; // 0..100
}

export async function downloadTawasheehOffline(
  track: TawasheehTrack,
  onProgress?: (progress: DownloadProgress) => void,
  signal?: AbortSignal
): Promise<OfflineTrackMeta> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    throw new Error('المتصفح الحالي لا يدعم التخزين بدون إنترنت.');
  }

  // Try direct HTTPS stream first, then existing same-origin audio proxy for CORS reliability
  const candidates = [track.url, toAudioProxyUrl(track.url)];
  let response: Response | null = null;
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, { mode: 'cors', signal });
      if (res.ok) {
        response = res;
        break;
      }
    } catch (err) {
      if (signal?.aborted) throw err;
    }
  }

  if (!response) {
    throw new Error('تعذّر تحميل المقطع الآن — تحقق من اتصال الإنترنت وأعد المحاولة.');
  }

  const contentLengthHeader = Number(response.headers.get('content-length') || 0);
  const totalBytes =
    Number.isFinite(contentLengthHeader) && contentLengthHeader > 0
      ? contentLengthHeader
      : track.sizeBytes || 0;
  const mimeType = response.headers.get('content-type') || 'audio/mpeg';

  let blob: Blob;
  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let loadedBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loadedBytes += value.byteLength;
        const percent =
          totalBytes > 0 ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100)) : 50;
        onProgress?.({ loadedBytes, totalBytes, percent });
      }
    }
    blob = new Blob(chunks as BlobPart[], { type: mimeType });
  } else {
    blob = await response.blob();
  }

  const cache = await caches.open(TAWASHEEH_CACHE_NAME);
  await cache.put(
    track.url,
    new Response(blob, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Length': String(blob.size),
      },
    })
  );

  const meta: OfflineTrackMeta = {
    id: track.id,
    url: track.url,
    title: track.title,
    artistName: track.artistName,
    artistId: track.artistId,
    durationSec: track.durationSec,
    sizeBytes: blob.size || track.sizeBytes,
    downloadedAt: Date.now(),
    mimeType,
  };
  await putMeta(meta);
  onProgress?.({ loadedBytes: meta.sizeBytes, totalBytes: meta.sizeBytes, percent: 100 });
  return meta;
}

export async function removeOfflineTawasheeh(track: TawasheehTrack): Promise<void> {
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await caches.open(TAWASHEEH_CACHE_NAME);
      await cache.delete(track.url);
    } catch {
      // ignore
    }
  }
  await deleteMeta(track.id).catch(() => undefined);
}
