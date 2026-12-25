import { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Navigation,
  CloudRain,
  Volume2,
  VolumeX,
  Download,
  Check,
  ChevronLeft,
  Calendar,
  BookOpen,
  HeartHandshake,
  Compass,
  Sun,
  Moon,
  Clock,
  Palette,
  Calculator,
  CalendarCheck2,
  Star,
  Heart,
  Play,
  Wind,
  Sparkles,
  Radio,
  Trophy,
  Award,
  CircleDot,
  Settings,
  Headphones,
} from 'lucide-react';
import type {
  AppRoute,
  CalculationMethodId,
  CardMakerPreset,
  CityInfo,
  DailyPrayerTimes,
  HadithSubTab,
  HabitsSubTab,
  CalendarSubTab,
  PrayerGuideSubTab,
  PrayerKey,
  PrayerLogStatus,
  ReciterInfo,
} from '../types';
import {
  CALCULATION_METHODS,
  CITIES,
  PRAYER_LABELS,
  formatCountdown,
  formatTimeAr,
  type NextPrayerResult,
} from '../utils/prayerTimes';
import {
  formatGregorianAr,
  formatHijriAr,
  getNextFastingDays,
  getUpcomingOccasions,
  gregorianToHijri,
} from '../utils/hijriCalendar';
import { RAIN_DUAS } from '../data/quranData';
import { QURANIC_NAFAHAT } from '../data/adhanVoices';
import { NEW_NAV_BADGES } from '../data/changelog';
import { HEART_STATES } from '../data/heartStatesData';
import {
  setGentleRainVolume,
  startGentleRain,
  stopGentleRain,
  unlockAudioEngine,
} from '../utils/sound';
import { VerseVideoPlayer } from './VerseVideoPlayer';
import { NightBlessingsTimeline } from './NightBlessingsTimeline';
import { TimeOfDayHorizonBanner } from './TimeOfDayHorizonBanner';
import { DailySoulPulse } from './DailySoulPulse';
import { saveCardAsImage } from '../utils/saveCardImage';
import { YA_STOP_AUDIO_EVENT, stopAllAppAudio } from '../utils/audioSpeech';

