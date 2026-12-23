import { useMemo, useState } from 'react';
import { CalendarDays, Globe, SlidersHorizontal, Sparkles, Wifi, WifiOff } from 'lucide-react';
import { getUpcomingOccasions } from '../utils/hijriCalendar';
import { toArabicIndic } from '../data/quranData';
import { useOnlineStatus } from '../hooks/usePWAInstall';

const COUNTRY_SIGHTING_OFFSETS: { id: string; label: string; offset: number; note: string }[] = [
  { id: 'auto-sa', label: 'السعودية (أم القرى)', offset: 0, note: 'التقويم الرسمي المعتمد — الافتراضي' },
  { id: 'eg', label: 'مصر (دار الإفتاء)', offset: 0, note: 'يتبع الرؤية الشرعية المحلية' },
  { id: 'ae', label: 'الإمارات / قطر / الكويت / البحرين', offset: 0, note: 'متوافق غالباً مع الرؤية الخليجية' },
  { id: 'jo', label: 'الأردن / فلسطين / لبنان / سوريا', offset: 0, note: 'يتبع لجان الهلال المحلية' },
  { id: 'ma', label: 'المغرب / موريتانيا', offset: -1, note: 'غالباً بفارق يوم عن الشرق الأوسط' },
  { id: 'dz', label: 'الجزائر / تونس / ليبيا', offset: 0, note: 'يتبع الرؤية الشرعية الرسمية' },
  { id: 'intl', label: 'أوروبا / أمريكا (تقويم فلكي)', offset: 0, note: 'اضبط يدوياً إذا أعلنت لجنتك المحلية فارقاً' },
];

function splitCountdown(targetMs: number, nowMs: number) {
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  return { days, hours, minutes, seconds };
}

interface UpcomingOccasionsViewProps {
  now: Date;
  hijriOffset: number;
  onChangeHijriOffset: (offset: number) => void;
}

