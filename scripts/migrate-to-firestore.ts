import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { FieldValue } from 'firebase-admin/firestore';
import {
  CONTACT_MESSAGES_COLLECTION,
  PUSH_SUBS_COLLECTION,
  checkFirestoreConnection,
  getFirestoreDb,
} from '../server/firestoreStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = process.env.DATA_DIR?.trim()
  ? path.resolve(process.env.DATA_DIR.trim())
  : path.resolve(ROOT_DIR, 'data');

const PUSH_SUBS_FILE = path.resolve(DATA_DIR, 'push-subs.json');
const CONTACT_MESSAGES_FILE = path.resolve(DATA_DIR, 'contact-messages.json');

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function isAlreadyExistsError(err: unknown): boolean {
  const code = (err as { code?: number | string })?.code;
  return code === 6 || code === 'ALREADY_EXISTS' || code === 'already-exists';
}

async function migratePushSubs(): Promise<void> {
  const db = getFirestoreDb();
  if (!db) throw new Error('Firestore DB unavailable');
  if (!PUSH_SUBS_FILE.startsWith(DATA_DIR + path.sep) || !fs.existsSync(PUSH_SUBS_FILE)) {
    console.log('[migrate] Push_subscriptions: no local push-subs.json found (source=0).');
    return;
  }
  const raw = JSON.parse(fs.readFileSync(PUSH_SUBS_FILE, 'utf-8'));
  if (!Array.isArray(raw)) {
    console.log('[migrate] Push_subscriptions: invalid JSON array, skipped.');
    return;
  }
  let created = 0;
  let skippedExisting = 0;
  let invalid = 0;
  let failed = 0;

  for (const item of raw) {
    const endpoint = typeof item?.subscription?.endpoint === 'string' ? item.subscription.endpoint : '';
    const p256dh = typeof item?.subscription?.keys?.p256dh === 'string' ? item.subscription.keys.p256dh : '';
    const auth = typeof item?.subscription?.keys?.auth === 'string' ? item.subscription.keys.auth : '';
    if (!endpoint || !p256dh || !auth || !item?.prefs || typeof item.prefs !== 'object') {
      invalid += 1;
      continue;
    }
    const docId =
      typeof item.key === 'string' && /^[a-f0-9]{64}$/.test(item.key)
        ? item.key
        : sha256Hex(endpoint);
    try {
      await db.collection(PUSH_SUBS_COLLECTION).doc(docId).create({
        subscription: { endpoint, keys: { p256dh, auth } },
        prefs: item.prefs,
        lastSalawatMs: Number(item.lastSalawatMs) || 0,
        lastIstighfarMs: Number(item.lastIstighfarMs) || 0,
        lastNafahaMs: Number(item.lastNafahaMs) || 0,
        firedKeys: Array.isArray(item.firedKeys)
          ? item.firedKeys.filter((k: unknown): k is string => typeof k === 'string').slice(-120)
          : [],
        migratedFromFile: true,
        updatedAt: FieldValue.serverTimestamp(),
      });
      created += 1;
    } catch (err) {
      if (isAlreadyExistsError(err)) {
        skippedExisting += 1;
      } else {
        failed += 1;
      }
    }
  }

  const totalSnap = await db.collection(PUSH_SUBS_COLLECTION).count().get();
  console.log(
    JSON.stringify({
      collection: PUSH_SUBS_COLLECTION,
      sourceCount: raw.length,
      created,
      skippedExisting,
      invalid,
      failed,
      firestoreTotal: totalSnap.data().count,
    })
  );
  if (failed > 0) process.exitCode = 1;
}

async function migrateContactMessages(): Promise<void> {
  const db = getFirestoreDb();
  if (!db) throw new Error('Firestore DB unavailable');
  if (!CONTACT_MESSAGES_FILE.startsWith(DATA_DIR + path.sep) || !fs.existsSync(CONTACT_MESSAGES_FILE)) {
    console.log('[migrate] contact_messages: no local contact-messages.json found (source=0).');
    return;
  }
  const raw = JSON.parse(fs.readFileSync(CONTACT_MESSAGES_FILE, 'utf-8'));
  if (!Array.isArray(raw)) {
    console.log('[migrate] contact_messages: invalid JSON array, skipped.');
    return;
  }
  let created = 0;
  let skippedExisting = 0;
  let invalid = 0;
  let failed = 0;

  for (const item of raw) {
    const id = typeof item?.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 100) : '';
    const message = typeof item?.message === 'string' ? item.message.trim().slice(0, 2000) : '';
    if (!id || !message) {
      invalid += 1;
      continue;
    }
    try {
      await db.collection(CONTACT_MESSAGES_COLLECTION).doc(id).create({
        id,
        name: typeof item.name === 'string' ? item.name.trim().slice(0, 80) : 'زائر',
        topic: typeof item.topic === 'string' ? item.topic.trim().slice(0, 32) : 'other',
        message,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        migratedFromFile: true,
        createdAtServer: FieldValue.serverTimestamp(),
      });
      created += 1;
    } catch (err) {
      if (isAlreadyExistsError(err)) {
        skippedExisting += 1;
      } else {
        failed += 1;
      }
    }
  }

  const totalSnap = await db.collection(CONTACT_MESSAGES_COLLECTION).count().get();
  console.log(
    JSON.stringify({
      collection: CONTACT_MESSAGES_COLLECTION,
      sourceCount: raw.length,
      created,
      skippedExisting,
      invalid,
      failed,
      firestoreTotal: totalSnap.data().count,
    })
  );
  if (failed > 0) process.exitCode = 1;
}

async function main(): Promise<void> {
  const health = await checkFirestoreConnection();
  if (!health.ok) {
    console.error('[migrate] Firestore connection check failed:', JSON.stringify(health));
    process.exit(1);
  }
  console.log(`[migrate] Connected to ${health.projectId} / ${health.databaseId}`);
  await migratePushSubs();
  await migrateContactMessages();
  console.log('[migrate] Done. Local JSON files were preserved untouched.');
}

void main().catch((err) => {
  console.error('[migrate] fatal:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
