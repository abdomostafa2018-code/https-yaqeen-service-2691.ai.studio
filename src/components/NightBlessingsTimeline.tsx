import { Moon, Sun, Sparkles, Clock } from 'lucide-react';
import type { DailyPrayerTimes } from '../types';
import { formatTimeAr } from '../utils/prayerTimes';
import { toArabicIndic } from '../data/quranData';

interface NightBlessingsTimelineProps {
  now: Date;
  todayTimes: DailyPrayerTimes;
}

export function NightBlessingsTimeline({ now, todayTimes }: NightBlessingsTimelineProps) {
  const nowMs = now.getTime();
  const isFriday = now.getDay() === 5;

  // Determine the active Maghrib -> Fajr night window
  const maghribMs = todayTimes.maghrib.getTime();
  const fajrMs = todayTimes.fajr.getTime();
  const inEarlyMorningNight = nowMs < fajrMs;

  // Use today's sunset -> tomorrow's sunrise approximation, or shifted -24h if before Fajr
  const nightStartMs = inEarlyMorningNight ? maghribMs - 24 * 3600 * 1000 : maghribMs;
  const nightEndMs = inEarlyMorningNight ? fajrMs : fajrMs + 24 * 3600 * 1000;
  const nightDurationMs = Math.max(1, nightEndMs - nightStartMs);

  const midnightMs = nightStartMs + nightDurationMs * 0.5;
  const lastThirdMs = nightStartMs + nightDurationMs * (2 / 3);
  const saharMs = Math.max(lastThirdMs, nightEndMs - 45 * 60 * 1000);

  const isNightNow = nowMs >= nightStartMs && nowMs <= nightEndMs;
  const nightProgressPct = isNightNow
    ? Math.max(0, Math.min(100, ((nowMs - nightStartMs) / nightDurationMs) * 100))
    : 0;

  const duhaStart = new Date(todayTimes.sunrise.getTime() + 18 * 60 * 1000);
  const duhaEnd = new Date(todayTimes.dhuhr.getTime() - 12 * 60 * 1000);
  const fridayHourStart = new Date(todayTimes.maghrib.getTime() - 60 * 60 * 1000);

  const activeStage = !isNightNow
    ? nowMs >= duhaStart.getTime() && nowMs <= duhaEnd.getTime()
      ? 'duha'
      : isFriday && nowMs >= fridayHourStart.getTime() && nowMs < maghribMs
      ? 'friday'
      : 'day'
    : nowMs >= saharMs
    ? 'sahar'
    : nowMs >= lastThirdMs
    ? 'lastThird'
    : nowMs >= midnightMs
    ? 'afterMidnight'
    : 'firstHalf';

  const nightHours = Math.floor(nightDurationMs / 3600000);
  const nightMins = Math.floor((nightDurationMs % 3600000) / 60000);

  const cards = [
    {
      id: 'duha',
      label: 'صلاة الضحى',
      time: `${formatTimeAr(duhaStart)} – ${formatTimeAr(duhaEnd)}`,
      hint: 'صلاة الأوابين',
      icon: Sun,
      active: activeStage === 'duha',
    },
    {
      id: 'midnight',
      label: 'منتصف الليل الشرعي',
      time: formatTimeAr(new Date(midnightMs)),
      hint: 'نهاية وقت العشاء المختار',
      icon: Moon,
      active: activeStage === 'afterMidnight',
    },
    {
      id: 'lastThird',
      label: 'الثلث الأخير من الليل',
      time: formatTimeAr(new Date(lastThirdMs)),
      hint: 'أشرف أوقات القيام والدعاء',
      icon: Sparkles,
      active: activeStage === 'lastThird',
    },
    {
      id: 'sahar',
      label: 'وقت السَّحَر',
      time: `${formatTimeAr(new Date(saharMs))} – ${formatTimeAr(new Date(nightEndMs))}`,
      hint: 'الاستغفار بالأسحار والسحور',
      icon: Clock,
      active: activeStage === 'sahar',
    },
  ];

  return (
    <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            ميقات البركة وأوقات الليل
          </h2>
          <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
            حساب فلكي دقيق من المغرب حتى الفجر (طول الليل: {toArabicIndic(nightHours)} س و{toArabicIndic(nightMins)} د)
          </p>
        </div>
        {isFriday && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 text-[#8C6C2F] dark:text-[#E2C27A] self-start sm:self-auto">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ساعة الإجابة اليوم: {formatTimeAr(fridayHourStart)} – {formatTimeAr(todayTimes.maghrib)}</span>
          </span>
        )}
      </div>

      {/* Night Visual Bar with Clear Current Time Arrow */}
      <div className="space-y-2 pt-5">
        <div className="relative h-4 w-full rounded-full overflow-visible flex bg-[#ECE8E0] dark:bg-white/10">
          <div className="h-full w-1/2 rounded-r-full bg-[#254E40]/35 dark:bg-[#2F6A55]/45" title="النصف الأول من الليل" />
          <div className="h-full w-1/6 bg-[#254E40]/60 dark:bg-[#3A8469]/65" title="بعد منتصف الليل" />
          <div className="h-full w-1/3 rounded-l-full bg-[#14533C] dark:bg-[#5DC69F]/85" title="الثلث الأخير من الليل" />
          <div
            className="absolute -top-7 flex flex-col items-center pointer-events-none transition-all duration-500 z-10"
            style={{
              right: isNightNow
                ? `calc(${Math.max(4, Math.min(96, nightProgressPct))}% - 20px)`
                : 'calc(4% - 20px)',
            }}
            title={isNightNow ? 'موقع الوقت الآن' : 'نقطة البداية عند أذان المغرب'}
          >
            <span className="px-2 py-0.5 rounded bg-[#D4B46E] text-[#171207] text-[10px] font-bold leading-none shadow-md whitespace-nowrap">
              {isNightNow ? 'الآن' : 'المغرب'}
            </span>
            <span
              className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[9px] border-l-transparent border-r-transparent border-t-[#D4B46E] drop-shadow"
              aria-hidden="true"
            />
            <span className={`w-1.5 h-5 rounded-full shadow ring-2 ring-white dark:ring-[#0B110F] ${isNightNow ? 'bg-[#D4B46E]' : 'bg-[#D4B46E]/80'}`} />
          </div>
          {!isNightNow && (
            <div className="absolute -top-6 left-1 text-[10px] font-medium text-[#9A7B3E] dark:text-[#E2C27A] pointer-events-none">
              يتحرّك السهم تلقائياً بعد المغرب ({formatTimeAr(new Date(nightStartMs))})
            </div>
          )}
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] tabular-nums pt-1">
          <span>المغرب {formatTimeAr(new Date(nightStartMs))}</span>
          <span className="hidden sm:inline">منتصف الليل {formatTimeAr(new Date(midnightMs))}</span>
          <span className="text-[#14533C] dark:text-[#66C7A3] font-semibold">
            الثلث الأخير {formatTimeAr(new Date(lastThirdMs))}
          </span>
          <span>الفجر {formatTimeAr(new Date(nightEndMs))}</span>
        </div>
      </div>

      {/* 4 Key Blessed Windows */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className={`rounded-xl p-3.5 border transition-colors ${
                item.active
                  ? 'bg-[#14533C] text-white border-[#14533C] dark:bg-[#1E5C46]'
                  : 'bg-[#F8F6F1]/75 dark:bg-[#0D1412]/75 border-[#181A18]/8 dark:border-white/8'
              }`}
            >
              <div className={`flex items-center justify-between text-[11px] ${item.active ? 'text-white/85' : 'text-[#6B6E68] dark:text-[#9CA5A0]'}`}>
                <span>{item.label}</span>
                <Icon className="w-3.5 h-3.5 shrink-0" />
              </div>
              <div className="mt-1.5 text-sm font-semibold tabular-nums">
                {item.time}
              </div>
              <p className={`mt-1 text-[11px] ${item.active ? 'text-white/80' : 'text-[#7C7F79] dark:text-[#8E9691]'}`}>
                {item.active ? '● الوقت الحالي' : item.hint}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
