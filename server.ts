import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import * as webpush from 'web-push';
import { CITIES, calculatePrayerTimes, getCityLocalParts, isValidIanaTimezone, PRAYER_LABELS } from './src/utils/prayerTimes.ts';
import { ISTIGHFAR_PHRASES, QURANIC_NAFAHAT, SALAWAT_PHRASES } from './src/data/adhanVoices.ts';
import type { CalculationMethodId } from './src/types.ts';
import {
  checkFirestoreConnection,
  claimPushFiredKeyInFirestore,
  claimPushPeriodicSlotInFirestore,
  deletePushSubFromFirestore,
  getPushSubStatusInFirestore,
  isFirestoreStoreEnabled,
  loadPushSubsFromFirestore,
  saveContactMessageToFirestore,
  upsertPushSubToFirestore,
} from './server/firestoreStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Initialize Web Push VAPID keys from environment without crashing if missing/invalid
let vapidReady = false;
let vapidPublicKey = '';

function initVapid(): void {
  const envVapidPublic = process.env.VAPID_PUBLIC_KEY?.trim() || '';
  const envVapidPrivate = process.env.VAPID_PRIVATE_KEY?.trim() || '';
  const vapidSubject = process.env.VAPID_SUBJECT?.trim() || 'mailto:admin@yaqeen.app';

  if (!envVapidPublic || !envVapidPrivate) {
    vapidReady = false;
    vapidPublicKey = '';
    console.warn('[push] VAPID_PUBLIC_KEY or VAPID_PRIVATE_KEY is missing; Web Push disabled.');
    return;
  }

  try {
    webpush.setVapidDetails(vapidSubject, envVapidPublic, envVapidPrivate);
    vapidPublicKey = envVapidPublic;
    vapidReady = true;
  } catch (err: unknown) {
    vapidReady = false;
    vapidPublicKey = '';
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('[push] Invalid VAPID configuration; Web Push disabled:', msg);
  }
}

initVapid();

const ALLOWED_PUSH_HOST_SUFFIXES = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'updates.push.services.mozilla.com',
  'web.push.apple.com',
  '.notify.windows.com',
  '.push.samsungosp.com',
];

const VALID_METHODS = new Set<CalculationMethodId>([
  'egypt',
  'umm_al_qura',
  'mwl',
  'dubai',
  'kuwait',
  'karachi',
  'morocco',
  'isna',
]);

const VALID_VOICES = new Set([
  'makkah',
  'madinah',
  'egypt',
  'fajr-alafasy',
  'qatami',
  'hamathani',
  'imadi',
  'slimane',
]);

const ALLOWED_AUDIO_HOST_EXACT = new Set([
  'everyayah.com',
  'cdn.aladhan.com',
  'cdn.mp3quran.net',
  'archive.org',
]);

function isAllowedAudioHost(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_AUDIO_HOST_EXACT.has(host)) return parsed;
    if (/^server\d{1,2}\.mp3quran\.net$/.test(host)) return parsed;
    if (/^[a-z0-9-]+\.(us|ca)\.archive\.org$/.test(host) || /^[a-z0-9-]+\.archive\.org$/.test(host)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function isValidPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== 'string' || endpoint.length > 2048) return false;
  try {
    const parsed = new URL(endpoint);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) =>
      suffix.startsWith('.') ? host.endsWith(suffix) : host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

function hashEndpoint(endpoint: string): string {
  return crypto.createHash('sha256').update(endpoint).digest('hex');
}

const DATA_DIR = process.env.DATA_DIR?.trim()
  ? path.resolve(process.env.DATA_DIR.trim())
  : path.resolve(__dirname, 'data');
const PUSH_SUBS_FILE = path.resolve(DATA_DIR, 'push-subs.json');
const CONTACT_MESSAGES_FILE = path.resolve(DATA_DIR, 'contact-messages.json');

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // ignore read-only fs errors gracefully
  }
}

