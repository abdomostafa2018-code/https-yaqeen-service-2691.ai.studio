import { useMemo, useState } from 'react';
import {
  Sun,
  Moon,
  Sunrise,
  Sunset,
  Sparkles,
  ChevronLeft,
  Clock,
} from 'lucide-react';
import type {
  AppRoute,
  CalendarSubTab,
  DailyPrayerTimes,
  HadithSubTab,
  HabitsSubTab,
  HijriDate,
  PrayerGuideSubTab,
} from '../types';
import { formatGregorianAr, formatHijriAr } from '../utils/hijriCalendar';
import { toArabicIndic } from '../data/quranData';

export type DayMood = 'auto' | 'dawn' | 'day' | 'evening' | 'night';

interface TimeOfDayHorizonBannerProps {
  now: Date;
  hijriToday: HijriDate;
  todayTimes: DailyPrayerTimes;
  cityName: string;
  onNavigate: (
    route: AppRoute,
    options?: {
      prayerGuideTab?: PrayerGuideSubTab;
      habitsTab?: HabitsSubTab;
      calendarTab?: CalendarSubTab;
      hadithTab?: HadithSubTab;
      surahNumber?: number;
    }
  ) => void;
}

interface MoodTheme {
  id: Exclude<DayMood, 'auto'>;
  label: string;
  greeting: string;
  subtitle: string;
  bgColor: string;
  bgGradient: string;
  textMain: string;
  textSub: string;
  chipBg: string;
  accentText: string;
  horizonFill: string;
  orbColor: string;
  ctaLabel: string;
  ctaBg: string;
  showStars: boolean;
  isNight: boolean;
  icon: typeof Sun;
}

const MOOD_THEMES: Record<Exclude<DayMood, 'auto'>, MoodTheme> = {
  dawn: {
    id: 'dawn',
    label: 'الفجر',
    greeting: 'فجرٌ مبارك يشعّ نوراً وطمأنينة',
    subtitle: 'قال ﷺ: «ركعتا الفجر خيرٌ من الدنيا وما فيها» — اغتنم أذكار الصباح وتلاوة الفجر.',
    bgColor: '#1F3342',
    bgGradient: 'linear-gradient(270deg, #162636 0%, #2E4858 56%, #7C4F44 100%)',
    textMain: 'text-[#FFFFFF]',
    textSub: 'text-[#F5EFE6]',
    chipBg: 'bg-black/28 border-white/25 text-white',
    accentText: 'text-[#FFE2B3]',
    horizonFill: '#101B24',
    orbColor: '#FDE1A9',
    ctaLabel: 'أذكار الصباح',
    ctaBg: 'bg-white text-[#172834] hover:bg-[#F7F3EC]',
    showStars: true,
    isNight: false,
    icon: Sunrise,
  },
  day: {
    id: 'day',
    label: 'النهار',
    greeting: 'نهارٌ عامر بالخير والبركة واليقين',
    subtitle: 'حافظ على صلواتك في وقتها، واجعل لسانك رطباً بذكر الله بين مشاغل يومك.',
    bgColor: '#14533C',
    bgGradient: 'linear-gradient(270deg, #0E3E2E 0%, #165B44 55%, #2D6F57 100%)',
    textMain: 'text-[#FFFFFF]',
    textSub: 'text-[#EEF6F2]',
    chipBg: 'bg-black/26 border-white/25 text-white',
    accentText: 'text-[#FFEBB8]',
    horizonFill: '#0A2E22',
    orbColor: '#FFF0B8',
    ctaLabel: 'أذكار اليوم والمصحف',
    ctaBg: 'bg-white text-[#114633] hover:bg-[#F5F9F7]',
    showStars: false,
    isNight: false,
    icon: Sun,
  },
  evening: {
    id: 'evening',
    label: 'المساء',
    greeting: 'مساءٌ هادئ تحفّه السكينة والرحمة',
    subtitle: 'وقت أذكار المساء والتفكر في نِعم اليوم؛ هدّئ قلبك واستقبل الليل بالذكر.',
    bgColor: '#3A2835',
    bgGradient: 'linear-gradient(270deg, #1E1B2F 0%, #58313A 55%, #8C4E37 100%)',
    textMain: 'text-[#FFFFFF]',
    textSub: 'text-[#F8EDE4]',
    chipBg: 'bg-black/28 border-white/25 text-white',
    accentText: 'text-[#FFDBA3]',
    horizonFill: '#151322',
    orbColor: '#FFD18A',
    ctaLabel: 'أذكار المساء',
    ctaBg: 'bg-white text-[#4A292C] hover:bg-[#FAF4F0]',
    showStars: true,
    isNight: false,
    icon: Sunset,
  },
  night: {
    id: 'night',
    label: 'الليل',
    greeting: 'ليلةٌ ساكنة يملؤها الأُنس والقرب من الله',
    subtitle: 'اختم يومك بسورة الملك وأذكار النوم وصلاة الوتر، فإن للهِ نفحات في سكون الليل.',
    bgColor: '#0C1E23',
    bgGradient: 'linear-gradient(270deg, #07111A 0%, #0E2328 55%, #163C34 100%)',
    textMain: 'text-[#FFFFFF]',
    textSub: 'text-[#DCE6E2]',
    chipBg: 'bg-black/30 border-white/22 text-white',
    accentText: 'text-[#F0D38E]',
    horizonFill: '#050C10',
    orbColor: '#F3E3B3',
    ctaLabel: 'سورة الملك',
    ctaBg: 'bg-[#E5C57B] text-[#0B1819] hover:bg-[#efd28d]',
    showStars: true,
    isNight: true,
    icon: Moon,
  },
};

