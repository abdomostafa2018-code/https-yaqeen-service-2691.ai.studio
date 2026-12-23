import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, ChevronLeft, CalendarDays, Sparkles, BookOpen, Star, X } from 'lucide-react';
import type { CalendarSubTab } from '../types';
import {
  GREGORIAN_MONTHS_AR,
  HIJRI_MONTHS,
  buildMonthlyCalendar,
  formatGregorianAr,
  formatHijriAr,
  getNextFastingDays,
  getUpcomingOccasions,
  gregorianToHijri,
} from '../utils/hijriCalendar';
import { FOUR_IMAMS, type ImamBook, type ImamProfile } from '../data/imamsData';
import { TEN_PROMISED_HADITH, TEN_PROMISED_LIST } from '../data/tenPromisedData';

interface CalendarImamsViewProps {
  now: Date;
  hijriOffset: number;
  onChangeHijriOffset: (offset: number) => void;
  activeTab: CalendarSubTab;
  onChangeTab: (tab: CalendarSubTab) => void;
  onOpenOccasions?: () => void;
}

const WEEKDAY_HEADERS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

export function CalendarImamsView({
  now,
  hijriOffset,
  onChangeHijriOffset,
  activeTab,
  onChangeTab,
  onOpenOccasions,
}: CalendarImamsViewProps) {
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<Date>(now);
  const [readerBook, setReaderBook] = useState<{ imam: ImamProfile; book: ImamBook } | null>(null);

  useEffect(() => {
    if (!readerBook) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [readerBook]);

  const cells = buildMonthlyCalendar(viewYear, viewMonth, now, hijriOffset);
  const selectedHijri = gregorianToHijri(selectedDate, hijriOffset);
  const occasions = getUpcomingOccasions(now, hijriOffset);
  const fastingDays = getNextFastingDays(now, hijriOffset);

  // Representative hijri months spanned by this Gregorian month
  const firstHijri = gregorianToHijri(new Date(viewYear, viewMonth, 1), hijriOffset);
  const lastHijri = gregorianToHijri(new Date(viewYear, viewMonth + 1, 0), hijriOffset);
  const hijriSpanLabel =
    firstHijri.month === lastHijri.month
      ? `${firstHijri.monthName} ${firstHijri.year} هـ`
      : `${firstHijri.monthName} — ${lastHijri.monthName} ${lastHijri.year} هـ`;

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const occasionTypeLabel = {
    eid: 'عيد إسلامي',
    fasting: 'يوم صيام مستحب',
    season: 'موسم طاعات',
    virtue: 'مناسبة مباركة',
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            التقويم والمناسبات والأئمة الأربعة
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            تقويم هجري وميلادي مزدوج ومناسبات وأوقات صيام تتحدث تلقائياً بدون إنترنت.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-[#EDE9E0] dark:bg-white/10 self-start sm:self-auto flex-wrap">
          {([
            { id: 'calendar', label: 'التقويم المزدوج', icon: CalendarDays },
            { id: 'occasions', label: 'المناسبات والصيام', icon: Sparkles },
            { id: 'imams', label: 'الأئمة الأربعة وكتبهم', icon: BookOpen },
            { id: 'ten-promised', label: 'العشرة المبشرون بالجنة', icon: Star },
          ] as { id: CalendarSubTab; label: string; icon: typeof CalendarDays }[]).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                    : 'text-[#575A55] dark:text-[#B4B9B3] hover:text-[#181A18] dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual Hijri / Gregorian Calendar */}
      {activeTab === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 sm:p-6">
            {/* Month Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  {GREGORIAN_MONTHS_AR[viewMonth]} {viewYear}
                </h2>
                <p className="text-xs text-[#14533C] dark:text-[#66C7A3] mt-0.5">{hijriSpanLabel}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setViewYear(now.getFullYear());
                    setViewMonth(now.getMonth());
                    setSelectedDate(now);
                  }}
                  className="text-xs font-medium px-3 py-2 rounded-lg border border-[#181A18]/12 dark:border-white/12 hover:bg-[#F4F1EA] dark:hover:bg-white/5 transition-colors"
                >
                  اليوم
                </button>
                <button
                  type="button"
                  onClick={goPrevMonth}
                  className="w-9 h-9 rounded-lg border border-[#181A18]/12 dark:border-white/12 flex items-center justify-center hover:bg-[#F4F1EA] dark:hover:bg-white/5 transition-colors"
                  aria-label="الشهر السابق"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goNextMonth}
                  className="w-9 h-9 rounded-lg border border-[#181A18]/12 dark:border-white/12 flex items-center justify-center hover:bg-[#F4F1EA] dark:hover:bg-white/5 transition-colors"
                  aria-label="الشهر التالي"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-[#6B6E68] dark:text-[#9CA5A0] mb-2">
              {WEEKDAY_HEADERS.map((w) => (
                <div key={w} className={`py-2 ${w === 'الجمعة' ? 'text-[#14533C] dark:text-[#66C7A3]' : ''}`}>
                  {w}
                </div>
              ))}
            </div>

            {/* 42-Cell Dual Calendar Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {cells.map((cell, idx) => {
                const isSelected =
                  cell.date.toDateString() === selectedDate.toDateString();
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedDate(cell.date)}
                    className={`relative rounded-xl p-1.5 sm:p-2.5 min-h-[62px] sm:min-h-[76px] border text-right flex flex-col justify-between transition-colors ${
                      cell.isToday
                        ? 'bg-[#14533C] text-white border-[#14533C]'
                        : isSelected
                        ? 'bg-[#14533C]/10 border-[#14533C]/50 dark:bg-[#5DC69F]/15 dark:border-[#5DC69F]/50'
                        : cell.occasionTitle
                        ? 'bg-[#9A7B3E]/10 border-[#9A7B3E]/35 dark:bg-[#D4B46E]/10'
                        : cell.inCurrentMonth
                        ? 'bg-[#F8F6F1]/55 dark:bg-[#0D1412]/55 border-[#181A18]/6 dark:border-white/6 hover:bg-[#F1EEE7] dark:hover:bg-white/5'
                        : 'opacity-35 border-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between w-full">
                      <span className="text-sm font-semibold tabular-nums">
                        {cell.date.getDate()}
                      </span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          cell.isToday
                            ? 'text-white/85'
                            : 'text-[#14533C] dark:text-[#66C7A3]'
                        }`}
                      >
                        {cell.hijri.day}
                      </span>
                    </div>

                    <div className="w-full text-[10px] leading-tight truncate mt-1">
                      {cell.occasionTitle ? (
                        <span className={cell.isToday ? 'text-[#F0D999]' : 'text-[#8C6C2F] dark:text-[#E2C27A] font-medium'}>
                          {cell.occasionTitle}
                        </span>
                      ) : cell.isWhiteDay ? (
                        <span className={cell.isToday ? 'text-white/85' : 'text-[#14533C] dark:text-[#66C7A3]'}>
                          أبيض
                        </span>
                      ) : cell.isMonThu ? (
                        <span className="opacity-70">صيام سنة</span>
                      ) : cell.isFriday ? (
                        <span className="opacity-75">الجمعة</span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quiet legend */}
            <div className="mt-5 pt-4 border-t border-[#181A18]/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
              <div className="flex flex-wrap items-center gap-3">
                <span>أعلى اليمين: ميلادي</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#14533C] dark:text-[#66C7A3]">أعلى اليسار: هجري</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#9A7B3E] dark:text-[#E2C27A]">إطار ذهبي: مناسبة إسلامية</span>
              </div>

              <label className="inline-flex items-center gap-2">
                <span>تعديل رؤية الهلال:</span>
                <select
                  value={hijriOffset}
                  onChange={(e) => onChangeHijriOffset(Number(e.target.value))}
                  className="px-2 py-1 rounded-md bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/15 dark:border-white/15 text-[#181A18] dark:text-[#F2EFE9]"
                >
                  <option value={-2}>-٢ يوم</option>
                  <option value={-1}>-١ يوم</option>
                  <option value={0}>تلقائي</option>
                  <option value={1}>+١ يوم</option>
                  <option value={2}>+٢ يوم</option>
                </select>
              </label>
            </div>
          </div>

          {/* Selected Day Details */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6">
              <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">تفاصيل اليوم المحدد</p>
              <h3 className="mt-2 text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                {formatGregorianAr(selectedDate)}
              </h3>
              <p className="mt-1 text-base font-medium text-[#14533C] dark:text-[#66C7A3]">
                {formatHijriAr(selectedHijri)}
              </p>

              <div className="mt-5 pt-4 border-t border-[#181A18]/8 dark:border-white/8 space-y-2.5 text-sm text-[#575A55] dark:text-[#B4B9B3]">
                <p>
                  الشهر الهجري: <strong className="text-[#181A18] dark:text-[#F2EFE9]">{HIJRI_MONTHS[selectedHijri.month - 1]}</strong>
                </p>
                {selectedDate.getDay() === 5 && (
                  <p className="text-[#14533C] dark:text-[#66C7A3]">
                    يوم جمعة مبارك — لا تنسَ سورة الكهف والإكثار من الصلاة على النبي ﷺ.
                  </p>
                )}
                {(selectedDate.getDay() === 1 || selectedDate.getDay() === 4) && (
                  <p className="text-[#9A7B3E] dark:text-[#E2C27A]">
                    من أيام الصيام المستحب (الاثنين والخميس).
                  </p>
                )}
                {(selectedHijri.day === 13 || selectedHijri.day === 14 || selectedHijri.day === 15) && (
                  <p className="text-[#14533C] dark:text-[#66C7A3]">
                    من الأيام البيض — يُسنّ صيامها كل شهر هجري.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6">
              <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9] mb-3">
                أقرب أيام الصيام
              </h3>
              <div className="space-y-2.5">
                {fastingDays.slice(0, 5).map((f) => (
                  <div
                    key={f.date.toISOString()}
                    className="flex items-center justify-between gap-2 pb-2.5 border-b last:border-b-0 border-[#181A18]/6 dark:border-white/6 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                        {f.label}
                      </div>
                      <div className="text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                        {formatGregorianAr(f.date)} · {f.hijri.day} {f.hijri.monthName}
                      </div>
                    </div>
                    <span className="text-[#14533C] dark:text-[#66C7A3] font-medium whitespace-nowrap tabular-nums">
                      {f.daysUntil === 0 ? 'اليوم' : f.daysUntil === 1 ? 'غداً' : `بعد ${f.daysUntil} ي`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Auto-updating Islamic Occasions & Fasting Times */}
      {activeTab === 'occasions' && (
        <div className="space-y-8">
          {/* Fasting upcoming */}
          <section>
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9] mb-4">
              أوقات الصيام القادمة (محدّثة تلقائياً)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {fastingDays.map((f) => (
                <div
                  key={f.date.toISOString()}
                  className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5"
                >
                  <p className="text-xs font-medium text-[#14533C] dark:text-[#66C7A3]">
                    {f.label}
                  </p>
                  <h3 className="mt-1.5 text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    {formatGregorianAr(f.date)}
                  </h3>
                  <p className="mt-1 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                    {formatHijriAr(f.hijri)}
                  </p>
                  <p className="mt-3 text-xs font-medium text-[#9A7B3E] dark:text-[#E2C27A] tabular-nums">
                    {f.daysUntil === 0
                      ? 'اليوم'
                      : f.daysUntil === 1
                      ? 'غداً بمشيئة الله'
                      : `متبقي ${f.daysUntil} يوماً`}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Islamic Occasions Standalone Redirect Banner with Live D:H:M:S */}
          <section className="rounded-2xl bg-gradient-to-l from-[#0E3B2B] via-[#14533C] to-[#1A4E3C] text-white border border-[#E2C27A]/40 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#F6DF9F]">قسم مستقل ومنفصل</p>
              <h2 className="text-xl font-bold">المناسبات الإسلامية القادمة باليوم والساعة والدقيقة والثانية</h2>
              <p className="text-xs sm:text-sm text-white/80">
                فصلنا المناسبات الإسلامية بالكامل في قسم مستقل يعرض العد التنازلي الحي لكل مناسبة مع ضبط فرق الرؤية الشرعية.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {onOpenOccasions && (
                <button
                  type="button"
                  onClick={onOpenOccasions}
                  className="px-5 py-3 rounded-xl bg-[#E2C27A] text-[#111A16] font-bold text-sm hover:bg-[#f0d89d] transition-colors whitespace-nowrap"
                >
                  فتح المناسبات القادمة
                </button>
              )}
            </div>
          </section>

          {/* Compact live table of upcoming occasions */}
          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm min-w-[560px]">
              <thead className="bg-[#F8F6F1] dark:bg-[#0D1412] text-[#575A55] dark:text-[#B4B9B3] border-b border-[#181A18]/10 dark:border-white/10">
                <tr>
                  <th className="py-3 px-4 font-semibold">المناسبة</th>
                  <th className="py-3 px-4 font-semibold">التاريخ الهجري</th>
                  <th className="py-3 px-4 font-semibold text-center">المتبقي (يوم : ساعة : دقيقة : ثانية)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#181A18]/8 dark:divide-white/8">
                {occasions.map((occ) => {
                  const diffMs = Math.max(0, occ.gregorianDate.getTime() - now.getTime());
                  const totalS = Math.floor(diffMs / 1000);
                  const d = Math.floor(totalS / 86400);
                  const h = Math.floor((totalS % 86400) / 3600);
                  const m = Math.floor((totalS % 3600) / 60);
                  const s = totalS % 60;
                  const p2 = (n: number) => String(n).padStart(2, '0');
                  return (
                    <tr key={occ.id} className="hover:bg-[#F8F6F1]/60 dark:hover:bg-white/5">
                      <td className="py-3 px-4 font-semibold text-[#14533C] dark:text-[#66C7A3]">
                        {occ.title}
                        <span className="block text-[11px] font-normal text-[#6B6E68] dark:text-[#9CA5A0]">
                          {occasionTypeLabel[occ.type]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#575A55] dark:text-[#B4B9B3]">{occ.hijriLabel}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold tabular-nums text-[#9A7B3E] dark:text-[#E2C27A]" dir="ltr">
                        {d}ي : {p2(h)}س : {p2(m)}د : {p2(s)}ث
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* Strictly ONLY the Four Imams */}
      {activeTab === 'imams' && (
        <section className="space-y-6">
          <div className="max-w-2xl">
            <h2 className="text-xl sm:text-2xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              الأئمة الأربعة رحمهم الله
            </h2>
            <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
              نبذة موجزة وميسّرة عن سيرة ومناقب الأئمة الأربعة الذين خدموا دين الله بالعلم والورع والعمل.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {FOUR_IMAMS.map((imam) => (
              <article
                key={imam.id}
                className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                    <span className="font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">
                      {imam.order} · {imam.title}
                    </span>
                    <span className="tabular-nums">{imam.lifespanHijri}</span>
                  </div>

                  <h3 className="mt-2 font-editorial text-2xl font-bold text-[#181A18] dark:text-[#F2EFE9]">
                    {imam.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                    {imam.kunya} · وُلد في {imam.birthplace} وتوفي في {imam.passingPlace} ({imam.lifespanGregorian})
                  </p>

                  <p className="mt-4 text-sm text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                    {imam.summary}
                  </p>

                  <ul className="mt-4 space-y-2 text-sm text-[#3F433E] dark:text-[#C5CBC6]">
                    {imam.virtues.map((v, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#14533C] dark:bg-[#66C7A3] shrink-0" />
                        <span>{v}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 pt-4 border-t border-[#181A18]/8 dark:border-white/8">
                  <h4 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9] mb-3">
                    أبرز كتب ومؤلفات {imam.name.replace('الإمام ', '')} ({imam.books.length})
                  </h4>
                  <div className="space-y-2.5">
                    {imam.books.map((book) => (
                      <button
                        key={book.title}
                        type="button"
                        onClick={() => setReaderBook({ imam, book })}
                        className="w-full text-right rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 hover:border-[#14533C]/45 p-3.5 transition-colors group"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#181A18] dark:text-[#F2EFE9] text-sm group-hover:text-[#14533C] dark:group-hover:text-[#66C7A3]">
                            {book.title}
                          </span>
                          <span className="text-[#9A7B3E] dark:text-[#E2C27A] font-medium">
                            {book.category}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
                          {book.description}
                        </p>
                        <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#14533C] dark:text-[#66C7A3]">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>اقرأ نبذة وفصول الكتاب داخل التطبيق</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <blockquote className="mt-6 pt-4 border-t border-[#181A18]/8 dark:border-white/8 font-editorial text-base italic text-[#14533C] dark:text-[#84D4B5]">
                  « {imam.quote} »
                </blockquote>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Standalone Ten Promised Paradise */}
      {activeTab === 'ten-promised' && (
        <section className="space-y-6">
          <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-6 sm:p-8 text-center">
            <p className="text-xs font-medium text-[#8C6C2F] dark:text-[#E2C27A]">
              حديث البشارة بالجنة · عن {TEN_PROMISED_HADITH.narrator}
            </p>
            <p className="mt-3 font-editorial text-xl sm:text-2xl leading-[2] text-[#1E1A12] dark:text-[#F2EAD8] max-w-4xl mx-auto">
              « {TEN_PROMISED_HADITH.text} »
            </p>
            <p className="mt-3 text-xs text-[#6B6E68] dark:text-[#A5AEA8]">
              {TEN_PROMISED_HADITH.source}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {TEN_PROMISED_LIST.map((comp) => (
              <article
                key={comp.id}
                className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                    <span className="font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">
                      {comp.order} · {comp.title}
                    </span>
                    <span className="tabular-nums">{comp.lifespan}</span>
                  </div>

                  <h3 className="mt-2 font-editorial text-2xl font-bold text-[#181A18] dark:text-[#F2EFE9]">
                    {comp.name} <span className="text-sm font-ui font-normal opacity-75">رضي الله عنه</span>
                  </h3>
                  <p className="mt-1 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">{comp.fullName}</p>

                  <p className="mt-4 text-sm text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                    {comp.summary}
                  </p>

                  <ul className="mt-4 space-y-2 text-sm text-[#3F433E] dark:text-[#C5CBC6]">
                    {comp.virtues.map((v, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#14533C] dark:bg-[#66C7A3] shrink-0" />
                        <span>{v}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/6 dark:border-white/6 p-3.5 text-xs text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                    <span className="font-semibold text-[#14533C] dark:text-[#66C7A3]">موقف خالد: </span>
                    {comp.stance}
                  </div>
                </div>

                <blockquote className="mt-5 pt-4 border-t border-[#181A18]/8 dark:border-white/8 font-editorial text-base italic text-[#14533C] dark:text-[#84D4B5]">
                  « {comp.quote} »
                </blockquote>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Book Reader Modal for the Four Imams — always fullscreen right in front of the user */}
      {readerBook &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={readerBook.book.title}
            className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 p-6 sm:p-7 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#181A18]/10 dark:border-white/10">
              <div>
                <p className="text-xs font-medium text-[#9A7B3E] dark:text-[#E2C27A]">
                  {readerBook.imam.name} · {readerBook.book.category}
                </p>
                <h3 className="mt-1 font-editorial text-2xl font-bold text-[#181A18] dark:text-[#F2EFE9]">
                  {readerBook.book.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReaderBook(null)}
                className="w-9 h-9 rounded-lg hover:bg-[#F3F0EA] dark:hover:bg-white/10 flex items-center justify-center shrink-0"
                aria-label="إغلاق القارئ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/35 p-4 text-sm text-[#4F4736] dark:text-[#E2D8C3] leading-relaxed">
              {readerBook.book.description}
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-5 space-y-2">
                <h4 className="text-sm font-semibold text-[#14533C] dark:text-[#66C7A3]">
                  ١. التعريف بالكتاب ومنهجه
                </h4>
                <p className="text-sm text-[#3F433E] dark:text-[#CFD5D0] leading-8">
                  يُعدّ كتاب «{readerBook.book.title}» من المصادر الأساسية المرتبطة بمدرسة{' '}
                  {readerBook.imam.name} ({readerBook.imam.lifespanHijri}) في باب {readerBook.book.category}.
                  يركّز المنهج العلمي فيه على ربط المسائل بالأدلة الشرعية وفهم مقاصد العبادة والأخلاق، مما يجعله دليلاً عملياً لطالب العلم والقارئ المسلم في حياته اليومية.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-5 space-y-2">
                <h4 className="text-sm font-semibold text-[#14533C] dark:text-[#66C7A3]">
                  ٢. أبرز المحاور والفوائد للقراءة
                </h4>
                <ul className="space-y-2 text-sm text-[#3F433E] dark:text-[#CFD5D0] leading-7 list-disc pr-5">
                  <li>ترسيخ الإخلاص والمتابعة للنبي ﷺ في العبادات والمعاملات.</li>
                  <li>بيان التدرج واليسر في الفهم الفقهي والتربوي عند {readerBook.imam.name}.</li>
                  <li>
                    العناية بأدب الخلاف واحترام أقوال الأئمة والعلماء، مسترشدين بأثره:{' '}
                    «{readerBook.imam.quote}».
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-5 space-y-2">
                <h4 className="text-sm font-semibold text-[#14533C] dark:text-[#66C7A3]">
                  ٣. من مناقب المؤلِّف وروحه العلمية
                </h4>
                <p className="text-sm text-[#3F433E] dark:text-[#CFD5D0] leading-8">
                  {readerBook.imam.summary}
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  {readerBook.imam.virtues.map((v, idx) => (
                    <div
                      key={idx}
                      className="text-xs rounded-lg bg-white dark:bg-[#121A17] border border-[#181A18]/8 dark:border-white/8 px-3 py-2 text-[#4F534E] dark:text-[#C5CBC6]"
                    >
                      {v}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2">
              <button
                type="button"
                onClick={() => setReaderBook(null)}
                className="px-5 py-2.5 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f]"
              >
                إغلاق القارئ
              </button>
            </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
