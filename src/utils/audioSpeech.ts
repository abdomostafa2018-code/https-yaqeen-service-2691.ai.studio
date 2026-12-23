// Shared audio coordination, male-preferred Arabic speech synthesis, Hifz text normalization, and offline audio cache helpers

export const YA_STOP_AUDIO_EVENT = 'yaqeen-stop-all-audio';

export function stopAllAppAudio(exceptSource?: string): void {
  try {
    window.dispatchEvent(
      new CustomEvent(YA_STOP_AUDIO_EVENT, { detail: { source: exceptSource || '' } })
    );
  } catch {
    // ignore
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

export function toAudioProxyUrl(rawUrl: string): string {
  return `/api/audio-proxy?url=${encodeURIComponent(rawUrl)}`;
}

const FEMALE_VOICE_PATTERNS =
  /hoda|zaynab|zeina|zariyah|salma|laila|layla|mona|mariam|maryam|amira|fatima|nora|noura|sara|sarah|rana|dalia|yasmin|yasmine|samira|hanan|amina|zahra|reem|sana|dina|hana|aisha|amal|female|woman|girl|سارة|مريم|هناء|منى|فاطمة|نور|ليلى|أميرة|زينب|هدى|ريم|أمل|سلمى/i;

const MALE_VOICE_PATTERNS =
  /maged|majed|tarik|tariq|naayf|nayef|hamza|omar|karim|kareem|ali|ahmad|ahmed|yousef|youssef|hassan|khaled|khalid|faisal|salman|saad|mahmoud|mohamed|muhammad|ibrahim|rami|zayd|zaid|shakir|hamed|fahed|moaz|laith|jamal|saleh|basil|abed|male|man|standard-b|wavenet-b|standard-c|wavenet-c|neural2-b|neural2-c|ماجد|طارق|نايف|حمزة|عمر|كريم|خالد|أحمد|محمد|محمود|إبراهيم|شاكر|حامد|فهد/i;

export function pickMaleArabicVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  const arabicVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ar'));
  if (arabicVoices.length === 0) return null;

  // STRICT male-only: ONLY select voices explicitly identified as male and not female.
  // Never fall back to unknown or female voices (e.g., Google العربية / Microsoft Hoda).
  const explicitMale = arabicVoices.find(
    (v) => MALE_VOICE_PATTERNS.test(v.name) && !FEMALE_VOICE_PATTERNS.test(v.name)
  );
  return explicitMale ?? null;
}

export function hasMaleArabicVoice(): boolean {
  return pickMaleArabicVoice() !== null;
}

export interface SpeakArabicOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
  onBoundary?: (charIndex: number, charLength: number) => void;
}

export function speakArabicMale(text: string, opts: SpeakArabicOptions = {}): SpeechSynthesisUtterance | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onError?.();
    return null;
  }
  const cleanText = text.trim();
  if (!cleanText) {
    opts.onEnd?.();
    return null;
  }

  const voice = pickMaleArabicVoice();
  if (!voice) {
    // Strictly never play a female voice — notify caller cleanly instead.
    opts.onError?.();
    return null;
  }

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.voice = voice;
    utter.lang = voice.lang || 'ar-SA';
    utter.rate = opts.rate ?? 0.9;
    utter.pitch = opts.pitch ?? 0.88;
    utter.volume = opts.volume ?? 1;

    utter.onstart = () => opts.onStart?.();
    utter.onend = () => opts.onEnd?.();
    utter.onerror = () => opts.onError?.();
    if (opts.onBoundary) {
      utter.onboundary = (e) => {
        opts.onBoundary?.(e.charIndex ?? 0, e.charLength ?? 0);
      };
    }

    window.speechSynthesis.speak(utter);
    return utter;
  } catch {
    opts.onError?.();
    return null;
  }
}

