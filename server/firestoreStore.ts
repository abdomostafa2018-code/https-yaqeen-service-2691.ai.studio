import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import type * as webpush from 'web-push';

export const PUSH_SUBS_COLLECTION = 'Push_subscriptions';
export const CONTACT_MESSAGES_COLLECTION = 'contact_messages';

export function isFirestoreStoreEnabled(): boolean {
  return process.env.PUSH_SUBS_STORE?.trim().toLowerCase() === 'firestore';
}

export function getFirebaseProjectId(): string {
  return process.env.FIREBASE_PROJECT_ID?.trim() || 'yaqeen-9f271';
}

export function getFirestoreDatabaseId(): string {
  const raw = process.env.FIRESTORE_DATABASE_ID?.trim() || '';
  return raw || '(default)';
}

let cachedDb: Firestore | null = null;
let initFailed = false;

export function getFirestoreDb(): Firestore | null {
  if (cachedDb) return cachedDb;
  if (initFailed) return null;
  try {
    const projectId = getFirebaseProjectId();
    const dbId = getFirestoreDatabaseId();
    // Uses Application Default Credentials (ADC) — never service account JSON keys.
    const app = getApps().length ? getApp() : initializeApp({ projectId });
    cachedDb = dbId === '(default)' ? getFirestore(app) : getFirestore(app, dbId);
    return cachedDb;
  } catch (err: unknown) {
    initFailed = true;
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[firestore] init failed: ${msg}`);
    return null;
  }
}

export interface FirestorePushSubRecord {
  key: string;
  subscription: webpush.PushSubscription;
  prefs: Record<string, unknown>;
  lastSalawatMs: number;
  lastIstighfarMs: number;
  lastNafahaMs: number;
  firedKeys: string[];
}

export interface FirestoreContactMessageRecord {
  id: string;
  name: string;
  topic: string;
  message: string;
  createdAt: string;
}

export async function checkFirestoreConnection(): Promise<{
  ok: boolean;
  projectId: string;
  databaseId: string;
  errorCode?: string | number;
  errorMessage?: string;
}> {
  const projectId = getFirebaseProjectId();
  const databaseId = getFirestoreDatabaseId();
  const db = getFirestoreDb();
  if (!db) {
    return {
      ok: false,
      projectId,
      databaseId,
      errorMessage: 'تعذّر تهيئة عميل Firebase Admin SDK.',
    };
  }
  try {
    await db.collection(PUSH_SUBS_COLLECTION).limit(1).get();
    return { ok: true, projectId, databaseId };
  } catch (err: unknown) {
    const code = (err as { code?: string | number })?.code;
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, projectId, databaseId, errorCode: code, errorMessage: msg };
  }
}

export async function loadPushSubsFromFirestore(
  maxCount: number
): Promise<{ ok: boolean; items: FirestorePushSubRecord[]; error?: string }> {
  const db = getFirestoreDb();
  if (!db) return { ok: false, items: [], error: 'Firestore client unavailable' };
  try {
    const snap = await db.collection(PUSH_SUBS_COLLECTION).limit(maxCount).get();
    const items: FirestorePushSubRecord[] = [];
    for (const doc of snap.docs) {
      const data = doc.data() as Partial<FirestorePushSubRecord>;
      if (!data.subscription || !data.prefs) continue;
      items.push({
        key: doc.id,
        subscription: data.subscription,
        prefs: data.prefs,
        lastSalawatMs: Number(data.lastSalawatMs) || 0,
        lastIstighfarMs: Number(data.lastIstighfarMs) || 0,
        lastNafahaMs: Number(data.lastNafahaMs) || 0,
        firedKeys: Array.isArray(data.firedKeys)
          ? data.firedKeys.filter((k): k is string => typeof k === 'string')
          : [],
      });
    }
    return { ok: true, items };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[firestore] load Push_subscriptions failed: ${msg}`);
    return { ok: false, items: [], error: msg };
  }
}

export async function upsertPushSubToFirestore(
  record: FirestorePushSubRecord
): Promise<boolean> {
  const db = getFirestoreDb();
  if (!db) return false;
  if (!/^[a-f0-9]{64}$/.test(record.key)) return false;
  try {
    const ref = db.collection(PUSH_SUBS_COLLECTION).doc(record.key);
    await ref.set(
      {
        subscription: record.subscription,
        prefs: record.prefs,
        lastSalawatMs: record.lastSalawatMs,
        lastIstighfarMs: record.lastIstighfarMs,
        lastNafahaMs: record.lastNafahaMs,
        firedKeys: record.firedKeys,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[firestore] upsert Push_subscriptions failed: ${msg}`);
    return false;
  }
}

export async function deletePushSubFromFirestore(key: string): Promise<boolean> {
  const db = getFirestoreDb();
  if (!db) return false;
  if (!/^[a-f0-9]{64}$/.test(key)) return false;
  try {
    await db.collection(PUSH_SUBS_COLLECTION).doc(key).delete();
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[firestore] delete Push_subscriptions failed: ${msg}`);
    return false;
  }
}

export async function saveContactMessageToFirestore(
  entry: FirestoreContactMessageRecord
): Promise<boolean> {
  const db = getFirestoreDb();
  if (!db) return false;
  if (!entry.id || entry.id.length > 100) return false;
  try {
    await db.collection(CONTACT_MESSAGES_COLLECTION).doc(entry.id).set({
      id: entry.id,
      name: entry.name,
      topic: entry.topic,
      message: entry.message,
      createdAt: entry.createdAt,
      createdAtServer: FieldValue.serverTimestamp(),
    });
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[firestore] save contact_messages failed: ${msg}`);
    return false;
  }
}