function writeFileAtomicSync(targetPath: string, content: string): boolean {
  if (!targetPath.startsWith(DATA_DIR + path.sep)) return false;
  ensureDataDir();
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  let fd: number | null = null;
  try {
    fd = fs.openSync(tmpPath, 'w');
    const buf = Buffer.from(content, 'utf-8');
    fs.writeSync(fd, buf, 0, buf.length);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = null;
    fs.renameSync(tmpPath, targetPath);
    return true;
  } catch (err: unknown) {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore
      }
    }
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore
    }
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[storage] atomic write failed for ${path.basename(targetPath)}: ${msg}`);
    return false;
  }
}

interface PushPrefs {
  masterEnabled: boolean;
  soundEnabled: boolean;
  lat: number;
  lng: number;
  timezoneOffset: number;
  timezone?: string;
  methodId: CalculationMethodId;
  prayersEnabled: {
    fajr: boolean;
    dhuhr: boolean;
    asr: boolean;
    maghrib: boolean;
    isha: boolean;
  };
  prayerLeadMinutes: number;
  tenMinReminderEnabled: boolean;
  adhanVoiceId: string;
  adhanUseSpecialFajr: boolean;
  salawatEnabled: boolean;
  salawatIntervalMinutes: number;
  salawatStartHour: number;
  salawatEndHour: number;
  istighfarEnabled: boolean;
  istighfarIntervalMinutes: number;
  nafahatEnabled: boolean;
  nafahatIntervalHours: number;
  morningAdhkarEnabled: boolean;
  morningAdhkarTime: string;
  eveningAdhkarEnabled: boolean;
  eveningAdhkarTime: string;
  wirdEnabled: boolean;
  wirdTime: string;
  qiyamEnabled: boolean;
  qiyamTime: string;
  sadaqahEnabled: boolean;
  sadaqahTime: string;
  fridayEnabled: boolean;
}

interface StoredPushSub {
  subscription: webpush.PushSubscription;
  prefs: PushPrefs;
  lastSalawatMs: number;
  lastIstighfarMs: number;
  lastNafahaMs: number;
  firedKeys: Set<string>;
}

const MAX_PUSH_SUBSCRIBERS = 500;
const MAX_FIRED_KEYS_PER_SUB = 120;
const pushSubscribers = new Map<string, StoredPushSub>();

function pruneFiredKeys(firedKeys: Set<string>, currentDateKey: string): boolean {
  const todayPrefix = `${currentDateKey}-`;
  let changed = false;
  for (const key of Array.from(firedKeys)) {
    if (!key.startsWith(todayPrefix)) {
      firedKeys.delete(key);
      changed = true;
    }
  }
  while (firedKeys.size > MAX_FIRED_KEYS_PER_SUB) {
    const oldest = firedKeys.values().next().value;
    if (oldest === undefined) break;
    firedKeys.delete(oldest);
    changed = true;
  }
  return changed;
}

function loadPushSubscribersFromDisk(): void {
  try {
    if (!PUSH_SUBS_FILE.startsWith(DATA_DIR + path.sep) || !fs.existsSync(PUSH_SUBS_FILE)) return;
    const raw = fs.readFileSync(PUSH_SUBS_FILE, 'utf-8');
    const arr = JSON.parse(raw) as Array<{
      key: string;
      subscription: webpush.PushSubscription;
      prefs: unknown;
      lastSalawatMs?: number;
      lastIstighfarMs?: number;
      lastNafahaMs?: number;
      firedKeys?: string[];
    }>;
    if (!Array.isArray(arr)) return;
    const now = Date.now();
    for (const item of arr.slice(-MAX_PUSH_SUBSCRIBERS)) {
      const sub = validatePushSubscription(item?.subscription);
      if (!sub || typeof item.key !== 'string') continue;
      const loadedFired = Array.isArray(item.firedKeys)
        ? item.firedKeys.filter((k): k is string => typeof k === 'string').slice(-MAX_FIRED_KEYS_PER_SUB)
        : [];
      pushSubscribers.set(item.key, {
        subscription: sub,
        prefs: sanitizePrefs(item.prefs),
        lastSalawatMs: Number(item.lastSalawatMs) || now,
        lastIstighfarMs: Number(item.lastIstighfarMs) || now,
        lastNafahaMs: Number(item.lastNafahaMs) || now,
        firedKeys: new Set<string>(loadedFired),
      });
    }
  } catch {
    // ignore corrupt/missing file
  }
}

function savePushSubscribersNow(): boolean {
  const serialized = Array.from(pushSubscribers.entries()).map(([key, v]) => ({
    key,
    subscription: v.subscription,
    prefs: v.prefs,
    lastSalawatMs: v.lastSalawatMs,
    lastIstighfarMs: v.lastIstighfarMs,
    lastNafahaMs: v.lastNafahaMs,
    firedKeys: Array.from(v.firedKeys).slice(-MAX_FIRED_KEYS_PER_SUB),
  }));
  return writeFileAtomicSync(PUSH_SUBS_FILE, JSON.stringify(serialized));
}

const FIRESTORE_SYNC_INTERVAL_MS = 15 * 60_000;
const FIRESTORE_SYNC_FAILURE_BACKOFF_MS = 5 * 60_000;
let lastFirestoreSyncMs = 0;
let lastFirestoreSyncFailureMs = 0;

const recentlyUpsertedMs = new Map<string, number>();

function applyLoadedFirestoreSubs(items: Array<{
  key: string;
  subscription: webpush.PushSubscription;
  prefs: Record<string, unknown>;
  lastSalawatMs: number;
  lastIstighfarMs: number;
  lastNafahaMs: number;
  firedKeys: string[];
}>): void {
  const now = Date.now();
  const nextKeys = new Set<string>();
  for (const item of items) {
    const sub = validatePushSubscription(item.subscription);
    if (!sub || !/^[a-f0-9]{64}$/.test(item.key)) continue;
    nextKeys.add(item.key);
    pushSubscribers.set(item.key, {
      subscription: sub,
      prefs: sanitizePrefs(item.prefs),
      lastSalawatMs: Number(item.lastSalawatMs) || now,
      lastIstighfarMs: Number(item.lastIstighfarMs) || now,
      lastNafahaMs: Number(item.lastNafahaMs) || now,
      firedKeys: new Set<string>(item.firedKeys.slice(-MAX_FIRED_KEYS_PER_SUB)),
    });
  }
  for (const existingKey of Array.from(pushSubscribers.keys())) {
    if (!nextKeys.has(existingKey)) {
      const upsertedAt = recentlyUpsertedMs.get(existingKey) ?? 0;
      // Guard newly registered Android/iPhone subscribers from concurrent stale sync deletes
      if (now - upsertedAt < 120_000) continue;
      pushSubscribers.delete(existingKey);
    }
  }
  lastFirestoreSyncMs = now;
  lastFirestoreSyncFailureMs = 0;
}

async function loadPushSubscribers(): Promise<void> {
  if (!isFirestoreStoreEnabled()) {
    loadPushSubscribersFromDisk();
    return;
  }
  const result = await loadPushSubsFromFirestore(MAX_PUSH_SUBSCRIBERS);
  if (!result.ok) {
    lastFirestoreSyncFailureMs = Date.now();
    console.warn('[firestore] falling back to local file cache on startup due to load error.');
    loadPushSubscribersFromDisk();
    return;
  }
  applyLoadedFirestoreSubs(result.items);
  console.log(`[firestore] loaded ${pushSubscribers.size} push subscription(s) into memory cache.`);
}

async function syncPushSubscribersFromFirestoreIfStale(): Promise<void> {
  if (!isFirestoreStoreEnabled()) return;
  const now = Date.now();
  if (lastFirestoreSyncMs > 0 && now - lastFirestoreSyncMs < FIRESTORE_SYNC_INTERVAL_MS) {
    return;
  }
  if (lastFirestoreSyncFailureMs > 0 && now - lastFirestoreSyncFailureMs < FIRESTORE_SYNC_FAILURE_BACKOFF_MS) {
    return;
  }
  const result = await loadPushSubsFromFirestore(MAX_PUSH_SUBSCRIBERS);
  if (!result.ok) {
    lastFirestoreSyncFailureMs = now;
    return;
  }
  applyLoadedFirestoreSubs(result.items);
}

async function persistPushSub(key: string, entry: StoredPushSub): Promise<boolean> {
  if (isFirestoreStoreEnabled()) {
    return upsertPushSubToFirestore({
      key,
      subscription: entry.subscription,
      prefs: entry.prefs as unknown as Record<string, unknown>,
      lastSalawatMs: entry.lastSalawatMs,
      lastIstighfarMs: entry.lastIstighfarMs,
      lastNafahaMs: entry.lastNafahaMs,
      firedKeys: Array.from(entry.firedKeys).slice(-MAX_FIRED_KEYS_PER_SUB),
    });
  }
  return savePushSubscribersNow();
}

async function removePushSub(key: string): Promise<void> {
  if (isFirestoreStoreEnabled()) {
    await deletePushSubFromFirestore(key);
    return;
  }
  savePushSubscribersNow();
}

function sanitizePrefs(raw: unknown): PushPrefs {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const clampNum = (v: unknown, min: number, max: number, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  const prayersRaw =
    obj.prayersEnabled && typeof obj.prayersEnabled === 'object'
      ? (obj.prayersEnabled as Record<string, unknown>)
      : {};
  const methodCandidate = String(obj.methodId ?? 'egypt') as CalculationMethodId;
  const voiceCandidate = String(obj.adhanVoiceId ?? 'makkah');
  const sanitizeTime = (v: unknown, fallback: string) => {
    const s = typeof v === 'string' ? v.trim() : '';
    return /^([01]\d|2[0-3]):([0-5]\d)$/.test(s) ? s : fallback;
  };
  return {
    masterEnabled: obj.masterEnabled !== false,
    soundEnabled: obj.soundEnabled !== false,
    lat: clampNum(obj.lat, -90, 90, 30.0444),
    lng: clampNum(obj.lng, -180, 180, 31.2357),
    timezoneOffset: clampNum(obj.timezoneOffset, -12, 14, 2),
    timezone: isValidIanaTimezone(obj.timezone) ? obj.timezone.trim() : undefined,
    methodId: VALID_METHODS.has(methodCandidate) ? methodCandidate : 'egypt',
    prayersEnabled: {
      fajr: prayersRaw.fajr !== false,
      dhuhr: prayersRaw.dhuhr !== false,
      asr: prayersRaw.asr !== false,
      maghrib: prayersRaw.maghrib !== false,
      isha: prayersRaw.isha !== false,
    },
    prayerLeadMinutes: clampNum(obj.prayerLeadMinutes, 0, 30, 0),
    tenMinReminderEnabled: obj.tenMinReminderEnabled !== false,
    adhanVoiceId: VALID_VOICES.has(voiceCandidate) ? voiceCandidate : 'makkah',
    adhanUseSpecialFajr: obj.adhanUseSpecialFajr !== false,
    salawatEnabled: obj.salawatEnabled !== false,
    salawatIntervalMinutes: clampNum(obj.salawatIntervalMinutes, 15, 240, 30),
    salawatStartHour: clampNum(obj.salawatStartHour, 0, 23, 7),
    salawatEndHour: clampNum(obj.salawatEndHour, 0, 23, 23),
    istighfarEnabled: obj.istighfarEnabled !== false,
    istighfarIntervalMinutes: clampNum(obj.istighfarIntervalMinutes, 15, 240, 60),
    nafahatEnabled: obj.nafahatEnabled !== false,
    nafahatIntervalHours: clampNum(obj.nafahatIntervalHours, 1, 24, 5),
    morningAdhkarEnabled: obj.morningAdhkarEnabled !== false,
    morningAdhkarTime: sanitizeTime(obj.morningAdhkarTime, '06:30'),
    eveningAdhkarEnabled: obj.eveningAdhkarEnabled !== false,
    eveningAdhkarTime: sanitizeTime(obj.eveningAdhkarTime, '17:30'),
    wirdEnabled: obj.wirdEnabled !== false,
    wirdTime: sanitizeTime(obj.wirdTime, '21:00'),
    qiyamEnabled: obj.qiyamEnabled === true,
    qiyamTime: sanitizeTime(obj.qiyamTime, '03:00'),
    sadaqahEnabled: obj.sadaqahEnabled === true,
    sadaqahTime: sanitizeTime(obj.sadaqahTime, '10:00'),
    fridayEnabled: obj.fridayEnabled !== false,
  };
}

function validatePushSubscription(raw: unknown): webpush.PushSubscription | null {
  if (!raw || typeof raw !== 'object') return null;
  const sub = raw as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (!isValidPushEndpoint(sub.endpoint)) return null;
  const p256dh = typeof sub.keys?.p256dh === 'string' ? sub.keys.p256dh.trim() : '';
  const auth = typeof sub.keys?.auth === 'string' ? sub.keys.auth.trim() : '';
  if (!p256dh || !auth || p256dh.length > 256 || auth.length > 128) return null;
  return {
    endpoint: sub.endpoint,
    keys: { p256dh, auth },
  };
}

function inferIanaTimezoneForPrefs(prefs: PushPrefs): string | undefined {
  if (prefs.timezone && isValidIanaTimezone(prefs.timezone)) return prefs.timezone;
  // Recover IANA timezone for legacy subscriptions created before `timezone` was persisted
  const match = CITIES.find(
    (c) => Math.abs(c.lat - prefs.lat) <= 0.35 && Math.abs(c.lng - prefs.lng) <= 0.35
  );
  if (match?.timezone && isValidIanaTimezone(match.timezone)) return match.timezone;
  return undefined;
}

async function sendWebPushPayload(
  subKey: string,
  sub: webpush.PushSubscription,
  payload: Record<string, unknown>,
  deliveryOptions?: { urgency?: 'very-low' | 'low' | 'normal' | 'high'; ttlSeconds?: number }
): Promise<boolean> {
  if (!vapidReady) return false;
  const isHighPriority =
    deliveryOptions?.urgency === 'high' ||
    Boolean(payload.playAdhan) ||
    payload.kind === 'adhan' ||
    payload.kind === 'prayer-reminder' ||
    payload.priority === 'high';
  const urgency: 'very-low' | 'low' | 'normal' | 'high' =
    deliveryOptions?.urgency ?? (isHighPriority ? 'high' : 'normal');
  const ttlSeconds =
    typeof deliveryOptions?.ttlSeconds === 'number' && deliveryOptions.ttlSeconds > 0
      ? Math.floor(deliveryOptions.ttlSeconds)
      : payload.kind === 'prayer-reminder'
      ? 600
      : payload.playAdhan || payload.kind === 'adhan'
      ? 900
      : 3600;
  const enrichedPayload: Record<string, unknown> = {
    nid:
      typeof payload.nid === 'string' && payload.nid.trim()
        ? payload.nid.trim()
        : crypto.randomUUID(),
    ...payload,
  };
  try {
    await webpush.sendNotification(sub, JSON.stringify(enrichedPayload), {
      TTL: ttlSeconds,
      urgency,
      headers: {
        Urgency: urgency,
      },
    });
    return true;
  } catch (err: unknown) {
    const status = (err as { statusCode?: number })?.statusCode;
    const msg = err instanceof Error ? err.message : String(err);
    let endpointHost = 'unknown';
    try {
      endpointHost = new URL(sub.endpoint).hostname;
    } catch {
      // ignore
    }
    console.warn(`[push] send failed (host=${endpointHost}, status=${status ?? 'unknown'}): ${msg}`);
    if (status === 404 || status === 410) {
      pushSubscribers.delete(subKey);
      await removePushSub(subKey);
    }
    return false;
  }
}

const SYSTEM_INSTRUCTION = `أنت "يقين"، مساعد معرفي إسلامي رصين وموثوق باللغة العربية الفصحى المبسّطة واللطيفة.
التزم بالقواعد التالية بدقة:
1. أجب بأسلوب هادئ، متوازن، مبني على القرآن الكريم والسنة النبوية الصحيحة وأقوال أهل العلم المعتبرين.
2. عند الاستشهاد بآية قرآنية أو حديث نبوي، اذكر السورة أو المصدر قدر الإمكان ولا تختلق نصاً أو رقماً لآية أو حديث لست متأكداً منه.
3. إذا سُئلت في مسألة خلافية فقهية، اعرض الرأي الراجح بلطف مع الإشارة باختصار لوجود خلاف معتبر عند أهل العلم.
4. في الفتاوى الشخصية الحساسة (كالطلاق والمواريث المعقدة والأمور الطبية أو القضائية)، وجّه السائل بلطف لمراجعة دار الإفتاء أو عالم ثقة أو المختص.
5. قدّم إجابات منظمة وواضحة ومختصرة دون إطالة مملة.
6. لا تذكر أي معلومات تقنية عن النماذج أو الأنظمة التي تعمل عليها.`;

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

const app = express();
app.use(express.json({ limit: '512kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/push/public-key', (_req, res) => {
  if (!vapidReady || !vapidPublicKey) {
    res.status(503).json({ error: 'خدمة إشعارات الخلفية غير مفعّلة حالياً على الخادم.' });
    return;
  }
  res.json({ publicKey: vapidPublicKey });
});

app.post('/api/push/subscribe', async (req, res) => {
  const body = req.body as {
    subscription?: unknown;
    prefs?: unknown;
    previousEndpoint?: unknown;
    preservePrefs?: unknown;
  } | undefined;
  const sub = validatePushSubscription(body?.subscription);
  if (!sub) {
    res.status(400).json({ error: 'بيانات الاشتراك في الإشعارات غير صالحة.' });
    return;
  }
  const key = hashEndpoint(sub.endpoint);
  const previousKey =
    typeof body?.previousEndpoint === 'string' && isValidPushEndpoint(body.previousEndpoint)
      ? hashEndpoint(body.previousEndpoint)
      : null;
  const existingPrev = previousKey && previousKey !== key ? pushSubscribers.get(previousKey) : undefined;
  const existing = pushSubscribers.get(key) ?? existingPrev;
  const useExistingPrefs = body?.preservePrefs === true && Boolean(existing) && !body?.prefs;
  const prefs = useExistingPrefs && existing ? existing.prefs : sanitizePrefs(body?.prefs);

  if (!pushSubscribers.has(key) && !existingPrev && pushSubscribers.size >= MAX_PUSH_SUBSCRIBERS) {
    const oldestKey = pushSubscribers.keys().next().value;
    if (oldestKey) {
      pushSubscribers.delete(oldestKey);
      if (isFirestoreStoreEnabled()) {
        await deletePushSubFromFirestore(oldestKey);
      }
    }
  }
  const now = Date.now();
  const nextEntry: StoredPushSub = {
    subscription: sub,
    prefs,
    lastSalawatMs: existing?.lastSalawatMs ?? now,
    lastIstighfarMs: existing?.lastIstighfarMs ?? now,
    lastNafahaMs: existing?.lastNafahaMs ?? now,
    firedKeys: existing?.firedKeys ?? new Set<string>(),
  };
  pushSubscribers.set(key, nextEntry);
  recentlyUpsertedMs.set(key, now);
  if (existingPrev && previousKey) {
    pushSubscribers.delete(previousKey);
    recentlyUpsertedMs.delete(previousKey);
    if (isFirestoreStoreEnabled()) {
      await deletePushSubFromFirestore(previousKey);
    }
  }
  const persisted = await persistPushSub(key, nextEntry);
  if (!persisted) {
    res.status(500).json({ error: 'تعذّر حفظ اشتراك الإشعارات فورياً على الخادم.' });
    return;
  }
  res.json({ ok: true, persisted: true, storeMode: isFirestoreStoreEnabled() ? 'firestore' : 'file' });
});

app.post('/api/push/status', async (req, res) => {
  const body = req.body as { endpoint?: unknown; subscription?: { endpoint?: unknown } } | undefined;
  const endpointRaw =
    typeof body?.endpoint === 'string'
      ? body.endpoint
      : typeof body?.subscription?.endpoint === 'string'
      ? body.subscription.endpoint
      : '';
  const validEndpoint = isValidPushEndpoint(endpointRaw) ? endpointRaw : null;
  const key = validEndpoint ? hashEndpoint(validEndpoint) : null;
  const useFirestore = isFirestoreStoreEnabled();

  if (!useFirestore) {
    res.json({
      ok: true,
      vapidReady,
      storeMode: 'file',
      firestoreConnected: false,
      registered: key ? pushSubscribers.has(key) : false,
    });
    return;
  }

  const conn = await checkFirestoreConnection();
  let registered = key ? pushSubscribers.has(key) : false;
  let lastUpdatedAt: string | undefined;
  let subError: string | undefined;

  if (key && conn.ok) {
    const docStatus = await getPushSubStatusInFirestore(key);
    if (docStatus.ok) {
      registered = docStatus.exists;
      lastUpdatedAt = docStatus.updatedAt;
    } else {
      subError = docStatus.error;
    }
  }

  res.json({
    ok: true,
    vapidReady,
    storeMode: 'firestore',
    firestoreConnected: conn.ok,
    firestoreError: conn.ok ? undefined : conn.errorMessage || subError,
    registered,
    lastUpdatedAt,
  });
});

app.post('/api/push/unsubscribe', async (req, res) => {
  const body = req.body as { endpoint?: unknown } | undefined;
  if (typeof body?.endpoint === 'string' && isValidPushEndpoint(body.endpoint)) {
    const key = hashEndpoint(body.endpoint);
    pushSubscribers.delete(key);
    recentlyUpsertedMs.delete(key);
    await removePushSub(key);
  }
  res.json({ ok: true });
});

function timingSafeSecretMatch(provided: string, expected: string): boolean {
  const providedDigest = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

// Background Web Push scheduler (callable via external cron POST /api/push/tick AND 30s local fallback)
let isTickRunning = false;
async function checkServerPushReminders(): Promise<{
  checkedSubscribers: number;
  notificationsQueued: number;
  skippedOverlap: boolean;
}> {
  if (isTickRunning) {
    return { checkedSubscribers: 0, notificationsQueued: 0, skippedOverlap: true };
  }
  isTickRunning = true;
  let checkedSubscribers = 0;
  let notificationsQueued = 0;
  const dirtySubKeys = new Set<string>();
  const urgentPrayerTasks: Array<Promise<boolean>> = [];
  const otherSendTasks: Array<Promise<boolean>> = [];
  const useFirestore = isFirestoreStoreEnabled();

  try {
    if (useFirestore) {
      await syncPushSubscribersFromFirestoreIfStale();
    }

    const nowUtcDate = new Date();
    const nowUtcMs = nowUtcDate.getTime();
    for (const [subKey, entry] of Array.from(pushSubscribers.entries())) {
      const { prefs, subscription } = entry;
      if (!prefs.masterEnabled) continue;
      checkedSubscribers += 1;

      // Compute city-local date/time and exact DST-aware UTC offset using IANA timezone (with legacy city fallback)
      const resolvedTz = inferIanaTimezoneForPrefs(prefs);
      const local = getCityLocalParts(nowUtcDate, resolvedTz, prefs.timezoneOffset);
      const { year: y, month: m, day: d, hour: hr, minute: mn, dayOfWeek, dateKey, hhmm, offsetHours } = local;
      const minsNow = hr * 60 + mn;

      // Remove only previous-date dedupe keys (never wipe today's keys inside catch-up window)
      if (pruneFiredKeys(entry.firedKeys, dateKey) && !useFirestore) {
        dirtySubKeys.add(subKey);
      }

      const cityBaseDate = new Date(y, m - 1, d, 12, 0, 0, 0);
      const times = calculatePrayerTimes(
        cityBaseDate,
        prefs.lat,
        prefs.lng,
        prefs.methodId,
        offsetHours
      );

      let subDeletedInFirestore = false;
      const tryClaimFiredKey = async (dedupeKey: string): Promise<boolean> => {
        if (entry.firedKeys.has(dedupeKey)) return false;
        if (useFirestore) {
          const claim = await claimPushFiredKeyInFirestore(
            subKey,
            dedupeKey,
            dateKey,
            MAX_FIRED_KEYS_PER_SUB
          );
          if (claim === 'missing') {
            pushSubscribers.delete(subKey);
            subDeletedInFirestore = true;
            return false;
          }
          if (claim === 'already_fired') {
            entry.firedKeys.add(dedupeKey);
            return false;
          }
          if (claim === 'error') {
            // Never silently drop prayer/Adhan alerts on transient Firestore transaction errors —
            // fall back safely to per-instance in-memory dedupe so Android & iPhone still receive alerts.
            console.warn(`[firestore] claimFiredKey fallback to in-memory dedupe for ${dedupeKey}`);
          }
          entry.firedKeys.add(dedupeKey);
          return true;
        }
        entry.firedKeys.add(dedupeKey);
        dirtySubKeys.add(subKey);
        return true;
      };

      const tryClaimPeriodic = async (
        field: 'lastSalawatMs' | 'lastIstighfarMs' | 'lastNafahaMs',
        intervalMs: number
      ): Promise<boolean> => {
        if (nowUtcMs - entry[field] < intervalMs) return false;
        if (useFirestore) {
          const claim = await claimPushPeriodicSlotInFirestore(subKey, field, intervalMs, nowUtcMs);
          if (claim === 'missing') {
            pushSubscribers.delete(subKey);
            subDeletedInFirestore = true;
            return false;
          }
          if (claim === 'already_fired') {
            entry[field] = nowUtcMs;
            return false;
          }
          if (claim === 'error') {
            console.warn(`[firestore] claimPeriodic fallback to in-memory dedupe for ${field}`);
          }
          entry[field] = nowUtcMs;
          return true;
        }
        entry[field] = nowUtcMs;
        dirtySubKeys.add(subKey);
        return true;
      };

      const prayerKeys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
      const minutesSince = (nowMin: number, target: number) => (nowMin - target + 1440) % 1440;
      for (const pk of prayerKeys) {
        if (subDeletedInFirestore) break;
        if (!prefs.prayersEnabled[pk]) continue;
        const pDate = times[pk];
        let targetMin = pDate.getHours() * 60 + pDate.getMinutes() - prefs.prayerLeadMinutes;
        if (targetMin < 0) targetMin += 1440;
        const diffTarget = minutesSince(minsNow, targetMin);
        // 5-minute catch-up window so brief restarts/delays never skip Adhan
        if (diffTarget >= 0 && diffTarget <= 4) {
          const dedupeKey = `${dateKey}-prayer-${pk}-${prefs.prayerLeadMinutes}`;
          if (await tryClaimFiredKey(dedupeKey)) {
            notificationsQueued += 1;
            const isExact = prefs.prayerLeadMinutes === 0;
            const chosenVoice =
              pk === 'fajr' && prefs.adhanUseSpecialFajr ? 'fajr-alafasy' : prefs.adhanVoiceId;
            const nid = `${dateKey}-prayer-${pk}-${prefs.prayerLeadMinutes}-${crypto.randomUUID().slice(0, 8)}`;
            const tag = `yaqeen-prayer-${pk}-${dateKey}`;
            // Dispatch immediately with high urgency & tight TTL (never wait behind periodic/other subscribers)
            urgentPrayerTasks.push(
              sendWebPushPayload(
                subKey,
                subscription,
                {
                  nid,
                  title: isExact ? `الصلاة الآن · ${PRAYER_LABELS[pk]}` : `اقتربت صلاة ${PRAYER_LABELS[pk]}`,
                  body: isExact
                    ? `حان الآن موعد أذان ${PRAYER_LABELS[pk]} — اضغط لتشغيل فيديو الأذان والدعاء`
                    : `متبقي ${prefs.prayerLeadMinutes} دقائق على أذان ${PRAYER_LABELS[pk]}`,
                  tag,
                  type: isExact ? 'speech' : 'reminder',
                  silentSpeech: isExact,
                  playAdhan: isExact,
                  requireInteraction: isExact,
                  label: `أذان ${PRAYER_LABELS[pk]}`,
                  prayer: pk,
                  isFajr: pk === 'fajr',
                  voiceId: chosenVoice,
                  silent: isExact ? true : !prefs.soundEnabled,
                  priority: 'high',
                  kind: isExact ? 'adhan' : 'prayer-reminder',
                  ...(isExact ? { image: '/pwa-512x512.png?v=2' } : {}),
                  url: isExact
                    ? `/?playAdhan=${pk}&voice=${chosenVoice}&isFajr=${pk === 'fajr' ? '1' : '0'}&nid=${encodeURIComponent(nid)}&speak=1`
                    : `/?nid=${encodeURIComponent(nid)}`,
                },
                { urgency: 'high', ttlSeconds: isExact ? 900 : 600 }
              )
            );
          }
        }
        if (subDeletedInFirestore) break;

        // Dedicated 10-minute pre-Adhan reminder alert (اقتربت الصلاة — متبقي ١٠ دقائق)
        if (prefs.tenMinReminderEnabled && prefs.prayerLeadMinutes !== 10) {
          let tenMinTarget = pDate.getHours() * 60 + pDate.getMinutes() - 10;
          if (tenMinTarget < 0) tenMinTarget += 1440;
          const diffTen = minutesSince(minsNow, tenMinTarget);
          if (diffTen >= 0 && diffTen <= 2) {
            const tenKey = `${dateKey}-prayer10-${pk}`;
            if (await tryClaimFiredKey(tenKey)) {
              notificationsQueued += 1;
              const nid = `${dateKey}-prayer10-${pk}-${crypto.randomUUID().slice(0, 8)}`;
              urgentPrayerTasks.push(
                sendWebPushPayload(
                  subKey,
                  subscription,
                  {
                    nid,
                    title: `اقتربت صلاة ${PRAYER_LABELS[pk]}`,
                    body: `متبقي ١٠ دقائق على أذان ${PRAYER_LABELS[pk]} — استعد للصلاة والوضوء`,
                    tag: `yaqeen-prayer10-${pk}-${dateKey}`,
                    requireInteraction: false,
                    silent: !prefs.soundEnabled,
                    priority: 'high',
                    kind: 'prayer-reminder',
                    url: `/?nid=${encodeURIComponent(nid)}`,
                  },
                  { urgency: 'high', ttlSeconds: 600 }
                )
              );
            }
          }
        }
      }
      if (subDeletedInFirestore) continue;

      // Periodic Salawat
      if (
        prefs.salawatEnabled &&
        hr >= prefs.salawatStartHour &&
        hr <= prefs.salawatEndHour &&
        (await tryClaimPeriodic('lastSalawatMs', prefs.salawatIntervalMinutes * 60_000))
      ) {
        notificationsQueued += 1;
        const phrase = SALAWAT_PHRASES[Math.floor(Math.random() * SALAWAT_PHRASES.length)];
        otherSendTasks.push(
          sendWebPushPayload(subKey, subscription, {
            title: 'صلِّ على محمد ﷺ',
            body: phrase,
            tag: `yaqeen-salawat-${nowUtcMs}`,
            silent: !prefs.soundEnabled,
            kind: 'salawat',
            url: '/',
          })
        );
      }
      if (subDeletedInFirestore) continue;

      // Periodic Istighfar & Tasbih
      if (
        prefs.istighfarEnabled &&
        hr >= 7 &&
        hr <= 23 &&
        (await tryClaimPeriodic('lastIstighfarMs', prefs.istighfarIntervalMinutes * 60_000))
      ) {
        notificationsQueued += 1;
        const phrase = ISTIGHFAR_PHRASES[Math.floor(Math.random() * ISTIGHFAR_PHRASES.length)];
        otherSendTasks.push(
          sendWebPushPayload(subKey, subscription, {
            title: 'ذكر واستغفار وتسبيح',
            body: phrase,
            tag: `yaqeen-istighfar-${nowUtcMs}`,
            silent: !prefs.soundEnabled,
            kind: 'istighfar',
            url: '/',
          })
        );
      }
      if (subDeletedInFirestore) continue;

      // Periodic Quranic Nafahat
      if (
        prefs.nafahatEnabled &&
        (await tryClaimPeriodic('lastNafahaMs', prefs.nafahatIntervalHours * 3600_000))
      ) {
        notificationsQueued += 1;
        const v = QURANIC_NAFAHAT[Math.floor(Math.random() * QURANIC_NAFAHAT.length)];
        otherSendTasks.push(
          sendWebPushPayload(subKey, subscription, {
            title: `نفحات قرآنية · ${v.source}`,
            body: `﴿ ${v.text} ﴾ — ${v.reflection}`,
            tag: `yaqeen-nafaha-${nowUtcMs}`,
            silent: !prefs.soundEnabled,
            kind: 'nafaha',
            url: '/',
          })
        );
      }
      if (subDeletedInFirestore) continue;

      // Daily Scheduled Islamic Reminders
      const sendOnce = async (keySuffix: string, title: string, body: string, kind: string, tag: string) => {
        const dKey = `${dateKey}-${hhmm}-${keySuffix}`;
        if (!(await tryClaimFiredKey(dKey))) return;
        notificationsQueued += 1;
        otherSendTasks.push(
          sendWebPushPayload(subKey, subscription, {
            title,
            body,
            tag: `${tag}-${dateKey}`,
            silent: !prefs.soundEnabled,
            kind,
            url: '/',
          })
        );
      };

      if (prefs.morningAdhkarEnabled && hhmm === prefs.morningAdhkarTime) {
        await sendOnce('morning-adhkar', 'أذكار الصباح', 'ابدأ يومك بحصن الله وبركته — افتح أذكار الصباح.', 'general', 'yaqeen-morning');
      }
      if (!subDeletedInFirestore && prefs.eveningAdhkarEnabled) {
        const [eh, em] = (prefs.eveningAdhkarTime || '17:30').split(':').map(Number);
        const configuredMin =
          Number.isFinite(eh) && Number.isFinite(em) ? eh * 60 + em : 17 * 60 + 30;
        const maghribMin = times.maghrib.getHours() * 60 + times.maghrib.getMinutes();
        const effectiveEveningMin = Math.max(configuredMin, maghribMin);
        // Never send evening adhkar before Maghrib; if configured earlier, send at Maghrib
        if (minsNow >= effectiveEveningMin && minsNow <= effectiveEveningMin + 2) {
          const eveningDedupe = `${dateKey}-evening-adhkar`;
          if (await tryClaimFiredKey(eveningDedupe)) {
            notificationsQueued += 1;
            otherSendTasks.push(
              sendWebPushPayload(subKey, subscription, {
                title: 'أذكار المساء',
                body: 'حان وقت أذكار المساء لتحفظ بها ليلتك بإذن الله.',
                tag: `yaqeen-evening-${dateKey}`,
                silent: !prefs.soundEnabled,
                kind: 'general',
                url: '/',
              })
            );
          }
        }
      }
      if (!subDeletedInFirestore && prefs.wirdEnabled && hhmm === prefs.wirdTime) {
        await sendOnce('wird', 'الورد اليومي من القرآن', 'لا تجعل يومك يمضي بلا تلاوة ولو آيات يسيرة.', 'nafaha', 'yaqeen-wird');
      }
      if (!subDeletedInFirestore && prefs.qiyamEnabled && hhmm === prefs.qiyamTime) {
        await sendOnce('qiyam', 'قيام الليل والوتر', 'الثلث الأخير من الليل وقت استجابة الدعاء والاستغفار.', 'general', 'yaqeen-qiyam');
      }
      if (!subDeletedInFirestore && prefs.sadaqahEnabled && hhmm === prefs.sadaqahTime) {
        await sendOnce('sadaqah', 'الصدقة والأثر الطيب', 'ما نقصت صدقة من مال — تصدق اليوم ولو بشق تمرة.', 'general', 'yaqeen-sadaqah');
      }
      if (!subDeletedInFirestore && prefs.fridayEnabled && dayOfWeek === 5 && hhmm === '10:00') {
        await sendOnce('friday', 'جمعة مباركة', 'لا تنسَ سورة الكهف والإكثار من الصلاة على النبي ﷺ.', 'salawat', 'yaqeen-friday');
      }
    }
    if (!useFirestore && dirtySubKeys.size > 0) {
      savePushSubscribersNow();
    }
    // Always await urgent prayer/pre-Adhan pushes FIRST with zero delay
    if (urgentPrayerTasks.length > 0) {
      await Promise.allSettled(urgentPrayerTasks);
    }
    if (otherSendTasks.length > 0) {
      await Promise.allSettled(otherSendTasks);
    }
    return { checkedSubscribers, notificationsQueued, skippedOverlap: false };
  } finally {
    isTickRunning = false;
  }
}

// Fail-closed endpoint for an optional external scheduler (Cloud Scheduler / cron calling every minute)
app.post('/api/push/tick', async (req, res) => {
  const expectedSecret = process.env.PUSH_TICK_SECRET?.trim() || '';
  if (!expectedSecret) {
    res.status(503).json({
      error: 'مفتاح جدولة الإشعارات (PUSH_TICK_SECRET) غير مضبوط على الخادم.',
    });
    return;
  }
  const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const customHeader =
    typeof req.headers['x-yaqeen-tick-secret'] === 'string'
      ? req.headers['x-yaqeen-tick-secret'].trim()
      : '';
  const provided = bearerToken || customHeader;
  if (!provided || !timingSafeSecretMatch(provided, expectedSecret)) {
    res.status(401).json({ error: 'غير مصرح بتشغيل جدولة الإشعارات.' });
    return;
  }
  const result = await checkServerPushReminders();
  res.json({ ok: true, vapidReady, ...result });
});

// Rate-limited private contact form (stores messages privately on server; never exposes owner email/phone)
const CONTACT_RATE_WINDOW_MS = 10 * 60_000;
const CONTACT_RATE_MAX = 5;
const contactRateMap = new Map<string, number[]>();
const ALLOWED_CONTACT_TOPICS = new Set(['suggestion', 'bug', 'content', 'dua', 'other']);

async function sendTelegramContactNotification(entry: {
  topic: string;
  name: string;
  message: string;
  createdAt: string;
}): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return;

  const text = [
    'رسالة جديدة من موقع يقين / Yaqeen',
    `الموضوع: ${entry.topic}`,
    `الاسم: ${entry.name}`,
    `التاريخ: ${entry.createdAt}`,
    '',
    entry.message,
  ].join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
      }),
      signal: controller.signal,
    });
  } catch {
    // Do not fail contact submissions if Telegram is unreachable
  } finally {
    clearTimeout(timer);
  }
}

app.post('/api/contact', async (req, res) => {
  const ipRaw = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const prevHits = (contactRateMap.get(ipRaw) ?? []).filter((t) => now - t < CONTACT_RATE_WINDOW_MS);
  if (prevHits.length >= CONTACT_RATE_MAX) {
    res.status(429).json({ error: 'تم إرسال عدة رسائل مؤخراً. يرجى الانتظار قليلاً ثم المحاولة مجدداً.' });
    return;
  }

  const body = req.body as { name?: unknown; topic?: unknown; message?: unknown } | undefined;
  const name = typeof body?.name === 'string' ? body.name.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 80) : '';
  const topicCandidate = typeof body?.topic === 'string' ? body.topic.trim() : 'suggestion';
  const topic = ALLOWED_CONTACT_TOPICS.has(topicCandidate) ? topicCandidate : 'other';
  const message = typeof body?.message === 'string' ? body.message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, 2000) : '';

  if (message.length < 5) {
    res.status(400).json({ error: 'يرجى كتابة نص الرسالة (5 أحرف على الأقل).' });
    return;
  }

  try {
    ensureDataDir();
    if (!CONTACT_MESSAGES_FILE.startsWith(DATA_DIR + path.sep)) {
      res.status(500).json({ error: 'تعذّر حفظ الرسالة الآن.' });
      return;
    }
    let list: Array<{ id: string; name: string; topic: string; message: string; createdAt: string }> = [];
    if (fs.existsSync(CONTACT_MESSAGES_FILE)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(CONTACT_MESSAGES_FILE, 'utf-8'));
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        list = [];
      }
    }
    if (list.length >= 1000) {
      list = list.slice(-999);
    }
    const entry = {
      id: crypto.randomUUID(),
      name: name || 'زائر',
      topic,
      message,
      createdAt: new Date(now).toISOString(),
    };
    if (isFirestoreStoreEnabled()) {
      const savedFs = await saveContactMessageToFirestore(entry);
      if (!savedFs) {
        res.status(500).json({ error: 'تعذّر حفظ الرسالة حالياً، حاول مرة أخرى لاحقاً.' });
        return;
      }
    } else {
      list.push(entry);
      const saved = writeFileAtomicSync(CONTACT_MESSAGES_FILE, JSON.stringify(list, null, 2));
      if (!saved) {
        res.status(500).json({ error: 'تعذّر حفظ الرسالة حالياً، حاول مرة أخرى لاحقاً.' });
        return;
      }
    }
    prevHits.push(now);
    contactRateMap.set(ipRaw, prevHits);
    await sendTelegramContactNotification(entry);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'تعذّر حفظ الرسالة حالياً، حاول مرة أخرى لاحقاً.' });
  }
});

app.post('/api/push/test', async (req, res) => {
  if (!vapidReady || !vapidPublicKey) {
    res.status(503).json({ error: 'خدمة إشعارات الخلفية غير مفعّلة حالياً على الخادم.' });
    return;
  }
  const body = req.body as {
    subscription?: unknown;
    kind?: unknown;
    voiceId?: unknown;
    soundEnabled?: unknown;
  } | undefined;
  const sub = validatePushSubscription(body?.subscription);
  if (!sub) {
    res.status(400).json({ error: 'بيانات الاشتراك غير صالحة لتجربة الإشعار.' });
    return;
  }
  const key = hashEndpoint(sub.endpoint);
  const kind = typeof body?.kind === 'string' ? body.kind : 'general';
  const voiceCandidate = String(body?.voiceId ?? 'makkah');
  const voiceId = VALID_VOICES.has(voiceCandidate) ? voiceCandidate : 'makkah';
  const silent = body?.soundEnabled === false;

  let payload: Record<string, unknown>;
  if (kind === 'salawat') {
    const phrase = SALAWAT_PHRASES[Math.floor(Math.random() * SALAWAT_PHRASES.length)];
    payload = {
      title: 'صلِّ على محمد ﷺ',
      body: phrase,
      tag: `yaqeen-salawat-${Date.now()}`,
      silent,
      kind: 'salawat',
      url: '/',
    };
  } else if (kind === 'istighfar') {
    const phrase = ISTIGHFAR_PHRASES[Math.floor(Math.random() * ISTIGHFAR_PHRASES.length)];
    payload = {
      title: 'ذكر واستغفار وتسبيح',
      body: phrase,
      tag: `yaqeen-istighfar-${Date.now()}`,
      silent,
      kind: 'istighfar',
      url: '/',
    };
  } else if (kind === 'nafaha') {
    const v = QURANIC_NAFAHAT[Math.floor(Math.random() * QURANIC_NAFAHAT.length)];
    payload = {
      title: `نفحات قرآنية · ${v.source}`,
      body: `﴿ ${v.text} ﴾ — ${v.reflection}`,
      tag: `yaqeen-nafaha-${Date.now()}`,
      silent,
      kind: 'nafaha',
      url: '/',
    };
  } else if (kind === 'adhan') {
    const isFajr = voiceId === 'fajr-alafasy';
    const testNid = `adhan-test-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    payload = {
      nid: testNid,
      title: isFajr ? 'حان الآن موعد أذان الفجر' : 'حان الآن موعد الأذان',
      body: 'اضغط لفتح فيديو الأذان والدعاء بالمؤذن الذي اخترته',
      tag: `yaqeen-adhan-test-${testNid}`,
      type: 'speech',
      silentSpeech: true,
      playAdhan: true,
      requireInteraction: true,
      label: isFajr ? 'أذان الفجر المبارك' : 'تجربة فيديو الأذان والدعاء',
      isFajr,
      voiceId,
      silent: true,
      priority: 'high',
      kind: 'adhan',
      image: '/pwa-512x512.png?v=2',
      url: `/?playAdhan=${isFajr ? 'fajr' : 'dhuhr'}&voice=${voiceId}&isFajr=${isFajr ? '1' : '0'}&nid=${encodeURIComponent(testNid)}&speak=1`,
    };
  } else {
    payload = {
      title: 'تنبيه من يقين',
      body: 'إشعارات شريط الموبايل والخلفية تعمل الآن بنجاح مع الصوت والاهتزاز.',
      tag: `yaqeen-test-${Date.now()}`,
      silent,
      kind: 'general',
      url: '/',
    };
  }

  const ok = await sendWebPushPayload(key, sub, payload);
  if (!ok) {
    res.status(502).json({ error: 'تعذّر إرسال إشعار الخلفية الآن — أعد تفعيل إذن الإشعارات.' });
    return;
  }
  res.json({ ok: true });
});