export function normalizeArabicForHifz(text: string): string {
  return text
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // diacritics & Quranic marks
    .replace(/\u0640/g, '') // tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[﴾﴿«».,،؛:!?()[\]{}"'ـ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Offline Cache API helpers for Quran surahs and Adhan audio (with same-origin proxy fallback for non-CORS hosts)
export async function saveAudioOffline(cacheName: string, url: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const cache = await caches.open(cacheName);
    const existing = await cache.match(url);
    if (existing) return true;

    const candidates = url.startsWith('/') ? [url] : [url, toAudioProxyUrl(url)];
    for (const candidate of candidates) {
      try {
        const res = await fetch(candidate, { mode: 'cors' });
        if (res.ok) {
          // Always store under the canonical original URL key so lookups match seamlessly
          await cache.put(url, res.clone());
          return true;
        }
      } catch {
        // try next candidate
      }
    }
    return false;
  } catch {
    return false;
  }
}

export async function getCachedAudioObjectUrl(cacheName: string, url: string): Promise<string | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await caches.open(cacheName);
    const match = await cache.match(url);
    if (!match) return null;
    const blob = await match.blob();
    if (!blob || blob.size === 0) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function isAudioCachedOffline(cacheName: string, url: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const cache = await caches.open(cacheName);
    const match = await cache.match(url);
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function removeAudioOffline(cacheName: string, url: string): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await caches.open(cacheName);
    await cache.delete(url);
  } catch {
    // ignore
  }
}

let activeNotifAudioEl: HTMLAudioElement | null = null;
let activeNotifBlobUrl: string | null = null;

function revokeNotifBlob(): void {
  if (activeNotifBlobUrl) {
    try {
      URL.revokeObjectURL(activeNotifBlobUrl);
    } catch {
      // ignore
    }
    activeNotifBlobUrl = null;
  }
}

export interface PlayMaleNotifOptions {
  volume?: number;
  audioUrls?: string[];
  spokenFallbackText?: string;
}

export function playMaleNotificationVoice(opts: PlayMaleNotifOptions): void {
  if (typeof window === 'undefined') return;
  const vol = Math.max(0.1, Math.min(1, opts.volume ?? 0.9));
  const rawUrls = (opts.audioUrls ?? []).filter(Boolean);

  const runSpeechFallback = () => {
    const text = (opts.spokenFallbackText || '').trim();
    if (text) {
      speakArabicMale(text, { rate: 0.9, pitch: 0.88, volume: vol });
    }
  };

  if (rawUrls.length === 0) {
    runSpeechFallback();
    return;
  }

  try {
    if (activeNotifAudioEl) {
      activeNotifAudioEl.pause();
      activeNotifAudioEl = null;
    }
    revokeNotifBlob();
  } catch {
    // ignore
  }

  const chain: string[] = [];
  for (const u of rawUrls) {
    if (!chain.includes(u)) chain.push(u);
    const proxied = toAudioProxyUrl(u);
    if (!chain.includes(proxied)) chain.push(proxied);
  }

  const playFromChain = (idx: number, initialBlob?: string | null) => {
    const audio = new Audio();
    audio.volume = vol;
    audio.preload = 'auto';
    activeNotifAudioEl = audio;

    if (initialBlob && idx === 0) {
      activeNotifBlobUrl = initialBlob;
      audio.src = initialBlob;
    } else {
      const target = chain[idx];
      if (!target) {
        activeNotifAudioEl = null;
        runSpeechFallback();
        return;
      }
      audio.src = target;
    }

    let advanced = false;
    const tryNext = () => {
      if (advanced) return;
      advanced = true;
      if (activeNotifAudioEl === audio) activeNotifAudioEl = null;
      if (initialBlob && idx === 0) {
        revokeNotifBlob();
        playFromChain(0, null);
      } else if (idx + 1 < chain.length) {
        playFromChain(idx + 1, null);
      } else {
        runSpeechFallback();
      }
    };

    audio.onended = () => {
      if (activeNotifAudioEl === audio) activeNotifAudioEl = null;
      revokeNotifBlob();
    };
    audio.onerror = tryNext;
    audio.play().catch(tryNext);
  };

  // Warm cache in background for offline male voice playback
  const firstRaw = rawUrls[0];
  void saveAudioOffline('yaqeen-notif-voice-v1', firstRaw);
  void getCachedAudioObjectUrl('yaqeen-notif-voice-v1', firstRaw).then((blobUrl) => {
    playFromChain(0, blobUrl);
  });
}