function getMoonPhaseLabel(hijriDay: number): string {
  if (hijriDay <= 2 || hijriDay >= 29) return 'هلال وليد';
  if (hijriDay <= 6) return 'هلال متزايد';
  if (hijriDay <= 9) return 'تربيع أول';
  if (hijriDay <= 12) return 'أحدب متزايد';
  if (hijriDay <= 15) return 'بدر مكتمل (الأيام البيض)';
  if (hijriDay <= 19) return 'أحدب متناقص';
  if (hijriDay <= 23) return 'تربيع أخير';
  return 'هلال متناقص';
}

function MoonPhaseSvg({ hijriDay }: { hijriDay: number }) {
  // Normalized phase 0 (new) -> 0.5 (full) -> 1 (new)
  const phase = ((hijriDay - 1) % 30) / 29;
  const r = 10;
  const cx = 12;
  const cy = 12;
  const isWaxing = phase <= 0.5;
  const illumination = isWaxing ? phase * 2 : (1 - phase) * 2; // 0..1
  const rx = Math.abs(1 - illumination * 2) * r;
  const sweep = illumination > 0.5 ? (isWaxing ? 1 : 0) : isWaxing ? 0 : 1;

  const d =
    illumination >= 0.96
      ? `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy}`
      : illumination <= 0.04
      ? ''
      : `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${isWaxing ? 1 : 0} ${cx} ${cy + r} A ${rx} ${r} 0 0 ${sweep} ${cx} ${cy - r}`;

  return (
    <svg width="22" height="22" viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
      <circle cx={cx} cy={cy} r={r} fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
      {d && <path d={d} fill="#F4DCA0" />}
    </svg>
  );
}

const STARS = [
  { x: 18, y: 18, r: 1.2, op: 0.7 },
  { x: 54, y: 34, r: 0.9, op: 0.5 },
  { x: 102, y: 14, r: 1.5, op: 0.85 },
  { x: 162, y: 28, r: 1.0, op: 0.55 },
  { x: 224, y: 16, r: 1.1, op: 0.65 },
  { x: 282, y: 36, r: 1.3, op: 0.75 },
  { x: 340, y: 20, r: 0.9, op: 0.45 },
  { x: 405, y: 30, r: 1.4, op: 0.8 },
  { x: 468, y: 15, r: 1.0, op: 0.6 },
  { x: 525, y: 26, r: 1.2, op: 0.72 },
  { x: 590, y: 19, r: 0.85, op: 0.5 },
  { x: 642, y: 33, r: 1.3, op: 0.65 },
];