export function UpcomingOccasionsView({
  now,
  hijriOffset,
  onChangeHijriOffset,
}: UpcomingOccasionsViewProps) {
  const isOnline = useOnlineStatus();
  const [selectedCountryId, setSelectedCountryId] = useState<string>(() => {
    try {
      return localStorage.getItem('yaqeen_sighting_country') || 'auto-sa';
    } catch {
      return 'auto-sa';
    }
  });

  const handleSelectCountry = (id: string) => {
    setSelectedCountryId(id);
    try {
      localStorage.setItem('yaqeen_sighting_country', id);
    } catch {
      // ignore
    }
    const found = COUNTRY_SIGHTING_OFFSETS.find((c) => c.id === id);
    if (found) onChangeHijriOffset(found.offset);
  };

  // Recalculate list once per day/offset change; live seconds tick cheaply using `now`
  const dateStamp = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${hijriOffset}`;
  const occasions = useMemo(
    () => getUpcomingOccasions(now, hijriOffset),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateStamp]
  );

  const nowMs = now.getTime();
  const nearest = occasions[0];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#D4B46E] text-[#111A16] mb-2">
            NEW جديد
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
            <CalendarDays className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
            <span>المناسبات القادمة</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            المناسبات الإسلامية المباركة فقط مع عدّاد تنازلي مباشر باليوم والساعة والدقيقة والثانية.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 self-start">
          {isOnline ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-[#14533C] dark:text-[#66C7A3]" />
              <span>متصل · محدّث تلقائياً</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-[#9A7B3E]" />
              <span>يعمل بدون إنترنت</span>
            </>
          )}
        </span>
      </div>

      {/* Top Stylish Sighting Difference Control Panel */}
      <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#C9B382]/45 p-5 sm:p-6 shadow-sm space-y-4">
        {/* 1) Automatic country-based sighting adjustment */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              <Globe className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3]" />
              <span>ضبط فرق الرؤية الشرعية حسب بلدك</span>
            </div>
            <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
              يتحدث التاريخ تلقائياً عند الاتصال بالإنترنت ويعمل أيضاً بدونه في كل الأوقات.
            </p>
          </div>
          <select
            value={selectedCountryId}
            onChange={(e) => handleSelectCountry(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0B1210] border border-[#181A18]/15 dark:border-white/15 text-xs sm:text-sm font-medium min-w-[240px]"
          >
            {COUNTRY_SIGHTING_OFFSETS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {/* 2) Manual -1 / default 0 / +1 day adjustment right below */}
        <div className="pt-4 border-t border-[#181A18]/8 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#4F534E] dark:text-[#C5CBC6]">
            <SlidersHorizontal className="w-4 h-4 text-[#9A7B3E] dark:text-[#E2C27A]" />
            <span>تعديل يدوي لفرق الرؤية (الافتراضي: ٠)</span>
          </div>
          <div className="inline-flex items-center gap-2 bg-[#F8F6F1] dark:bg-[#0B1210] p-1 rounded-2xl border border-[#181A18]/10 dark:border-white/10 self-start sm:self-auto">
            {[
              { val: -1, label: '− يوم' },
              { val: 0, label: 'افتراضي (٠)' },
              { val: 1, label: '+ يوم' },
            ].map((opt) => {
              const active = hijriOffset === opt.val;
              return (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeHijriOffset(opt.val)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#14533C] text-white shadow-sm'
                      : 'text-[#5E625D] dark:text-[#A5AEA8] hover:text-[#181A18] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Nearest Occasion Featured Live Countdown Banner */}
      {nearest && (() => {
        const cd = splitCountdown(nearest.gregorianDate.getTime(), nowMs);
        return (
          <section className="rounded-3xl bg-gradient-to-l from-[#0B2D21] via-[#14533C] to-[#1D6B4F] text-white p-6 sm:p-8 border border-[#E2C27A]/40 shadow-lg space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F6DF9F]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>أقرب مناسبة إسلامية قادمة</span>
              </span>
              <span className="text-xs text-white/80">
                {nearest.hijriLabel} ·{' '}
                {nearest.gregorianDate.toLocaleDateString('ar-EG', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </div>

            <div>
              <h2 className="text-2xl sm:text-4xl font-bold">{nearest.title}</h2>
              <p className="mt-2 text-xs sm:text-sm text-white/85 max-w-2xl leading-relaxed">
                {nearest.description}
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2.5 sm:gap-4 max-w-xl">
              {[
                { label: 'يوم', val: cd.days },
                { label: 'ساعة', val: cd.hours },
                { label: 'دقيقة', val: cd.minutes },
                { label: 'ثانية', val: cd.seconds },
              ].map((u) => (
                <div
                  key={u.label}
                  className="rounded-2xl bg-black/25 border border-white/15 py-3 px-2 text-center backdrop-blur-sm"
                >
                  <div className="text-2xl sm:text-3xl font-bold tabular-nums text-[#F6DF9F]">
                    {u.val < 10 ? `٠${toArabicIndic(u.val)}` : toArabicIndic(u.val)}
                  </div>
                  <div className="text-[11px] text-white/80 mt-0.5">{u.label}</div>
                </div>
              ))}
            </div>
          </section>
        );
      })()}

      {/* All Upcoming Islamic Occasions Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {occasions.map((occ) => {
          const cd = splitCountdown(occ.gregorianDate.getTime(), nowMs);
          return (
            <article
              key={occ.id}
              className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-[#181A18] dark:text-[#F2EFE9]">
                      {occ.title}
                    </h3>
                    <p className="text-xs text-[#9A7B3E] dark:text-[#E2C27A] font-medium mt-0.5">
                      {occ.hijriLabel}
                    </p>
                  </div>
                  <span className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] bg-[#F8F6F1] dark:bg-[#0B1210] px-2.5 py-1 rounded-lg shrink-0">
                    {occ.gregorianDate.toLocaleDateString('ar-EG', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
                  {occ.description}
                </p>
                {occ.sunnahAction && (
                  <p className="text-[11px] text-[#14533C] dark:text-[#84D4B5] bg-[#14533C]/6 dark:bg-[#1E5C46]/20 rounded-xl px-3 py-2 leading-relaxed">
                    <strong>السنة المستحبة:</strong> {occ.sunnahAction}
                  </p>
                )}
              </div>

              {/* Exact D : H : M : S Countdown */}
              <div className="grid grid-cols-4 gap-2 pt-3 border-t border-[#181A18]/8 dark:border-white/8 text-center">
                {[
                  { label: 'يوم', val: cd.days },
                  { label: 'ساعة', val: cd.hours },
                  { label: 'دقيقة', val: cd.minutes },
                  { label: 'ثانية', val: cd.seconds },
                ].map((u) => (
                  <div
                    key={u.label}
                    className="rounded-xl bg-[#F8F6F1] dark:bg-[#0B1210] py-2 px-1"
                  >
                    <div className="text-sm sm:text-base font-bold tabular-nums text-[#14533C] dark:text-[#66C7A3]">
                      {u.val < 10 ? `٠${toArabicIndic(u.val)}` : toArabicIndic(u.val)}
                    </div>
                    <div className="text-[10px] text-[#6B6E68] dark:text-[#9CA5A0]">{u.label}</div>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
