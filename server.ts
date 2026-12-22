import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import * as webpush from 'web-push';
import { calculatePrayerTimes, PRAYER_LABELS } from './src/utils/prayerTimes.ts';
import { ISTIGHFAR_PHRASES, QURANIC_NAFAHAT, SALAWAT_PHRASES } from './src/data/adhanVoices.ts';
import type { CalculationMethodId } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Initialize Web Push VAPID keys from environment (or ephemeral in-memory keys if unset)
const envVapidPublic = process.env.VAPID_PUBLIC_KEY?.trim();
const envVapidPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
const vapidSubject = process.env.VAPID_SUBJECT?.trim() || 'mailto:admin@yaqeen.app';
const vapidKeys =
  envVapidPublic && envVapidPrivate
    ? { publicKey: envVapidPublic, privateKey: envVapidPrivate }
    : webpush.generateVAPIDKeys();
webpush.setVapidDetails(vapidSubject, vapidKeys.publicKey, vapidKeys.privateKey);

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

const VALID_VOICES = new Set(['makkah', 'madinah', 'egypt', 'fajr-alafasy']);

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

interface PushPrefs {
  masterEnabled: boolean;
  soundEnabled: boolean;
  lat: number;
  lng: number;
  timezoneOffset: number;
  methodId: CalculationMethodId;
  prayersEnabled: {
    fajr: boolean;
    dhuhr: boolean;
    asr: boolean;
    maghrib: boolean;
    isha: boolean;
  };
  prayerLeadMinutes: number;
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
const pushSubscribers = new Map<string, StoredPushSub>();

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
  return {
    masterEnabled: obj.masterEnabled !== false,
    soundEnabled: obj.soundEnabled !== false,
    lat: clampNum(obj.lat, -90, 90, 30.0444),
    lng: clampNum(obj.lng, -180, 180, 31.2357),
    timezoneOffset: clampNum(obj.timezoneOffset, -12, 14, 2),
    methodId: VALID_METHODS.has(methodCandidate) ? methodCandidate : 'egypt',
    prayersEnabled: {
      fajr: prayersRaw.fajr !== false,
      dhuhr: prayersRaw.dhuhr !== false,
      asr: prayersRaw.asr !== false,
      maghrib: prayersRaw.maghrib !== false,
      isha: prayersRaw.isha !== false,
    },
    prayerLeadMinutes: clampNum(obj.prayerLeadMinutes, 0, 30, 0),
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

async function sendWebPushPayload(
  subKey: string,
  sub: webpush.PushSubscription,
  payload: Record<string, unknown>
): Promise<boolean> {
  try {
    await webpush.sendNotification(sub, JSON.stringify(payload), {
      TTL: 3600,
      urgency: payload.playAdhan ? 'high' : 'normal',
    });
    return true;
  } catch (err: unknown) {
    const status = (err as { statusCode?: number })?.statusCode;
    if (status === 404 || status === 410) {
      pushSubscribers.delete(subKey);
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
  res.json({ publicKey: vapidKeys.publicKey });
});

app.post('/api/push/subscribe', (req, res) => {
  const body = req.body as { subscription?: unknown; prefs?: unknown } | undefined;
  const sub = validatePushSubscription(body?.subscription);
  if (!sub) {
    res.status(400).json({ error: 'بيانات الاشتراك في الإشعارات غير صالحة.' });
    return;
  }
  const key = hashEndpoint(sub.endpoint);
  const prefs = sanitizePrefs(body?.prefs);
  const existing = pushSubscribers.get(key);
  if (!existing && pushSubscribers.size >= MAX_PUSH_SUBSCRIBERS) {
    const oldestKey = pushSubscribers.keys().next().value;
    if (oldestKey) pushSubscribers.delete(oldestKey);
  }
  const now = Date.now();
  pushSubscribers.set(key, {
    subscription: sub,
    prefs,
    lastSalawatMs: existing?.lastSalawatMs ?? now,
    lastIstighfarMs: existing?.lastIstighfarMs ?? now,
    lastNafahaMs: existing?.lastNafahaMs ?? now,
    firedKeys: existing?.firedKeys ?? new Set<string>(),
  });
  res.json({ ok: true });
});

app.post('/api/push/unsubscribe', (req, res) => {
  const body = req.body as { endpoint?: unknown } | undefined;
  if (typeof body?.endpoint === 'string' && isValidPushEndpoint(body.endpoint)) {
    pushSubscribers.delete(hashEndpoint(body.endpoint));
  }
  res.json({ ok: true });
});

app.post('/api/push/test', async (req, res) => {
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
    payload = {
      title: isFajr ? 'حان الآن موعد أذان الفجر' : 'حان الآن موعد الأذان',
      body: 'اضغط لفتح فيديو الأذان والدعاء بالمؤذن الذي اخترته',
      tag: `yaqeen-adhan-test-${Date.now()}`,
      playAdhan: true,
      requireInteraction: true,
      label: isFajr ? 'أذان الفجر المبارك' : 'تجربة فيديو الأذان والدعاء',
      isFajr,
      voiceId,
      silent,
      kind: 'adhan',
      image: '/src/assets/images/bg_mosque_grand_1797926591526.jpg',
      url: `/?playAdhan=${isFajr ? 'fajr' : 'dhuhr'}&voice=${voiceId}&isFajr=${isFajr ? '1' : '0'}`,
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
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get(/.*/, (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  // Background Web Push scheduler (runs every 30s for subscribed mobile devices)
  const checkServerPushReminders = () => {
    const nowUtcMs = Date.now();
    for (const [subKey, entry] of pushSubscribers.entries()) {
      const { prefs, subscription } = entry;
      if (!prefs.masterEnabled) continue;

      // Compute city-local clock using UTC getters on shifted timestamp
      const cityShifted = new Date(nowUtcMs + prefs.timezoneOffset * 3600_000);
      const y = cityShifted.getUTCFullYear();
      const m = cityShifted.getUTCMonth();
      const d = cityShifted.getUTCDate();
      const hr = cityShifted.getUTCHours();
      const mn = cityShifted.getUTCMinutes();
      const dateKey = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const hhmm = `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
      const minsNow = hr * 60 + mn;

      // Prune firedKeys set so memory stays bounded
      if (entry.firedKeys.size > 60) {
        entry.firedKeys.clear();
      }

      const cityBaseDate = new Date(y, m, d, 12, 0, 0, 0);
      const times = calculatePrayerTimes(
        cityBaseDate,
        prefs.lat,
        prefs.lng,
        prefs.methodId,
        prefs.timezoneOffset
      );

      const prayerKeys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
      for (const pk of prayerKeys) {
        if (!prefs.prayersEnabled[pk]) continue;
        const pDate = times[pk];
        let targetMin = pDate.getHours() * 60 + pDate.getMinutes() - prefs.prayerLeadMinutes;
        if (targetMin < 0) targetMin += 1440;
        if (minsNow === targetMin) {
          const dedupeKey = `${dateKey}-${hhmm}-prayer-${pk}`;
          if (!entry.firedKeys.has(dedupeKey)) {
            entry.firedKeys.add(dedupeKey);
            const isExact = prefs.prayerLeadMinutes === 0;
            const chosenVoice =
              pk === 'fajr' && prefs.adhanUseSpecialFajr ? 'fajr-alafasy' : prefs.adhanVoiceId;
            void sendWebPushPayload(subKey, subscription, {
              title: `صلاة ${PRAYER_LABELS[pk]}`,
              body: isExact
                ? `حان الآن موعد أذان ${PRAYER_LABELS[pk]} — اضغط لتشغيل فيديو الأذان والدعاء`
                : `متبقي ${prefs.prayerLeadMinutes} دقائق على أذان ${PRAYER_LABELS[pk]}`,
              tag: `yaqeen-prayer-${pk}-${dateKey}`,
              playAdhan: isExact,
              requireInteraction: isExact,
              label: `أذان ${PRAYER_LABELS[pk]}`,
              isFajr: pk === 'fajr',
              voiceId: chosenVoice,
              silent: !prefs.soundEnabled,
              kind: 'adhan',
              image: '/src/assets/images/bg_mosque_grand_1797926591526.jpg',
              url: `/?playAdhan=${pk}&voice=${chosenVoice}&isFajr=${pk === 'fajr' ? '1' : '0'}`,
            });
          }
        }
      }

      // Periodic Salawat
      if (
        prefs.salawatEnabled &&
        hr >= prefs.salawatStartHour &&
        hr <= prefs.salawatEndHour &&
        nowUtcMs - entry.lastSalawatMs >= prefs.salawatIntervalMinutes * 60_000
      ) {
        entry.lastSalawatMs = nowUtcMs;
        const phrase = SALAWAT_PHRASES[Math.floor(Math.random() * SALAWAT_PHRASES.length)];
        void sendWebPushPayload(subKey, subscription, {
          title: 'صلِّ على محمد ﷺ',
          body: phrase,
          tag: `yaqeen-salawat-${nowUtcMs}`,
          silent: !prefs.soundEnabled,
          kind: 'salawat',
          url: '/',
        });
      }

      // Periodic Istighfar & Tasbih
      if (
        prefs.istighfarEnabled &&
        hr >= 7 &&
        hr <= 23 &&
        nowUtcMs - entry.lastIstighfarMs >= prefs.istighfarIntervalMinutes * 60_000
      ) {
        entry.lastIstighfarMs = nowUtcMs;
        const phrase = ISTIGHFAR_PHRASES[Math.floor(Math.random() * ISTIGHFAR_PHRASES.length)];
        void sendWebPushPayload(subKey, subscription, {
          title: 'ذكر واستغفار وتسبيح',
          body: phrase,
          tag: `yaqeen-istighfar-${nowUtcMs}`,
          silent: !prefs.soundEnabled,
          kind: 'istighfar',
          url: '/',
        });
      }

      // Periodic Quranic Nafahat
      if (
        prefs.nafahatEnabled &&
        nowUtcMs - entry.lastNafahaMs >= prefs.nafahatIntervalHours * 3600_000
      ) {
        entry.lastNafahaMs = nowUtcMs;
        const v = QURANIC_NAFAHAT[Math.floor(Math.random() * QURANIC_NAFAHAT.length)];
        void sendWebPushPayload(subKey, subscription, {
          title: `نفحات قرآنية · ${v.source}`,
          body: `﴿ ${v.text} ﴾ — ${v.reflection}`,
          tag: `yaqeen-nafaha-${nowUtcMs}`,
          silent: !prefs.soundEnabled,
          kind: 'nafaha',
          url: '/',
        });
      }
    }
  };

  setInterval(checkServerPushReminders, 30_000);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yaqeen server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