// Allowlisted HTTPS audio proxy: resolves cross-origin redirects & adds CORS + Range headers
// so Quran recitations, Adhan MP3s, and offline caching always work reliably.
app.get('/api/audio-proxy', async (req, res) => {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  if (!rawUrl || rawUrl.length > 600) {
    res.status(400).json({ error: 'Invalid audio URL' });
    return;
  }

  let currentUrl = isAllowedAudioHost(rawUrl);
  if (!currentUrl) {
    res.status(403).json({ error: 'Audio host not allowed' });
    return;
  }

  try {
    const upstreamHeaders: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (compatible; YaqeenAudio/1.0)',
      Accept: 'audio/mpeg, audio/*;q=0.9, */*;q=0.5',
    };
    const range = req.headers.range;
    if (typeof range === 'string' && /^bytes=\d*-\d*$/.test(range)) {
      upstreamHeaders.Range = range;
    }

    let upstream: Response | null = null;
    for (let hop = 0; hop < 5; hop++) {
      const resp = await fetch(currentUrl.toString(), {
        method: 'GET',
        headers: upstreamHeaders,
        redirect: 'manual',
      });
      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get('location');
        void resp.body?.cancel().catch(() => {});
        if (!loc) {
          res.status(502).json({ error: 'Bad redirect from audio host' });
          return;
        }
        const resolved = new URL(loc, currentUrl);
        const safeNext = isAllowedAudioHost(resolved.toString());
        if (!safeNext) {
          res.status(403).json({ error: 'Redirect host not allowed' });
          return;
        }
        currentUrl = safeNext;
        continue;
      }
      upstream = resp;
      break;
    }

    if (!upstream || (!upstream.ok && upstream.status !== 206)) {
      res.status(upstream?.status === 404 ? 404 : 502).json({ error: 'Upstream audio unavailable' });
      return;
    }

    res.status(upstream.status);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    const contentLength = upstream.headers.get('content-length');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);
    res.flushHeaders?.();

    if (!upstream.body) {
      res.end();
      return;
    }
    const nodeStream = Readable.fromWeb(upstream.body as unknown as import('stream/web').ReadableStream);
    nodeStream.on('error', () => {
      if (!res.headersSent) res.status(502).end();
      else res.destroy();
    });
    req.on('close', () => {
      nodeStream.destroy();
    });
    nodeStream.pipe(res);
  } catch {
    if (!res.headersSent) {
      res.status(502).json({ error: 'Failed to stream audio' });
    }
  }
});

