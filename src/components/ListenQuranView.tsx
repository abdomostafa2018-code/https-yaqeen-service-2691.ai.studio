import { useEffect, useMemo, useRef, useState } from 'react';
import { Headphones, Play, Pause, Search, RefreshCw, CheckCircle2, Download, Loader2, WifiOff, Trash2, ArrowRight, AlertCircle } from 'lucide-react';
import type { AudioTrackState, ReciterInfo } from '../types';
import { SURAH_AUDIO_LIST, toArabicIndic } from '../data/quranData';
import { isAudioCachedOffline, removeAudioOffline, saveAudioOffline } from '../utils/audioSpeech';

const OFFLINE_QURAN_CACHE = 'yaqeen-offline-quran-v1';

function buildSurahMp3Url(reciter: ReciterInfo, surahNumber: number): string {
  const padded = String(surahNumber).padStart(3, '0');
  const base = reciter.serverBaseUrl.trim().replace(/^http:\/\//i, 'https://').replace(/\/$/, '');
  return `${base}/${padded}.mp3`;
}

export const SHEIKH_MUHAMMAD_OBADA_RECITER: ReciterInfo = {
  id: 'muhammad-obada',
  name: 'الشيخ محمد عبادة',
  country: 'مصر',
  style: 'حفص عن عاصم · المصحف المرتل كاملاً (١١٤ سورة)',
  riwayah: 'حفص عن عاصم',
  serverBaseUrl: 'https://ia601403.us.archive.org/24/items/mohammed-abada',
  surahList: Array.from({ length: 114 }, (_, i) => i + 1),
  source: 'curated',
};

const EGYPT_RECITER_KEYWORDS = [
  'محمد عبادة',
  'الحصري',
  'عبدالباسط',
  'عبد الباسط',
  'المنشاوي',
  'مصطفى إسماعيل',
  'البنا',
  'الطبلاوي',
  'رفعت',
  'نعينع',
  'الشحات',
  'أبو العينين',
  'راغب مصطفى',
  'الحسيني',
  'السيد متولي',
  'عنتر مسلم',
  'جبريل',
  'طه الفشني',
  'الليثي',
  'شعيشع',
  'هلال',
  'محمد عمران',
  'عوض',
];

const SAUDI_RECITER_KEYWORDS = [
  'السديس',
  'الشريم',
  'المعيقلي',
  'الغامدي',
  'الدوسري',
  'القطامي',
  'الحذيفي',
  'العجمي',
  'الجهني',
  'بليلة',
  'المحيسني',
  'أيوب',
  'اللحيدان',
  'الأخضر',
  'الجبير',
  'الجليل',
  'القحطاني',
  'بصفر',
  'الخياط',
  'المطرود',
  'الزيلعي',
  'الشاطري',
  'بن باز',
  'هاني الرفاعي',
  'خالد الجليل',
  'عبدالباري الثبيتي',
  'صلاح البدير',
  'حسين آل الشيخ',
  'عبدالمحسن القاسم',
];

function classifyReciterCountry(r: ReciterInfo): 'مصر' | 'السعودية' | 'أخرى' {
  if (r.id === 'muhammad-obada') return 'مصر';
  const hay = `${r.name} ${r.style} ${r.country ?? ''}`;
  if (r.country === 'مصر' || EGYPT_RECITER_KEYWORDS.some((k) => hay.includes(k))) return 'مصر';
  if (r.country === 'السعودية' || SAUDI_RECITER_KEYWORDS.some((k) => hay.includes(k))) return 'السعودية';
  return 'أخرى';
}

interface ListenQuranViewProps {
  reciters: ReciterInfo[];
  recitersLoading: boolean;
  onRefreshReciters: () => void;
  selectedReciter: ReciterInfo;
  onSelectReciter: (r: ReciterInfo) => void;
  currentTrack: AudioTrackState | null;
  isAudioPlaying: boolean;
  isAudioLoading?: boolean;
  audioError?: string | null;
  onPlayTrack: (reciter: ReciterInfo, surahNumber: number, surahName: string) => void;
  onTogglePlay: () => void;
}

export function ListenQuranView({
  reciters,
  recitersLoading,
  onRefreshReciters,
  selectedReciter,
  onSelectReciter,
  currentTrack,
  isAudioPlaying,
  isAudioLoading = false,
  audioError = null,
  onPlayTrack,
  onTogglePlay,
}: ListenQuranViewProps) {
  const surahsPanelRef = useRef<HTMLDivElement | null>(null);
  const [mobileStep, setMobileStep] = useState<'reciters' | 'surahs'>('reciters');
  const [group, setGroup] = useState<'all' | 'obada' | 'egypt' | 'saudi' | 'other'>('all');
  const [reciterSearch, setReciterSearch] = useState('');
  const [surahSearch, setSurahSearch] = useState('');
  const [cachedUrls, setCachedUrls] = useState<Set<string>>(() => new Set());
  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);
  const [offlineMsg, setOfflineMsg] = useState('');
  const [isOffline, setIsOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));

  useEffect(() => {
    const syncOnline = () => setIsOffline(!navigator.onLine);
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  // Always include Sheikh Muhammad Obada at the very top of the catalog
  const allWithObada = useMemo(() => {
    const exists = reciters.some((r) => r.id === SHEIKH_MUHAMMAD_OBADA_RECITER.id);
    return exists ? reciters : [SHEIKH_MUHAMMAD_OBADA_RECITER, ...reciters];
  }, [reciters]);

  const counts = useMemo(() => {
    let egypt = 0;
    let saudi = 0;
    let other = 0;
    for (const r of allWithObada) {
      const c = classifyReciterCountry(r);
      if (c === 'مصر') egypt++;
      else if (c === 'السعودية') saudi++;
      else other++;
    }
    return { all: allWithObada.length, egypt, saudi, other };
  }, [allWithObada]);

  const filteredReciters = useMemo(() => {
    const q = reciterSearch.trim();
    return allWithObada.filter((r) => {
      const c = classifyReciterCountry(r);
      if (group === 'obada' && r.id !== SHEIKH_MUHAMMAD_OBADA_RECITER.id) return false;
      if (group === 'egypt' && c !== 'مصر') return false;
      if (group === 'saudi' && c !== 'السعودية') return false;
      if (group === 'other' && c !== 'أخرى') return false;
      if (q && !`${r.name} ${r.style} ${r.country}`.includes(q)) return false;
      return true;
    });
  }, [allWithObada, group, reciterSearch]);

  const activeReciter =
    allWithObada.find((r) => r.id === selectedReciter.id) ?? SHEIKH_MUHAMMAD_OBADA_RECITER;

  const availableSurahs = useMemo(() => {
    if (activeReciter.surahList && activeReciter.surahList.length > 0) {
      const allowed = new Set(activeReciter.surahList);
      return SURAH_AUDIO_LIST.filter((s) => allowed.has(s.number));
    }
    return SURAH_AUDIO_LIST;
  }, [activeReciter.surahList]);

  const filteredSurahs = useMemo(() => {
    const q = surahSearch.trim();
    if (!q) return availableSurahs;
    return availableSurahs.filter(
      (s) => s.name.includes(q) || String(s.number).includes(q) || toArabicIndic(s.number).includes(q)
    );
  }, [availableSurahs, surahSearch]);

  const handleChooseReciter = (r: ReciterInfo) => {
    onSelectReciter(r);
    setSurahSearch('');
    setMobileStep('surahs');
    window.setTimeout(() => {
      surahsPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // Refresh offline cache markers whenever selected reciter changes
  useEffect(() => {
    let cancelled = false;
    const scanCached = async () => {
      if (typeof window === 'undefined' || !('caches' in window)) return;
      try {
        const cache = await caches.open(OFFLINE_QURAN_CACHE);
        const keys = await cache.keys();
        if (!cancelled) {
          setCachedUrls(new Set(keys.map((k) => k.url)));
        }
      } catch {
        // ignore
      }
    };
    void scanCached();
    return () => {
      cancelled = true;
    };
  }, [activeReciter.id]);

  const handleToggleOfflineSurah = async (surahNumber: number, surahName: string) => {
    const url = buildSurahMp3Url(activeReciter, surahNumber);
    const already = cachedUrls.has(url) || (await isAudioCachedOffline(OFFLINE_QURAN_CACHE, url));
    if (already) {
      await removeAudioOffline(OFFLINE_QURAN_CACHE, url);
      setCachedUrls((prev) => {
        const next = new Set(prev);
        next.delete(url);
        return next;
      });
      setOfflineMsg(`تمت إزالة سورة ${surahName} من الذاكرة المحلية.`);
      setTimeout(() => setOfflineMsg(''), 2500);
      return;
    }

    setDownloadingUrl(url);
    setOfflineMsg(`جارٍ حفظ سورة ${surahName} للعمل بدون إنترنت...`);
    const ok = await saveAudioOffline(OFFLINE_QURAN_CACHE, url);
    setDownloadingUrl(null);
    if (ok) {
      setCachedUrls((prev) => new Set(prev).add(url));
      setOfflineMsg(`تم حفظ سورة ${surahName} — متاحة الآن بدون إنترنت.`);
    } else {
      setOfflineMsg(`تعذّر حفظ سورة ${surahName} الآن (قد يمنع الخادم التحميل المباشر، لكنها تُحفظ تلقائياً عند التشغيل).`);
    }
    setTimeout(() => setOfflineMsg(''), 3500);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#D4B46E] text-[#111A16] mb-2">
            NEW جديد
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
            <Headphones className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
            <span>استمع للقرآن الكريم</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            جميع قراء مصر والسعودية والشيخ محمد عبادة (المصحف كاملاً ١١٤ سورة) مع تشغيل صوتي مباشر في الخلفية.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshReciters}
          disabled={recitersLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#181A18]/12 dark:border-white/12 text-xs font-medium hover:bg-[#EFECE5] dark:hover:bg-white/10 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${recitersLoading ? 'animate-spin' : ''}`} />
          <span>{recitersLoading ? 'جاري التحديث...' : `تحديث القراء (${toArabicIndic(counts.all)})`}</span>
        </button>
      </div>

      {isOffline && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/60 px-4 py-2.5 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>أنت غير متصل بالإنترنت حالياً — السور المعلَّمة بـ «محفوظة بدون نت» تعمل مباشرة.</span>
        </div>
      )}

      {offlineMsg && (
        <div className="rounded-xl bg-[#14533C]/10 dark:bg-[#1E5C46]/30 border border-[#14533C]/25 px-4 py-2 text-xs font-medium text-[#14533C] dark:text-[#9DE4C7]">
          {offlineMsg}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {([
          { id: 'all', label: `الكل (${toArabicIndic(counts.all)})` },
          { id: 'obada', label: 'الشيخ محمد عبادة' },
          { id: 'egypt', label: `قراء مصر (${toArabicIndic(counts.egypt)})` },
          { id: 'saudi', label: `قراء السعودية (${toArabicIndic(counts.saudi)})` },
          { id: 'other', label: `باقي القراء (${toArabicIndic(counts.other)})` },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setGroup(t.id)}
            className={`px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
              group === t.id
                ? 'bg-[#14533C] text-white border-[#14533C]'
                : 'bg-white dark:bg-[#121A17] border-[#181A18]/12 dark:border-white/12 hover:border-[#14533C]/40'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Main Split: Reciters List + Available Surahs Player */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Reciters Column */}
        <div
          className={`lg:col-span-5 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3 ${
            mobileStep === 'surahs' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="relative">
            <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={reciterSearch}
              onChange={(e) => setReciterSearch(e.target.value)}
              placeholder="ابحث باسم القارئ..."
              className="w-full pr-9 pl-3 py-2 rounded-xl bg-[#F8F6F1] dark:bg-[#0B1210] border border-[#181A18]/12 dark:border-white/12 text-xs sm:text-sm focus:outline-none focus:border-[#14533C]"
            />
          </div>

          <div className="max-h-[460px] overflow-y-auto space-y-1.5 pl-1">
            {filteredReciters.map((r) => {
              const selected = activeReciter.id === r.id;
              const country = classifyReciterCountry(r);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleChooseReciter(r)}
                  className={`w-full text-right px-3.5 py-3 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                    selected
                      ? 'bg-[#14533C] text-white border-[#14533C]'
                      : 'bg-[#F8F6F1]/70 dark:bg-[#0E1613] border-transparent hover:border-[#14533C]/35'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{r.name}</div>
                    <div
                      className={`text-[11px] truncate ${
                        selected ? 'text-white/80' : 'text-[#6B6E68] dark:text-[#9CA5A0]'
                      }`}
                    >
                      {country !== 'أخرى' ? `${country} · ` : ''}
                      {r.style || 'مرتل'}
                    </div>
                  </div>
                  {selected ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#E2C27A]" />
                  ) : (
                    <Play className="w-3.5 h-3.5 shrink-0 text-[#14533C]/70 dark:text-[#66C7A3]/70" />
                  )}
                </button>
              );
            })}
            {filteredReciters.length === 0 && (
              <p className="text-center text-xs text-[#6B6E68] py-8">
                لا يوجد قارئ يطابق بحثك.
              </p>
            )}
          </div>
        </div>

        {/* Available Surahs Column */}
        <div
          ref={surahsPanelRef}
          className={`lg:col-span-7 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3 scroll-mt-24 ${
            mobileStep === 'reciters' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#181A18]/8 dark:border-white/8">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setMobileStep('reciters')}
                className="lg:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-[#14533C] dark:text-[#66C7A3] mb-1"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>تغيير القارئ</span>
              </button>
              <h3 className="text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                سور القرآن بصوت: {activeReciter.name}
              </h3>
              <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">
                متاح {toArabicIndic(availableSurahs.length)} سورة لهذا القارئ — اضغط أي سورة للتشغيل الفوري.
              </p>
            </div>
            <div className="relative w-full sm:w-48">
              <Search className="w-3.5 h-3.5 text-[#8E928C] absolute right-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={surahSearch}
                onChange={(e) => setSurahSearch(e.target.value)}
                placeholder="ابحث عن سورة..."
                className="w-full pr-8 pl-2.5 py-1.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0B1210] border border-[#181A18]/12 dark:border-white/12 text-xs focus:outline-none focus:border-[#14533C]"
              />
            </div>
          </div>

          {isAudioLoading && currentTrack && (
            <div className="rounded-xl bg-[#14533C]/10 dark:bg-[#1E5C46]/30 border border-[#14533C]/25 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#14533C] dark:text-[#9DE4C7]">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>
                جارٍ تحميل سورة {currentTrack.surahName} بصوت {currentTrack.reciterName}... يرجى الانتظار لحظات
              </span>
            </div>
          )}

          {!isAudioLoading && audioError && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/60 px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{audioError}</span>
            </div>
          )}

          <div className="max-h-[430px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pl-1">
            {filteredSurahs.map((s) => {
              const isCurrent =
                currentTrack?.reciterId === activeReciter.id &&
                currentTrack?.surahNumber === s.number &&
                currentTrack?.mode === 'surah';
              const surahUrl = buildSurahMp3Url(activeReciter, s.number);
              const isCached = cachedUrls.has(surahUrl);
              const isDownloading = downloadingUrl === surahUrl;
              return (
                <div
                  key={s.number}
                  className={`px-3 py-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                    isCurrent
                      ? 'bg-[#14533C]/10 dark:bg-[#1E5C46]/25 border-[#14533C] dark:border-[#66C7A3]'
                      : 'bg-[#F8F6F1]/70 dark:bg-[#0E1613] border-transparent hover:border-[#14533C]/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isCurrent) onTogglePlay();
                      else onPlayTrack(activeReciter, s.number, s.name);
                    }}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-right"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#14533C]/10 dark:bg-white/10 text-[#14533C] dark:text-[#66C7A3] text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {toArabicIndic(s.number)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{s.name}</div>
                      <div className="text-[10px] text-[#6B6E68] dark:text-[#9CA5A0] flex items-center gap-1.5">
                        <span>{s.revelationType} · {toArabicIndic(s.ayahCount)} آية</span>
                        {isCached && (
                          <span className="text-emerald-700 dark:text-emerald-300 font-semibold">· محفوظة بدون نت</span>
                        )}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleOfflineSurah(s.number, s.name)}
                      disabled={isDownloading}
                      title={isCached ? 'إزالة من المحفوظ بدون نت' : 'حفظ للاستماع بدون نت'}
                      className={`w-7 h-7 rounded-full flex items-center justify-center border transition-colors ${
                        isCached
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400/50 text-emerald-700 dark:text-emerald-300'
                          : 'bg-white dark:bg-[#182420] border-[#181A18]/12 dark:border-white/12 text-[#5E625D] dark:text-[#A5AEA8] hover:text-[#14533C]'
                      }`}
                    >
                      {isDownloading ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : isCached ? (
                        <Trash2 className="w-3 h-3" />
                      ) : (
                        <Download className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isCurrent) onTogglePlay();
                        else onPlayTrack(activeReciter, s.number, s.name);
                      }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        isCurrent && (isAudioPlaying || isAudioLoading)
                          ? 'bg-[#14533C] text-white'
                          : 'bg-white dark:bg-[#182420] border border-[#181A18]/12 dark:border-white/12 text-[#14533C] dark:text-[#66C7A3]'
                      }`}
                    >
                      {isCurrent && isAudioLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isCurrent && isAudioPlaying ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