export function TimeOfDayHorizonBanner({
  now,
  hijriToday,
  todayTimes,
  cityName,
  onNavigate,
}: TimeOfDayHorizonBannerProps) {
  const [moodOverride, setMoodOverride] = useState<DayMood>('auto');

  const nowMs = now.getTime();
  const fajrMs = todayTimes.fajr.getTime();
  const sunriseMs = todayTimes.sunrise.getTime();
  const asrMs = todayTimes.asr.getTime();
  const maghribMs = todayTimes.maghrib.getTime();
  const ishaMs = todayTimes.isha.getTime();
  const lastThirdMs = todayTimes.lastThird.getTime();

  const autoMood: Exclude<DayMood, 'auto'> = useMemo(() => {
    if (nowMs >= fajrMs && nowMs < sunriseMs + 35 * 60 * 1000) return 'dawn';
    if (nowMs >= sunriseMs + 35 * 60 * 1000 && nowMs < asrMs) return 'day';
    if (nowMs >= asrMs && nowMs < ishaMs) return 'evening';
    return 'night';
  }, [nowMs, fajrMs, sunriseMs, asrMs, ishaMs]);

  const activeMoodId = moodOverride === 'auto' ? autoMood : moodOverride;
  const theme = MOOD_THEMES[activeMoodId];
  const PhaseIcon = theme.icon;

  // Dynamic celestial progress (0..1) along the curved horizon arc
  const arcProgress = useMemo(() => {
    if (activeMoodId === 'dawn') return 0.14;
    if (activeMoodId === 'evening') return 0.86;
    if (activeMoodId === 'day') {
      if (moodOverride !== 'auto') return 0.5;
      const ratio = (nowMs - sunriseMs) / Math.max(1, maghribMs - sunriseMs);
      return Math.max(0.08, Math.min(0.92, ratio));
    }
    // night
    if (moodOverride !== 'auto') return 0.52;
    const nightStart = nowMs < fajrMs ? maghribMs - 24 * 3600 * 1000 : maghribMs;
    const nightEnd = nowMs < fajrMs ? fajrMs : fajrMs + 24 * 3600 * 1000;
    const ratio = (nowMs - nightStart) / Math.max(1, nightEnd - nightStart);
    return Math.max(0.1, Math.min(0.9, ratio));
  }, [activeMoodId, moodOverride, nowMs, sunriseMs, maghribMs, fajrMs]);

  // Compute Sun/Moon coordinates along quadratic bezier curve (x: 40..640, y: 120 -> 26 -> 120)
  const orbX = 40 + (600 * arcProgress);
  const t = arcProgress;
  const orbY = (1 - t) * (1 - t) * 116 + 2 * (1 - t) * t * 22 + t * t * 116;

  const isInLastThird = nowMs >= lastThirdMs && nowMs < fajrMs;
  const isFriday = now.getDay() === 5;
  const isWhiteDay = hijriToday.day >= 13 && hijriToday.day <= 15;

  const timeFormatted = `${toArabicIndic(((now.getHours() + 11) % 12) + 1).padStart(
    2,
    '٠'
  )}:${toArabicIndic(now.getMinutes()).padStart(2, '٠')} ${
    now.getHours() >= 12 ? 'م' : 'ص'
  }`;

  const handlePhaseCta = () => {
    if (activeMoodId === 'dawn') onNavigate('hadith-adhkar', { hadithTab: 'adhkar' });
    else if (activeMoodId === 'day') onNavigate('mushaf');
    else if (activeMoodId === 'evening') onNavigate('hadith-adhkar', { hadithTab: 'adhkar' });
    else onNavigate('mushaf', { surahNumber: 67 });
  };

  return (
    <section
      className="relative overflow-hidden rounded-3xl border border-black/15 dark:border-white/15 shadow-lg transition-all duration-700"
      style={{
        backgroundColor: theme.bgColor,
        backgroundImage: theme.bgGradient,
      }}
    >
      {/* Atmospheric Sky Arc + Stars + Silhouette Horizon SVG */}
      <svg
        viewBox="0 0 680 140"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 w-full h-full pointer-events-none select-none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="yaqeenOrbGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={theme.orbColor} stopOpacity="0.65" />
            <stop offset="55%" stopColor={theme.orbColor} stopOpacity="0.18" />
            <stop offset="100%" stopColor={theme.orbColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Stars for dawn / evening / night */}
        {theme.showStars &&
          STARS.map((s, idx) => (
            <circle
              key={idx}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="#FFFFFF"
              opacity={activeMoodId === 'night' ? s.op : s.op * 0.45}
              className={activeMoodId === 'night' && idx % 3 === 0 ? 'animate-pulse' : undefined}
            />
          ))}

        {/* Dashed Astronomical Sun/Moon Arc */}
        <path
          d="M 40 116 Q 340 22 640 116"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />

        {/* Radiant Glow Halo */}
        <circle cx={orbX} cy={orbY} r="36" fill="url(#yaqeenOrbGlow)" />

        {/* Sun or Crescent Moon */}
        {theme.isNight ? (
          <g transform={`translate(${orbX}, ${orbY})`}>
            <circle cx="0" cy="0" r="11" fill={theme.orbColor} />
            <circle cx="4.8" cy="-3.2" r="9.5" fill={activeMoodId === 'night' ? '#0D2125' : '#242238'} />
          </g>
        ) : (
          <circle cx={orbX} cy={orbY} r="10.5" fill={theme.orbColor} />
        )}

        {/* Minimalist Horizon Hills + Subtle Distant Dome Silhouette */}
        <path
          d="M 0 140 L 0 118 Q 110 100 240 116 T 490 112 Q 595 96 680 114 L 680 140 Z"
          fill={theme.horizonFill}
          opacity="0.32"
        />
        <path
          d="M 0 140 L 0 126 Q 160 114 330 125 T 680 124 L 680 140 Z"
          fill={theme.horizonFill}
          opacity="0.48"
        />
      </svg>

      {/* Subtle Scrim Overlay for Effortless Contrast in Every Mode */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(270deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.18) 55%, rgba(0,0,0,0.28) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Banner Foreground Content */}
      <div className="relative z-10 px-5 sm:px-8 py-6 sm:py-8 space-y-5">
        {/* Top Meta Bar: Phase Badge + Live Clock + Mood Switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-medium backdrop-blur-sm ${theme.chipBg}`}
            >
              <PhaseIcon className="w-3.5 h-3.5" />
              <span>
                وقت {theme.label}
                {moodOverride === 'auto' && isInLastThird ? ' · الثلث الأخير' : ''}
              </span>
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border backdrop-blur-sm tabular-nums ${theme.chipBg}`}
            >
              <Clock className="w-3.5 h-3.5 opacity-80" />
              <span>{timeFormatted}</span>
              <span className="opacity-60">·</span>
              <span>{cityName}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border backdrop-blur-sm ${theme.chipBg}`}
            >
              <MoonPhaseSvg hijriDay={hijriToday.day} />
              <span>{getMoonPhaseLabel(hijriToday.day)}</span>
            </span>
          </div>

          {/* Interactive Mood Preview Switcher */}
          <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-black/35 backdrop-blur-md border border-white/20 self-start md:self-auto">
            {(
              [
                { id: 'auto', label: 'تلقائي' },
                { id: 'dawn', label: 'الفجر' },
                { id: 'day', label: 'النهار' },
                { id: 'evening', label: 'المساء' },
                { id: 'night', label: 'الليل' },
              ] as { id: DayMood; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMoodOverride(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                  moodOverride === opt.id
                    ? 'bg-white text-[#143025] shadow-sm'
                    : 'text-white hover:bg-white/15'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Spiritual Greeting & Dual Dates */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pt-1">
          <div className="max-w-2xl space-y-2">
            <h2 className={`font-editorial text-2xl sm:text-4xl font-bold leading-tight drop-shadow-sm ${theme.textMain}`}>
              {isInLastThird && moodOverride === 'auto'
                ? 'أهلاً بسكون الثلث الأخير من الليل'
                : theme.greeting}
            </h2>
            <p className={`text-xs sm:text-sm leading-relaxed drop-shadow-sm ${theme.textSub}`}>
              {theme.subtitle}
            </p>
            <div className={`pt-1 flex flex-wrap items-center gap-2 text-xs sm:text-sm ${theme.textSub}`}>
              <span>{formatGregorianAr(now)}</span>
              <span aria-hidden="true" className="opacity-60">·</span>
              <span className={`font-semibold ${theme.accentText}`}>
                {formatHijriAr(hijriToday)}
              </span>
              {isWhiteDay && (
                <>
                  <span aria-hidden="true" className="opacity-60">·</span>
                  <span className={`inline-flex items-center gap-1 font-medium ${theme.accentText}`}>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>من الأيام البيض</span>
                  </span>
                </>
              )}
              {isFriday && (
                <>
                  <span aria-hidden="true" className="opacity-60">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('habits', { habitsTab: 'friday' })}
                    className={`font-semibold underline underline-offset-4 ${theme.accentText}`}
                  >
                    اليوم جمعة — افتح سنن الجمعة
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handlePhaseCta}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition-colors ${theme.ctaBg}`}
            >
              <span>{theme.ctaLabel}</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