function formatLiveDHMS(targetDate: Date, now: Date): { d: number; h: number; m: number; s: number } {
  const diff = Math.max(0, targetDate.getTime() - now.getTime());
  const totalSec = Math.floor(diff / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return { d, h, m, s };
}

interface HomeViewProps {
  now: Date;
  selectedCity: CityInfo;
  onSelectCity: (city: CityInfo) => void;
  methodId: CalculationMethodId;
  onSelectMethod: (id: CalculationMethodId) => void;
  todayTimes: DailyPrayerTimes;
  nextPrayer: NextPrayerResult;
  hijriOffset: number;
  reciters: ReciterInfo[];
  selectedReciter: ReciterInfo;
  onSelectReciter: (reciter: ReciterInfo) => void;
  globalAudioPlaying: boolean;
  todayPrayerLog: Partial<Record<Exclude<PrayerKey, 'sunrise'>, PrayerLogStatus>>;
  onSetPrayerStatus: (prayer: Exclude<PrayerKey, 'sunrise'>, status: PrayerLogStatus) => void;
  onOpenSerenity: () => void;
  onOpenSettings: () => void;
  isBadgeNew?: (id: string) => boolean;
  onMarkBadgeSeen?: (id: string) => void;
  onNavigate: (
    route: AppRoute,
    options?: {
      prayerGuideTab?: PrayerGuideSubTab;
      habitsTab?: HabitsSubTab;
      calendarTab?: CalendarSubTab;
      hadithTab?: HadithSubTab;
      cardPreset?: CardMakerPreset;
      surahNumber?: number;
    }
  ) => void;
}

const PRAYER_ORDER: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const FARD_PRAYERS: Exclude<PrayerKey, 'sunrise'>[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function HomeView({
  now,
  selectedCity,
  onSelectCity,
  methodId,
  onSelectMethod,
  todayTimes,
  nextPrayer,
  hijriOffset,
  reciters,
  selectedReciter,
  onSelectReciter,
  globalAudioPlaying,
  todayPrayerLog,
  onSetPrayerStatus,
  onOpenSerenity,
  onOpenSettings,
  isBadgeNew,
  onMarkBadgeSeen,
  onNavigate,
}: HomeViewProps) {
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [showSettings, setShowSettings] = useState(false);
  const [rainActive, setRainActive] = useState(false);
  const [rainAudioOn, setRainAudioOn] = useState(false);
  const [rainVolume, setRainVolume] = useState(0.75);
  const rainSectionRef = useRef<HTMLElement | null>(null);
  const rainManualMutedRef = useRef(false);
  const userInteractedRef = useRef(false);
  const [activeRainDuaIdx, setActiveRainDuaIdx] = useState(0);
  const [nafahaIdx, setNafahaIdx] = useState(() => Math.floor(Date.now() / (5 * 60 * 60 * 1000)) % QURANIC_NAFAHAT.length);
  const [activeHeartId, setActiveHeartId] = useState<string>(HEART_STATES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const activeHeart = HEART_STATES.find((h) => h.id === activeHeartId) ?? HEART_STATES[0];
  const currentNafaha = QURANIC_NAFAHAT[nafahaIdx % QURANIC_NAFAHAT.length];

  const hijriToday = gregorianToHijri(now, hijriOffset);
  const upcomingOccasions = getUpcomingOccasions(now, hijriOffset);
  const nextOccasion = upcomingOccasions[0];
  const nextFasting = getNextFastingDays(now, hijriOffset)[0];

  // Compute the most recent passed prayer (الصلاة الفائتة)
  const fardTimesToday = FARD_PRAYERS.map((k) => ({
    key: k,
    name: PRAYER_LABELS[k],
    time: todayTimes[k],
  }));
  const passedToday = fardTimesToday.filter((p) => p.time.getTime() <= now.getTime());
  const prevPrayer =
    passedToday.length > 0
      ? passedToday[passedToday.length - 1]
      : {
          key: 'isha' as Exclude<PrayerKey, 'sunrise'>,
          name: PRAYER_LABELS.isha,
          time: new Date(todayTimes.isha.getTime() - 24 * 3600 * 1000),
        };

  // Contextual worship suggestion based strictly on exact astronomical prayer times
  const nowMs = now.getTime();
  const isFriday = now.getDay() === 5;
  const duhaStart = todayTimes.sunrise.getTime() + 18 * 60 * 1000;
  let contextualGuide: {
    badge: string;
    title: string;
    desc: string;
    cta: string;
    action: () => void;
  };
  if (nowMs >= todayTimes.lastThird.getTime() && nowMs < todayTimes.fajr.getTime()) {
    contextualGuide = {
      badge: 'الثلث الأخير من الليل',
      title: 'وقت قيام الليل والاستغفار بالأسحار',
      desc: 'ساعة نزول رحمات وإجابة دعاء؛ صلِّ ما تيسر لك من الليل واختم بركعة الوتر.',
      cta: 'فتح الأدعية الجامعة',
      action: () => onNavigate('hadith-adhkar', { hadithTab: 'duas' }),
    };
  } else if (nowMs >= todayTimes.fajr.getTime() && nowMs < duhaStart) {
    contextualGuide = {
      badge: 'بعد صلاة الفجر',
      title: 'أذكار الصباح والذكر حتى الشروق',
      desc: 'ابدأ يومك بتحصين أذكار الصباح والجلوس للذكر وتلاوة وردك من القرآن.',
      cta: 'أذكار الصباح',
      action: () => onNavigate('hadith-adhkar', { hadithTab: 'adhkar' }),
    };
  } else if (nowMs >= duhaStart && nowMs < todayTimes.dhuhr.getTime() - 15 * 60 * 1000) {
    contextualGuide = {
      badge: 'وقت الضحى',
      title: 'صلاة الضحى — صلاة الأوابين',
      desc: 'ركعتان في الضحى تجزئان عن صدقة كل سُلامى من جسدك، وأكثرها ثمانٍ.',
      cta: isFriday ? 'عبادات يوم الجمعة' : 'تعليم السنن والنوافل',
      action: () =>
        isFriday
          ? onNavigate('habits', { habitsTab: 'friday' })
          : onNavigate('prayer-guide', { prayerGuideTab: 'schedule' }),
    };
  } else if (isFriday && nowMs >= todayTimes.asr.getTime() && nowMs < todayTimes.maghrib.getTime()) {
    contextualGuide = {
      badge: 'ساعة الإجابة · الجمعة',
      title: 'آخر ساعة قبل مغرب الجمعة',
      desc: 'أرجى أوقات استجابة الدعاء يوم الجمعة؛ أكثر من الدعاء والصلاة على النبي ﷺ.',
      cta: 'قائمة يوم الجمعة',
      action: () => onNavigate('habits', { habitsTab: 'friday' }),
    };
  } else if (nowMs >= todayTimes.maghrib.getTime() && nowMs < todayTimes.isha.getTime()) {
    contextualGuide = {
      badge: 'بعد صلاة المغرب',
      title: 'وقت أذكار المساء',
      desc: 'اغتنم وقت المساء بأذكار المساء وحفظ لسانك وقلبك بالذكر، مع صلاة سنة المغرب.',
      cta: 'أذكار المساء',
      action: () => onNavigate('hadith-adhkar', { hadithTab: 'adhkar' }),
    };
  } else if (nowMs >= todayTimes.isha.getTime() || nowMs < todayTimes.lastThird.getTime()) {
    contextualGuide = {
      badge: 'سكون الليل',
      title: 'سورة الملك وأذكار النوم والوتر',
      desc: 'لا تنم قبل قراءة سورة الملك وأذكار النوم وصلاة الوتر لتختم يومك بطمأنينة.',
      cta: 'فتح سورة الملك',
      action: () => onNavigate('mushaf', { surahNumber: 67 }),
    };
  } else {
    contextualGuide = {
      badge: 'أثناء اليوم',
      title: 'حافظ على ورد القرآن والسنن الرواتب',
      desc: 'اجعل لك دقائق هادئة بين الصلوات لإنجاز وردك اليومي من ختمة القرآن.',
      cta: 'خطة الختمة والمصحف',
      action: () => onNavigate('mushaf'),
    };
  }

  useEffect(() => {
    const onStopOther = (ev: Event) => {
      const detail = (ev as CustomEvent<{ source?: string }>).detail;
      if (detail?.source === 'rain') return;
      stopGentleRain();
      setRainAudioOn(false);
    };
    const markInteract = () => {
      userInteractedRef.current = true;
    };
    window.addEventListener(YA_STOP_AUDIO_EVENT, onStopOther);
    window.addEventListener('pointerdown', markInteract, { passive: true, once: true });
    return () => {
      window.removeEventListener(YA_STOP_AUDIO_EVENT, onStopOther);
      stopGentleRain();
    };
  }, []);

  // Auto-play gentle rain audio when user scrolls into the Rain Dua section, pause when scrolled away
  useEffect(() => {
    const el = rainSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
          setRainActive(true);
          if (!rainManualMutedRef.current && userInteractedRef.current && !globalAudioPlaying) {
            unlockAudioEngine();
            const targetVol = rainVolume <= 0.02 ? 0.6 : rainVolume;
            const ok = startGentleRain(targetVol);
            if (ok) setRainAudioOn(true);
          }
        } else if (!entry.isIntersecting || entry.intersectionRatio < 0.15) {
          setRainActive(false);
          stopGentleRain();
          setRainAudioOn(false);
        }
      },
      { threshold: [0, 0.15, 0.45, 0.7] }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [globalAudioPlaying, rainVolume]);

  const toggleRainAudio = () => {
    userInteractedRef.current = true;
    if (rainAudioOn) {
      rainManualMutedRef.current = true;
      stopGentleRain();
      setRainAudioOn(false);
    } else {
      rainManualMutedRef.current = false;
      stopAllAppAudio('rain');
      unlockAudioEngine();
      const targetVol = rainVolume <= 0.02 ? 0.7 : rainVolume;
      if (rainVolume <= 0.02) setRainVolume(targetVol);
      const ok = startGentleRain(targetVol);
      setRainAudioOn(ok);
      setRainActive(true);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      return;
    }
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tzHours = -new Date().getTimezoneOffset() / 60;
        const deviceTz = (() => {
          try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
          } catch {
            return undefined;
          }
        })();
        const customCity: CityInfo = {
          id: 'custom-gps',
          name: 'موقعي الحالي',
          country: 'إحداثيات الجهاز',
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          timezoneOffset: tzHours,
          timezone: deviceTz,
          method: methodId,
        };
        onSelectCity(customCity);
        setGpsStatus('idle');
      },
      () => {
        setGpsStatus('error');
      },
      { timeout: 8000 }
    );
  };

  const handleSaveImage = async (text: string, source: string, title: string, id: string) => {
    const ok = await saveCardAsImage({
      text,
      source,
      title,
      filename: `yaqeen-${id}.png`,
    });
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const checkNew = (id: string) =>
    isBadgeNew ? isBadgeNew(id) : NEW_NAV_BADGES.has(id);

  return (
    <div className="space-y-10 sm:space-y-12 animate-fade-in">
      {/* Living Atmospheric Dawn / Day / Evening / Night Horizon Hero */}
      <TimeOfDayHorizonBanner
        now={now}
        hijriToday={hijriToday}
        todayTimes={todayTimes}
        cityName={selectedCity.name}
        onNavigate={onNavigate}
      />

      {/* Live Daily Spiritual Pulse + Daily Good Deed Challenge */}
      <DailySoulPulse
        now={now}
        todayPrayerLog={todayPrayerLog}
        onOpenSerenity={onOpenSerenity}
        onNavigate={onNavigate}
      />

      {/* Sticky Medium Prayer Bar above Large Prayer Times Card */}
      <section className="sticky top-[68px] z-20 rounded-2xl bg-gradient-to-l from-[#0E3B2B] via-[#14533C] to-[#1A513E] text-white border border-[#E2C27A]/40 shadow-lg px-4 py-3 sm:px-6 sm:py-3.5">
        <div className="grid grid-cols-3 items-center gap-2 text-center">
          {/* Right (RTL): الصلاة الفائتة */}
          <div className="text-right">
            <p className="text-[10px] sm:text-xs text-white/75">الصلاة الفائتة</p>
            <p className="text-xs sm:text-sm font-semibold text-white truncate">
              {prevPrayer.name} ·{' '}
              <span className="tabular-nums text-[#E2C27A]">{formatTimeAr(prevPrayer.time)}</span>
            </p>
          </div>

          {/* Center: التاريخ الهجري */}
          <div className="px-1 border-x border-white/15">
            <p className="text-[10px] sm:text-xs text-white/75">التاريخ الهجري</p>
            <p className="text-[11px] sm:text-sm font-semibold text-[#FBF6EA] truncate">
              {formatHijriAr(hijriToday)}
            </p>
          </div>

          {/* Left (RTL): الصلاة القادمة الساعة كام */}
          <div className="text-left">
            <p className="text-[10px] sm:text-xs text-white/75">موعد القادمة</p>
            <p className="text-xs sm:text-sm font-semibold tabular-nums text-[#9DE4C7]">
              {formatTimeAr(nextPrayer.time)}
            </p>
          </div>
        </div>

        {/* Bottom line inside medium sticky bar: Next prayer name + ticking countdown */}
        <div className="mt-2.5 pt-2 border-t border-white/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <span className="text-white/80">الصلاة القادمة:</span>
            <span className="font-bold text-[#E2C27A]">
              {nextPrayer.name}
              {nextPrayer.isTomorrow ? ' (غداً)' : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-white/75 hidden sm:inline">متبقي على الأذان</span>
            <span
              dir="ltr"
              className="font-mono text-sm sm:text-base font-bold tracking-wider bg-black/25 px-2.5 py-0.5 rounded-lg text-white tabular-nums"
            >
              {formatCountdown(nextPrayer.remainingMs)}
            </span>
          </div>
        </div>
      </section>

      {/* Primary Hero Split: Live Prayer Times (replaces Kaaba image) + Animated Quran Verse Video */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Live Prayer Times Card */}
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-7 flex flex-col justify-between">
          <div>
            {/* City / Method Bar */}
            <div className="flex items-center justify-between gap-3 flex-wrap pb-5 border-b border-[#181A18]/8 dark:border-white/8">
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3] shrink-0" />
                <span className="font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  {selectedCity.name}
                </span>
                <span aria-hidden="true" className="text-[#8E928C]">·</span>
                <span className="text-[#6B6E68] dark:text-[#9AA39E]">{selectedCity.country}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLocateMe}
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-[#181A18]/12 dark:border-white/12 hover:bg-[#F3F0EA] dark:hover:bg-white/5 transition-colors whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{gpsStatus === 'loading' ? 'جارٍ التحديد...' : 'موقعي'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSettings((v) => !v)}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-[#181A18]/12 dark:border-white/12 hover:bg-[#F3F0EA] dark:hover:bg-white/5 transition-colors whitespace-nowrap"
                >
                  {showSettings ? 'إغلاق' : 'تغيير المدينة'}
                </button>
              </div>
            </div>

            {gpsStatus === 'error' && (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                تعذّر الوصول لموقع الجهاز، يمكنك اختيار مدينتك من القائمة يدوياً.
              </p>
            )}

            {showSettings && (
              <div className="mt-4 p-4 rounded-xl bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/8 dark:border-white/8 grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in">
                <label className="text-xs text-[#575A55] dark:text-[#B4B9B3] block">
                  المدينة
                  <select
                    value={selectedCity.id}
                    onChange={(e) => {
                      const city = CITIES.find((c) => c.id === e.target.value);
                      if (city) {
                        onSelectCity(city);
                        onSelectMethod(city.method);
                      }
                    }}
                    className="mt-1.5 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#151F1C] border border-[#181A18]/15 dark:border-white/15 text-sm text-[#181A18] dark:text-[#F2EFE9]"
                  >
                    {selectedCity.id === 'custom-gps' && (
                      <option value="custom-gps">موقعي الحالي (GPS)</option>
                    )}
                    {CITIES.map((city) => (
                      <option key={city.id} value={city.id}>
                        {city.name} — {city.country}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs text-[#575A55] dark:text-[#B4B9B3] block">
                  طريقة الحساب
                  <select
                    value={methodId}
                    onChange={(e) => onSelectMethod(e.target.value as CalculationMethodId)}
                    className="mt-1.5 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#151F1C] border border-[#181A18]/15 dark:border-white/15 text-sm text-[#181A18] dark:text-[#F2EFE9]"
                  >
                    {CALCULATION_METHODS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {/* Subtle Progress Track (Next prayer name & countdown moved to sticky medium bar above) */}
            <div className="mt-5 h-1.5 w-full rounded-full bg-[#ECE8E0] dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#14533C] dark:bg-[#5DC69F] transition-all duration-300"
                style={{ width: `${Math.round(nextPrayer.progress * 100)}%` }}
              />
            </div>

            {/* 6 Prayer Times Grid */}
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {PRAYER_ORDER.map((key) => {
                const isNext = !nextPrayer.isTomorrow && nextPrayer.key === key;
                const time = todayTimes[key];
                return (
                  <div
                    key={key}
                    className={`rounded-xl px-4 py-3 border transition-colors ${
                      isNext
                        ? 'bg-[#14533C] text-white border-[#14533C] dark:bg-[#1E5C46] dark:border-[#34A87E]/50'
                        : 'bg-[#F8F6F1]/70 dark:bg-[#0C1311]/70 border-[#181A18]/8 dark:border-white/8 text-[#181A18] dark:text-[#EAE7E1]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs opacity-80">
                      <span>{PRAYER_LABELS[key]}</span>
                      {key === 'sunrise' ? (
                        <Sun className="w-3.5 h-3.5" />
                      ) : key === 'maghrib' || key === 'isha' || key === 'fajr' ? (
                        <Moon className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="mt-1.5 text-base font-semibold tabular-nums">
                      {formatTimeAr(time)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Night Times + Quick 5-Prayer Check-in Footer */}
          <div className="mt-6 pt-4 border-t border-[#181A18]/8 dark:border-white/8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6E68] dark:text-[#9FA8A2]">
              <span>
                منتصف الليل:{' '}
                <strong className="font-semibold text-[#181A18] dark:text-[#ECE9E2] tabular-nums">
                  {formatTimeAr(todayTimes.midnight)}
                </strong>
              </span>
              <span>
                الثلث الأخير (قيام الليل):{' '}
                <strong className="font-semibold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
                  {formatTimeAr(todayTimes.lastThird)}
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#181A18]/6 dark:border-white/6">
              <div className="flex flex-wrap items-center gap-1.5">
                {FARD_PRAYERS.map((pk) => {
                  const st = todayPrayerLog[pk] ?? 'none';
                  const done = st !== 'none';
                  return (
                    <button
                      key={pk}
                      type="button"
                      onClick={() => onSetPrayerStatus(pk, done ? 'none' : 'on_time')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                        st === 'jamaah'
                          ? 'bg-[#14533C] text-white border-[#14533C]'
                          : done
                          ? 'bg-[#14533C]/12 text-[#14533C] dark:text-[#66C7A3] border-[#14533C]/35'
                          : 'bg-[#F8F6F1] dark:bg-[#0C1311] text-[#5E625D] dark:text-[#A5AEA8] border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/35'
                      }`}
                      title={`تحديد صلاة ${PRAYER_LABELS[pk]}`}
                    >
                      {done && <Check className="w-3 h-3" />}
                      <span>{PRAYER_LABELS[pk]}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('habits', { habitsTab: 'prayers' })}
                className="text-[11px] font-medium text-[#14533C] dark:text-[#66C7A3] hover:underline whitespace-nowrap"
              >
                سجل الصلوات ←
              </button>
            </div>
          </div>
        </div>

        {/* Animated Quranic Verse Video Player */}
        <div className="lg:col-span-6">
          <VerseVideoPlayer
            reciters={reciters}
            selectedReciter={selectedReciter}
            onSelectReciter={onSelectReciter}
            globalAudioPlaying={globalAudioPlaying}
            onOpenCardMaker={(text, source, meta) =>
              onNavigate('cards', {
                cardPreset: {
                  text,
                  source,
                  surahNumber: meta?.surahNumber,
                  ayahNumbers: meta?.ayahNumbers,
                },
              })
            }
          />
        </div>
      </section>

      {/* Time-Aware Contextual Worship Companion */}
      <section className="rounded-2xl bg-[#FBF6EA] dark:bg-[#17150F] border border-[#C9B382]/45 px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">
            {contextualGuide.badge}
          </p>
          <h2 className="mt-0.5 text-base sm:text-lg font-semibold text-[#181A18] dark:text-[#F5EFE0]">
            {contextualGuide.title}
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-[#5A5343] dark:text-[#CFC6B2]">
            {contextualGuide.desc}
          </p>
        </div>
        <button
          type="button"
          onClick={contextualGuide.action}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          <span>{contextualGuide.cta}</span>
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Quranic Nafahat Card — Every 5 Hours */}
      <section className="rounded-2xl bg-gradient-to-l from-[#0E3B2B] via-[#14533C] to-[#1A4B3B] text-white p-5 sm:p-6 border border-[#E2C27A]/30 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/15">
          <div className="inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#E2C27A]" />
            <span className="text-xs font-semibold text-[#E2C27A]">نفحات قرآنية · تتجدد كل ٥ ساعات</span>
            {checkNew('nafahat-card') && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E2C27A] text-[#0D211B]">NEW</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onMarkBadgeSeen?.('nafahat-card');
                void handleSaveImage(currentNafaha.text, currentNafaha.source, 'نفحات قرآنية', 'nafaha');
              }}
              className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-white/12 hover:bg-white/20 transition-colors"
            >
              {copiedId === 'nafaha' ? <Check className="w-3 h-3" /> : <Download className="w-3 h-3" />}
              <span>{copiedId === 'nafaha' ? 'حُفظت' : 'حفظ كصورة'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onMarkBadgeSeen?.('nafahat-card');
                setNafahaIdx((i) => (i + 1) % QURANIC_NAFAHAT.length);
              }}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-[#E2C27A] text-[#0D211B] font-semibold hover:bg-[#ecd399] transition-colors"
            >
              نفحة أخرى
            </button>
          </div>
        </div>
        <p className="mt-4 font-quran text-2xl sm:text-[26px] leading-[1.9] text-[#FBF8EE]">
          ﴿ {currentNafaha.text} ﴾
        </p>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-white/85">
          <span>{currentNafaha.reflection}</span>
          <span className="text-[#E2C27A] font-medium shrink-0">{currentNafaha.source}</span>
        </div>
      </section>

      {/* Astronomical Night Blessings & Last Third Timeline */}
      <NightBlessingsTimeline now={now} todayTimes={todayTimes} />

      {/* Heart State Companion — "كيف يشعر قلبك الآن؟" */}
      <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3]" />
              <span>كيف يشعر قلبك الآن؟</span>
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#5E625D] dark:text-[#A5AEA8]">
              اختر حال قلبك لتجد آيةً تواسيك ودعاءً صحيحاً وخطوةً هادئة تناسبك فوراً.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSerenity}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#14533C]/35 text-[#14533C] dark:text-[#66C7A3] text-xs font-medium hover:bg-[#14533C] hover:text-white transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            <Wind className="w-3.5 h-3.5" />
            <span>غرفة السكينة والذكر</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {HEART_STATES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveHeartId(st.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                activeHeartId === st.id
                  ? 'bg-[#14533C] text-white border-[#14533C]'
                  : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/10 dark:border-white/10 text-[#4F534E] dark:text-[#C5CBC6] hover:border-[#14533C]/40'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-5 space-y-4">
          <div className="space-y-1.5">
            <p className="font-quran text-xl sm:text-2xl leading-relaxed text-[#14533C] dark:text-[#84D4B5]">
              ﴿ {activeHeart.verseText} ﴾
            </p>
            <p className="text-xs text-[#9A7B3E] dark:text-[#E2C27A] font-medium">
              {activeHeart.verseSource}
            </p>
          </div>
          <div className="pt-3 border-t border-[#181A18]/8 dark:border-white/8 space-y-1">
            <p className="text-sm text-[#2F332E] dark:text-[#DDE2DC] leading-relaxed">
              «{activeHeart.duaText}»
            </p>
            <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">{activeHeart.duaSource}</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#181A18]/8 dark:border-white/8">
            <p className="text-xs text-[#5E625D] dark:text-[#A5AEA8]">{activeHeart.stepTitle}</p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onNavigate('cards', {
                    cardPreset: {
                      text: activeHeart.verseText,
                      source: activeHeart.verseSource,
                      surahNumber: activeHeart.surahNumber,
                      ayahNumbers: activeHeart.ayahNumbers,
                    },
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C9B382]/55 text-[#8C6C2F] dark:text-[#E2C27A] text-xs font-medium hover:bg-[#FBF6EA] dark:hover:bg-white/5"
              >
                <Play className="w-3 h-3" />
                <span>استماع وبطاقة</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeHeart.stepAction === 'serenity') onOpenSerenity();
                  else if (activeHeart.stepAction === 'journal')
                    onNavigate('habits', { habitsTab: 'journal' });
                  else if (activeHeart.stepAction === 'prayer')
                    onNavigate('prayer-guide', { prayerGuideTab: 'special' });
                  else if (activeHeart.stepAction === 'adhkar')
                    onNavigate('hadith-adhkar', { hadithTab: 'adhkar' });
                  else onNavigate('mushaf', { surahNumber: activeHeart.surahNumber });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f]"
              >
                <span>{activeHeart.stepCta}</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Auto-updating Standalone Upcoming Occasion (Live D:H:M:S) & Fasting Strip */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {nextOccasion && (() => {
          const cd = formatLiveDHMS(nextOccasion.gregorianDate, now);
          const pad2 = (n: number) => String(n).padStart(2, '0');
          return (
            <button
              type="button"
              onClick={() => onNavigate('occasions')}
              className="text-right rounded-2xl bg-gradient-to-l from-[#0E3B2B] via-[#14533C] to-[#1A4E3C] text-white border border-[#E2C27A]/40 p-5 hover:brightness-105 transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div>
                  <p className="text-[11px] text-[#F6DF9F] font-semibold">
                    المناسبة القادمة · {nextOccasion.hijriLabel}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-white">
                    {nextOccasion.title}
                  </h2>
                </div>
                <ChevronLeft className="w-5 h-5 text-[#E2C27A] shrink-0 mt-1" />
              </div>

              <div className="grid grid-cols-4 gap-2 text-center pt-1" dir="ltr">
                {[
                  { label: 'يوم', val: String(cd.d) },
                  { label: 'ساعة', val: pad2(cd.h) },
                  { label: 'دقيقة', val: pad2(cd.m) },
                  { label: 'ثانية', val: pad2(cd.s) },
                ].map((u) => (
                  <div key={u.label} className="rounded-xl bg-black/25 border border-white/15 py-1.5 px-1">
                    <div className="font-mono text-base sm:text-lg font-bold text-[#F6DF9F] tabular-nums leading-tight">
                      {u.val}
                    </div>
                    <div className="text-[10px] text-white/75">{u.label}</div>
                  </div>
                ))}
              </div>
            </button>
          );
        })()}

        {nextFasting && (
          <button
            type="button"
            onClick={() => onNavigate('calendar', { calendarTab: 'calendar' })}
            className="text-right rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 hover:border-[#14533C]/40 dark:hover:border-[#5DC69F]/40 transition-colors flex items-center justify-between gap-4"
          >
            <div>
              <p className="text-xs text-[#14533C] dark:text-[#66C7A3] font-medium">
                أقرب يوم صيام مستحب · {nextFasting.label}
              </p>
              <h2 className="mt-1 text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                {formatGregorianAr(nextFasting.date)}
              </h2>
              <p className="mt-1 text-xs text-[#6B6E68] dark:text-[#9CA5A0] tabular-nums">
                {formatHijriAr(nextFasting.hijri)} ·{' '}
                {nextFasting.daysUntil === 0
                  ? 'اليوم'
                  : nextFasting.daysUntil === 1
                  ? 'غداً'
                  : `بعد ${nextFasting.daysUntil} أيام`}
              </p>
            </div>
            <ChevronLeft className="w-5 h-5 text-[#8E928C] shrink-0" />
          </button>
        )}
      </section>

      {/* Atmospheric Rain Dua Section — "اللهم صيباً نافعاً" */}
      <section
        ref={rainSectionRef}
        className="relative overflow-hidden rounded-2xl border border-[#181A18]/10 dark:border-white/10 bg-[#13202A]"
      >
        <img
          src="/src/assets/images/rain_dua_window_1797793092561.jpg"
          alt="نافذة تطل على فناء أندلسي وقت هطول المطر"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#0C1820]/90 via-[#0E1E28]/78 to-[#0C1820]/65" />

        {/* Subtle animated rain streaks when toggled */}
        {rainActive && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
            {Array.from({ length: 24 }).map((_, i) => (
              <span
                key={i}
                className="rain-streak"
                style={{
                  left: `${(i * 4.3) % 100}%`,
                  height: `${38 + (i % 4) * 16}px`,
                  animationDuration: `${1.1 + (i % 5) * 0.25}s`,
                  animationDelay: `${(i * 0.17) % 1.4}s`,
                }}
              />
            ))}
          </div>
        )}

        <div className="relative p-6 sm:p-8 lg:p-10 text-[#F4F2EC]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-sm text-[#BFD6E8]">
              <CloudRain className="w-5 h-5" />
              <span className="font-medium">أدعية المطر والغيث</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setRainActive((r) => !r)}
                className={`text-xs font-medium px-3.5 py-2 rounded-lg border transition-colors whitespace-nowrap ${
                  rainActive
                    ? 'bg-white/20 border-white/40 text-white'
                    : 'bg-black/25 border-white/20 text-[#DCE6EE] hover:bg-white/10'
                }`}
              >
                {rainActive ? 'إيقاف مشهد المطر' : 'تشغيل مشهد المطر'}
              </button>
              <button
                type="button"
                onClick={toggleRainAudio}
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-lg border transition-colors whitespace-nowrap ${
                  rainAudioOn
                    ? 'bg-[#D4B46E] border-[#D4B46E] text-[#11191D]'
                    : 'bg-black/30 border-white/20 text-[#DCE6EE] hover:bg-white/15'
                }`}
              >
                {rainAudioOn ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{rainAudioOn ? 'كتم صوت المطر' : 'صوت المطر الهادئ'}</span>
              </button>
              <div className="flex items-center gap-2 bg-black/30 border border-white/20 rounded-lg px-2.5 py-1.5">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={rainVolume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setRainVolume(v);
                    setGentleRainVolume(v);
                  }}
                  className="w-16 sm:w-20 accent-[#D4B46E] cursor-pointer"
                  aria-label="مستوى صوت المطر"
                />
                <span className="text-[10px] tabular-nums text-[#DCE6EE] w-7 text-left">
                  {Math.round(rainVolume * 100)}%
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 max-w-3xl">
            <p className="text-xs text-[#D4B46E] mb-2">
              {RAIN_DUAS[activeRainDuaIdx].title} · {RAIN_DUAS[activeRainDuaIdx].source}
            </p>
            <p className="font-editorial text-2xl sm:text-4xl leading-relaxed text-white">
              « {RAIN_DUAS[activeRainDuaIdx].arabic} »
            </p>
            <p className="mt-3 text-sm text-[#D6DEE4] leading-relaxed">
              {RAIN_DUAS[activeRainDuaIdx].context}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {RAIN_DUAS.map((dua, i) => (
                <button
                  key={dua.title}
                  type="button"
                  onClick={() => setActiveRainDuaIdx(i)}
                  className={`text-xs px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                    i === activeRainDuaIdx
                      ? 'bg-[#D4B46E] text-[#11191D] font-semibold'
                      : 'bg-white/10 text-[#E5E9EC] hover:bg-white/20'
                  }`}
                >
                  {dua.title}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  void handleSaveImage(
                    RAIN_DUAS[activeRainDuaIdx].arabic,
                    `${RAIN_DUAS[activeRainDuaIdx].title} · ${RAIN_DUAS[activeRainDuaIdx].source}`,
                    'أدعية المطر والغيث',
                    'rain-dua'
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors mr-auto"
              >
                {copiedId === 'rain-dua' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>تم الحفظ</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>حفظ كصورة</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Navigation Grid to Core Modules */}
      <section>
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              أقسام يقين
            </h2>
            <p className="mt-1 text-sm text-[#6B6E68] dark:text-[#9CA5A0]">
              كل ما تحتاجه لعبادتك اليومية في مكان واحد هادئ ومرتّب.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              badgeId: 'listen',
              title: 'استمع للقرآن الكريم',
              desc: 'جميع قراء مصر والسعودية والشيخ محمد عبادة (المصحف كاملاً ١١٤ سورة) بتشغيل صوتي فوري.',
              icon: Radio,
              isNew: checkNew('listen'),
              action: () => onNavigate('listen'),
            },
            {
              badgeId: 'tawasheeh',
              title: 'تواشيح وابتهالات',
              desc: 'ابتهالات وتواشيح كاملة للشيخ نصر الدين طوبار والشيخ سيد النقشبندي مع إمكانية التحميل والاستماع بدون نت.',
              icon: Headphones,
              isNew: true,
              action: () => onNavigate('tawasheeh'),
            },
            {
              badgeId: 'occasions',
              title: 'المناسبات القادمة',
              desc: 'قسم مستقل للمناسبات الإسلامية باليوم والساعة والدقيقة والثانية مع ضبط فرق الرؤية حسب بلدك أو يدوياً.',
              icon: Calendar,
              isNew: checkNew('occasions'),
              action: () => onNavigate('occasions'),
            },
            {
              badgeId: 'sunnah',
              title: 'كتب السنن النبوية (التسعة)',
              desc: 'البخاري، مسلم، أبي داوود، الترمذي، النسائي، ابن ماجه، مالك، أحمد، والدارمي مع إحصائيات وفهرس القراءة.',
              icon: BookOpen,
              isNew: checkNew('sunnah'),
              action: () => onNavigate('sunnah'),
            },
            {
              badgeId: 'nawawi',
              title: 'الأربعين النووية',
              desc: 'نصّ الأحاديث النبوية مع شرحها وترجمة راويها، والاستماع الصوتي وروابط الشرح المرئي في تصميم مريح للقراءة.',
              icon: BookOpen,
              isNew: checkNew('nawawi'),
              action: () => onNavigate('nawawi'),
            },
            {
              badgeId: 'learn',
              title: 'تعلم القرآن الكريم',
              desc: 'خطط تعلم وحفظ القرآن الكريم بتتبع التقدم ومواضيع القرآن الكريم المرتّبة.',
              icon: BookOpen,
              isNew: checkNew('learn'),
              action: () => onNavigate('learn'),
            },
            {
              badgeId: 'tools',
              title: 'أدوات القرآن والمعرفة',
              desc: 'اختبار الحفظ، تعليم القرآن للأطفال، فتاوى وأحكام، إحصائيات القرآن، قواعد التجويد، سجدات التلاوة، ودعاء ختم القرآن.',
              icon: Sparkles,
              isNew: checkNew('tools'),
              action: () => onNavigate('tools'),
            },
            {
              badgeId: 'quran-quiz',
              title: 'اختبر معلوماتك في القرآن الكريم',
              desc: 'اختبار تفاعلي من ٥ إلى ٥٠ سؤالاً متجدداً بمستويات سهل ومتوسط وصعب مع الرقم المرجعي لكل سؤال.',
              icon: Trophy,
              isNew: checkNew('quran-quiz'),
              action: () => onNavigate('quran-quiz'),
            },
            {
              badgeId: 'deceased',
              title: 'الدعاء للمتوفي والصدقة الجارية',
              desc: 'أنشئ بطاقة صدقة جارية للمتوفي مع أدعية وختمة قرآن وصورة اختيارية جاهزة للمشاركة والنشر.',
              icon: Heart,
              isNew: checkNew('deceased'),
              action: () => onNavigate('deceased'),
            },
            {
              badgeId: 'widget',
              title: 'ويدجت يقين للشاشة',
              desc: 'معاينة ويدجت آيات وأدعية وأذكار متجددة مع إمكانية تثبيت ويدجت مصغّر عائم وطريقة إضافته للشاشة الرئيسية.',
              icon: Star,
              isNew: checkNew('widget'),
              action: () => onNavigate('widget'),
            },
            {
              badgeId: 'settings',
              title: 'الإعدادات والتنبيهات',
              desc: 'تفعيل صوت الأذان واختيار المؤذن، تذكير «صلِّ على محمد ﷺ»، الاستغفار، النفحات القرآنية كل ٥ ساعات، والتحديثات.',
              icon: Settings,
              isNew: checkNew('settings'),
              action: onOpenSettings,
            },
            {
              title: 'اسأل يقين',
              desc: 'محادثة مفتوحة ومتواصلة في القرآن والعبادات والأذكار والسيرة مع حفظ سجل المحادثة تلقائياً.',
              icon: Sparkles,
              action: () => onNavigate('ask-ai'),
            },
            {
              title: 'مساجد قريبة منك',
              desc: 'خريطة تفاعلية تعرض أقرب المساجد إلى موقعك الحالي أو مدينتك مع المسافة وروابط الاتجاهات المباشرة.',
              icon: MapPin,
              action: () => onNavigate('mosques'),
            },
            {
              title: 'راديو القرآن الكريم',
              desc: 'بث مباشر متواصل لإذاعة القرآن الكريم من القاهرة (مصر) ومن المملكة العربية السعودية.',
              icon: Radio,
              action: () => onNavigate('radio'),
            },
            {
              title: 'المسبحة الإلكترونية',
              desc: 'سبّح بهدوء مع حلقة تقدم تفاعلية واهتزاز لطيف وحفظ إجمالي أذكارك اليومية والكليّة تلقائياً.',
              icon: CircleDot,
              action: () => onNavigate('tasbih'),
            },
            {
              title: 'مسابقة رمضان اليومية',
              desc: 'سؤال جديد كل يوم في القرآن والسيرة وأحكام الصيام مع الشرح العلمي وحفظ نقاطك.',
              icon: Award,
              action: () => onNavigate('ramadan-quiz'),
            },
            {
              title: 'تعليم الصلاة والطهارة الشامل',
              desc: 'ألفاظ الأذان والإقامة وردّ السامع والدعاء المأثور بعد الأذان مكتوبةً، ضمن دليل الصلاة والطهارة الكامل.',
              icon: Compass,
              action: () => onNavigate('prayer-guide', { prayerGuideTab: 'adhan' }),
            },
            {
              title: 'تحدي الختمة القرآنية',
              desc: 'خطتك اليومية للختمة مع شارات الإنجاز وتنبيه الورد الفائت وإمكانية مشاركة تقدمك.',
              icon: Trophy,
              action: () => onNavigate('khatmah'),
            },
            {
              title: 'صفة الصلاة والوضوء خطوة بخطوة',
              desc: 'صفة الصلاة خطوة بخطوة، الصلوات الخمس وأوقات النهي، الوضوء والتيمم والغسل والمسح على الخفين، المسافر والمريض، الجماعة والمسبوق، التوبة، الجنازة، العيدين، الوتر، الاستخارة، الكسوف، الاستسقاء.',
              icon: Compass,
              action: () => onNavigate('prayer-guide', { prayerGuideTab: 'steps' }),
            },
            {
              title: 'بوصلة القبلة الدقيقة',
              desc: 'حدد اتجاه الكعبة المشرفة فلكياً بدون إنترنت مع حساب المسافة والزاوية ودعم حساس بوصلة الهاتف وGPS.',
              icon: Compass,
              action: () => onNavigate('prayer-guide', { prayerGuideTab: 'qibla' }),
            },
            {
              title: 'متابعة الصلوات اليومية',
              desc: 'سجّل صلواتك الخمس يومياً (جماعة، في وقتها، أو قضاء) وتابع نسبة التزامك خلال آخر ٧ أيام.',
              icon: CalendarCheck2,
              action: () => onNavigate('habits', { habitsTab: 'prayers' }),
            },
            {
              title: 'حاسبة الزكاة الشرعية',
              desc: 'احسب نصاب الزكاة ومقدارها (٢٫٥٪) للنقود والذهب (٢٤/٢١/١٨) والفضة وعروض التجارة بعد خصم الديون.',
              icon: Calculator,
              action: () => onNavigate('habits', { habitsTab: 'zakat' }),
            },
            {
              title: 'المصحف والصوتيات',
              desc: 'المصحف الشريف كاملاً (١١٤ سورة · ٣٠ جزءاً · ٦٠٤ صفحات) بخط عثماني، مع تلاوات مئات القراء وصوت مباشر لكل آية.',
              icon: BookOpen,
              action: () => onNavigate('mushaf'),
            },
            {
              title: 'أسماء الله الحسنى',
              desc: 'الأسماء التسعة والتسعون مشكولةً مع بيان معانيها وإمكانية البحث السريع وتصميم بطاقة لأي اسم.',
              icon: Star,
              action: () => onNavigate('hadith-adhkar', { hadithTab: 'asma' }),
            },
            {
              title: 'صحيح البخاري ومسلم',
              desc: 'أحاديث صحيحة مختارة ومبوّبة مع مفضلة وبحث، وإمكانية جلب أي حديث برقمِه وحفظه دون إنترنت.',
              icon: BookOpen,
              action: () => onNavigate('hadith-adhkar', { hadithTab: 'hadith' }),
            },
            {
              title: 'حصن المسلم والأذكار والأدعية',
              desc: 'أذكار الصباح والمساء وبعد الصلاة والنوم بعدّاد تفاعلي، حصن المسلم مبوباً، الأدعية الجامعة، والمسبحة.',
              icon: HeartHandshake,
              action: () => onNavigate('hadith-adhkar', { hadithTab: 'adhkar' }),
            },
            {
              title: 'الرقية الشرعية الشاملة',
              desc: 'ضوابط الرقية الشرعية وآياتها مع فتح مباشر في المصحف، والأدعية النبوية الصحيحة بعدّاد تكرار تفاعلي.',
              icon: Star,
              action: () => onNavigate('hadith-adhkar', { hadithTab: 'ruqyah' }),
            },
            {
              title: 'دفتر الدعاء والمحاسبة اليومية',
              desc: 'احفظ أدعيتك الخاصة مع أرشيف «استُجيب بفضل الله»، ونِعَمك وخواطر التدبر بخصوصية تامة على جهازك.',
              icon: Heart,
              action: () => onNavigate('habits', { habitsTab: 'journal' }),
            },
            {
              title: 'العمرة والطواف التفاعلي',
              desc: 'دليل مناسك العمرة خطوة بخطوة مع عدّاد الأشواط السبعة للطواف والسعي وأذكار كل شوط.',
              icon: Compass,
              action: () => onNavigate('prayer-guide', { prayerGuideTab: 'umrah' }),
            },
            {
              title: 'غرفة السكينة والذكر',
              desc: 'جلسات تنفّس هادئ مع الذكر ومؤقت ومزج أصوات المطر والنسيم والأمواج دون إنترنت.',
              icon: Wind,
              action: onOpenSerenity,
            },
            {
              title: 'عاداتي ويوم الجمعة',
              desc: 'تذكير الصدقة، متابعة شرب الماء، مواعيد الأدوية التي تكتبها بنفسك، عاداتك المخصصة، وقائمة عبادات يوم الجمعة.',
              icon: HeartHandshake,
              action: () => onNavigate('habits', { habitsTab: 'habits' }),
            },
            {
              title: 'التقويم الهجري والمناسبات',
              desc: 'تقويم هجري وميلادي مزدوج يتحدث تلقائياً مع أيام الصيام المستحبة والمناسبات الدينية والعد التنازلي لها.',
              icon: Calendar,
              action: () => onNavigate('calendar', { calendarTab: 'calendar' }),
            },
            {
              title: 'الأئمة الأربعة وكتبهم',
              desc: 'سير ومناقب الأئمة الأربعة: أبو حنيفة، مالك، الشافعي، وأحمد بن حنبل، مع قائمة كتب ومؤلفات كل إمام.',
              icon: BookOpen,
              action: () => onNavigate('calendar', { calendarTab: 'imams' }),
            },
            {
              title: 'العشرة المبشرون بالجنة',
              desc: 'قسم مستقل لسير ومناقب ومواقف العشرة المبشرين بالجنة رضي الله عنهم مع حديث البشارة.',
              icon: BookOpen,
              action: () => onNavigate('calendar', { calendarTab: 'ten-promised' }),
            },
            {
              title: 'القصص الدينية الكاملة',
              desc: 'قصص الأنبياء، قصص القرآن، السيرة والصحابة، وعِبر نبوية كاملة مع الدروس المستفادة وتتبع القراءة.',
              icon: BookOpen,
              action: () => onNavigate('stories'),
            },
            {
              title: 'صانع البطاقات والفيديو',
              desc: 'أنشئ وحمّل صورة دينية أو مقطع فيديو متحركاً بآية قرآنية أو دعاء بخلفية وزخارف وخطوط أنيقة.',
              icon: Palette,
              action: () => onNavigate('cards'),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => {
                  if ('badgeId' in item && typeof item.badgeId === 'string') {
                    onMarkBadgeSeen?.(item.badgeId);
                  }
                  item.action();
                }}
                className="group text-right rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 hover:border-[#14533C]/40 dark:hover:border-[#5DC69F]/40 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    {'isNew' in item && item.isNew && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#D4B46E] text-[#111A16] tracking-wide">
                        NEW جديد
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9] group-hover:text-[#14533C] dark:group-hover:text-[#66C7A3] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#14533C] dark:text-[#66C7A3]">
                  <span>استعراض القسم</span>
                  <ChevronLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