app.post('/api/ask-yaqeen', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      error:
        'مفتاح خدمة «اسأل يقين» غير مفعّل حالياً. يرجى ضبط GEMINI_API_KEY من Settings > Secrets ثم إعادة المحاولة.',
    });
    return;
  }

  const body = req.body as { messages?: unknown; question?: unknown } | undefined;
  const turns: ChatTurn[] = [];

  if (Array.isArray(body?.messages)) {
    for (const item of body.messages.slice(-30)) {
      if (
        item &&
        typeof item === 'object' &&
        ('role' in item) &&
        ('text' in item) &&
        (item.role === 'user' || item.role === 'model') &&
        typeof item.text === 'string'
      ) {
        const trimmed = item.text.trim().slice(0, 2000);
        if (trimmed) {
          turns.push({ role: item.role, text: trimmed });
        }
      }
    }
  } else if (typeof body?.question === 'string' && body.question.trim()) {
    turns.push({ role: 'user', text: body.question.trim().slice(0, 2000) });
  }

  if (turns.length === 0 || turns[turns.length - 1].role !== 'user') {
    res.status(400).json({ error: 'يرجى كتابة سؤالك أولاً.' });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const inputPayload =
      turns.length === 1
        ? turns[0].text
        : turns
            .map((t) => (t.role === 'user' ? `السائل: ${t.text}` : `يقين: ${t.text}`))
            .join('\n\n') + '\n\nأجب عن آخر سؤال للسائل بوضوح وإيجاز.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_INSTRUCTION,
      input: inputPayload,
      store: false,
    });

    const answer = interaction.output_text?.trim();
    if (!answer) {
      res.status(502).json({
        error: 'لم يصل رد واضح من الخدمة الآن، حاول إعادة صياغة سؤالك.',
      });
      return;
    }

    res.json({ answer });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const statusMatch = msg.match(/\b(400|401|403|429|500|503)\b/);
    const statusCode = statusMatch ? Number(statusMatch[1]) : 500;

    if (statusCode === 401 || statusCode === 403 || /api[_ ]?key/i.test(msg)) {
      res.status(403).json({
        error:
          'تعذّر التحقق من مفتاح خدمة «اسأل يقين». تأكد من صلاحية GEMINI_API_KEY في Settings > Secrets.',
      });
      return;
    }

    if (statusCode === 429 || /quota|rate/i.test(msg)) {
      res.status(429).json({
        error: 'تم تجاوز الحد المسموح للطلبات مؤقتاً. انتظر دقيقة ثم حاول مجدداً.',
      });
      return;
    }

    console.error('[ask-yaqeen] error:', msg);
    res.status(502).json({
      error: 'حدث خطأ مؤقت أثناء جلب الإجابة. يرجى المحاولة مرة أخرى بعد قليل.',
    });
  }
});

async function startServer() {
  // Explicitly serve /sitemap.xml as XML before Vite middleware or SPA fallback
  app.get('/sitemap.xml', (_req, res) => {
    const candidates = isProd
      ? [path.resolve(__dirname, 'dist', 'sitemap.xml'), path.resolve(__dirname, 'public', 'sitemap.xml')]
      : [path.resolve(__dirname, 'public', 'sitemap.xml'), path.resolve(__dirname, 'dist', 'sitemap.xml')];
    const target = candidates.find((p) => fs.existsSync(p));
    if (!target) {
      res.status(404).type('text/plain; charset=utf-8').send('sitemap.xml not found');
      return;
    }
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    res.sendFile(target);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Prevent Vite 8's /@vite/client from opening a failing HMR WebSocket when HMR is disabled
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) { return url; }
export function createHotContext() {
  const noop = () => {};
  return { data: {}, accept: noop, acceptExports: noop, dispose: noop, prune: noop, invalidate: noop, on: noop, off: noop, send: noop };
}
export class ErrorOverlay extends HTMLElement {}
`.trimStart());
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(
        express.static(distDir, {
          setHeaders(res, filePath) {
            const name = path.basename(filePath).toLowerCase();
            if (
              name.endsWith('.html') ||
              name === 'manifest.webmanifest' ||
              name === 'manifest.json' ||
              name === 'sw.js' ||
              name === 'sw-notifications.js' ||
              name === 'registersw.js'
            ) {
              res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            } else if (
              name === 'icon.svg' ||
              name === 'favicon.ico' ||
              name === 'apple-touch-icon.png' ||
              name.startsWith('pwa-')
            ) {
              res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
            } else if (
              filePath.includes(`${path.sep}assets${path.sep}`) &&
              /-[A-Za-z0-9_-]{8,}\./.test(name)
            ) {
              res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            } else if (/\.(png|jpe?g|webp|svg|ico)$/i.test(name)) {
              res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
            }
          },
        })
      );
      app.get(/.*/, (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  await loadPushSubscribers();
  void checkServerPushReminders();
  setInterval(() => {
    void checkServerPushReminders();
  }, 15_000);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yaqeen server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
