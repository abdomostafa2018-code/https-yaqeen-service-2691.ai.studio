import { useMemo, useState } from 'react';
import { BookOpen, Check, RotateCcw, Calendar, Flame } from 'lucide-react';
import { toArabicIndic } from '../data/quranData';
import { JuzProgressGrid } from './JuzProgressGrid';

export interface KhatmahState {
  targetDays: number;
  startDate: string; // YYYY-MM-DD
  currentPage: number; // 1..605 (605 means completed!)
  prayerPortionsToday: {
    date: string;
    fajr: boolean;
    dhuhr: boolean;
    asr: boolean;
    maghrib: boolean;
    isha: boolean;
  };
  streakDays: number;
  lastCompletedDate: string | null;
}

const TOTAL_PAGES = 604;
const LS_KEY = 'yaqeen_khatmah_state';

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadKhatmahState(): KhatmahState {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as KhatmahState;
      if (parsed && typeof parsed.targetDays === 'number' && typeof parsed.currentPage === 'number') {
        if (parsed.prayerPortionsToday?.date !== today) {
          return {
            ...parsed,
            prayerPortionsToday: {
              date: today,
              fajr: false,
              dhuhr: false,
              asr: false,
              maghrib: false,
              isha: false,
            },
          };
        }
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return {
    targetDays: 30,
    startDate: today,
    currentPage: 1,
    prayerPortionsToday: {
      date: today,
      fajr: false,
      dhuhr: false,
      asr: false,
      maghrib: false,
      isha: false,
    },
    streakDays: 0,
    lastCompletedDate: null,
  };
}

function saveKhatmahState(state: KhatmahState) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

interface KhatmahPlannerPanelProps {
  onJumpToPage: (page: number) => void;
}

const PRESET_PLANS = [
  { days: 15, label: 'ختمة في ١٥ يوماً (جزآن يومياً)' },
  { days: 30, label: 'ختمة في ٣٠ يوماً (جزء يومياً)' },
  { days: 60, label: 'ختمة في ٦٠ يوماً (نصف جزء يومياً)' },
  { days: 90, label: 'ختمة هادئة في ٩٠ يوماً' },
];

const PRAYERS: { key: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'; label: string }[] = [
  { key: 'fajr', label: 'بعد الفجر' },
  { key: 'dhuhr', label: 'بعد الظهر' },
  { key: 'asr', label: 'بعد العصر' },
  { key: 'maghrib', label: 'بعد المغرب' },
  { key: 'isha', label: 'بعد العشاء' },
];

export function KhatmahPlannerPanel({ onJumpToPage }: KhatmahPlannerPanelProps) {
  const [state, setState] = useState<KhatmahState>(() => loadKhatmahState());

  const update = (next: KhatmahState) => {
    setState(next);
    saveKhatmahState(next);
  };

  const todayKey = getTodayKey();
  const isFinished = state.currentPage > TOTAL_PAGES;
  const completedPages = Math.min(TOTAL_PAGES, Math.max(0, state.currentPage - 1));
  const completionPct = Math.round((completedPages / TOTAL_PAGES) * 100);

  const dailyPages = useMemo(
    () => Math.max(2, Math.ceil(TOTAL_PAGES / Math.max(7, state.targetDays))),
    [state.targetDays]
  );
  const pagesPerPrayer = Math.max(1, Math.ceil(dailyPages / 5));
  const remainingPages = Math.max(0, TOTAL_PAGES - completedPages);
  const estimatedDaysLeft = Math.ceil(remainingPages / dailyPages);
  const todayStartPage = Math.min(TOTAL_PAGES, state.currentPage);
  const todayEndPage = Math.min(TOTAL_PAGES, todayStartPage + dailyPages - 1);

  const markPagesDone = (pagesCount: number) => {
    const nextPage = Math.min(TOTAL_PAGES + 1, state.currentPage + pagesCount);
    const alreadyDoneToday = state.lastCompletedDate === todayKey;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    const nextStreak = alreadyDoneToday
      ? state.streakDays
      : state.lastCompletedDate === yKey
      ? state.streakDays + 1
      : 1;

    update({
      ...state,
      currentPage: nextPage,
      streakDays: nextStreak,
      lastCompletedDate: todayKey,
    });
  };

  const togglePrayerPortion = (key: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha') => {
    const prevVal = state.prayerPortionsToday[key];
    const nextVal = !prevVal;
    const delta = nextVal ? pagesPerPrayer : -pagesPerPrayer;
    const nextPage = Math.min(TOTAL_PAGES + 1, Math.max(1, state.currentPage + delta));
    const alreadyDoneToday = state.lastCompletedDate === todayKey;

    update({
      ...state,
      currentPage: nextPage,
      prayerPortionsToday: {
        ...state.prayerPortionsToday,
        date: todayKey,
        [key]: nextVal,
      },
      streakDays: nextVal && !alreadyDoneToday ? Math.max(1, state.streakDays + (state.lastCompletedDate ? 0 : 1)) : state.streakDays,
      lastCompletedDate: nextVal ? todayKey : state.lastCompletedDate,
    });
  };

  const handleSetTargetDays = (days: number) => {
    const clamped = Math.max(7, Math.min(365, Math.floor(days) || 30));
    update({ ...state, targetDays: clamped });
  };

  const handleReset = () => {
    const fresh: KhatmahState = {
      targetDays: state.targetDays,
      startDate: todayKey,
      currentPage: 1,
      prayerPortionsToday: {
        date: todayKey,
        fajr: false,
        dhuhr: false,
        asr: false,
        maghrib: false,
        isha: false,
      },
      streakDays: 0,
      lastCompletedDate: null,
    };
    update(fresh);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Main Progress Card */}
      <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              {isFinished ? 'مبارك! أتممت ختمة القرآن الكريم' : 'خطة ختمة القرآن اليومية'}
            </h2>
            <p className="mt-1 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
              قسّم وردك بهدوء بعد الصلوات المكتوبة أو دفعةً واحدة، وافتح صفحة اليوم مباشرةً في المصحف.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 px-4 py-2 text-center">
              <div className="inline-flex items-center gap-1 text-xs text-[#9A7B3E] dark:text-[#E2C27A] font-medium">
                <Flame className="w-3.5 h-3.5" />
                <span>الاستمرار</span>
              </div>
              <div className="text-lg font-bold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
                {toArabicIndic(state.streakDays)} يوم
              </div>
            </div>
            <div className="rounded-xl bg-[#14533C]/8 dark:bg-[#192923] border border-[#14533C]/20 px-4 py-2 text-center">
              <div className="text-xs text-[#14533C] dark:text-[#66C7A3] font-medium">الإنجاز</div>
              <div className="text-lg font-bold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
                {toArabicIndic(completionPct)}٪
              </div>
            </div>
          </div>
        </div>

        {/* Clean Progress Bar */}
        <div className="space-y-2">
          <div className="h-2.5 w-full rounded-full bg-[#ECE8E0] dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#14533C] dark:bg-[#5DC69F] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E625D] dark:text-[#A5AEA8] tabular-nums">
            <span>
              أتممت {toArabicIndic(completedPages)} صفحة من {toArabicIndic(TOTAL_PAGES)}
            </span>
            <span>
              {isFinished
                ? 'تقبل الله منك وجعل القرآن ربيع قلبك'
                : `المتبقي ${toArabicIndic(remainingPages)} صفحة · حوالي ${toArabicIndic(estimatedDaysLeft)} يوماً`}
            </span>
          </div>
        </div>

        {/* Today's Action Strip */}
        {!isFinished && (
          <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#9A7B3E] dark:text-[#E2C27A]">ورد اليوم المقترح</p>
              <p className="mt-1 text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
                من صفحة {toArabicIndic(todayStartPage)} إلى صفحة {toArabicIndic(todayEndPage)}{' '}
                <span className="text-sm font-normal text-[#5E625D] dark:text-[#A5AEA8]">
                  ({toArabicIndic(todayEndPage - todayStartPage + 1)} صفحات)
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onJumpToPage(todayStartPage)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>افتح صفحة {toArabicIndic(todayStartPage)}</span>
              </button>
              <button
                type="button"
                onClick={() => markPagesDone(dailyPages)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#14533C]/40 text-[#14533C] dark:text-[#66C7A3] text-xs font-medium hover:bg-[#14533C] hover:text-white transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>أتممت ورد اليوم</span>
              </button>
            </div>
          </div>
        )}

        {/* After-Each-Prayer Breakdown */}
        {!isFinished && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-[#5E625D] dark:text-[#A5AEA8]">
              <span className="font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                توزيع الورد على الصلوات الخمس
              </span>
              <span className="tabular-nums">
                حوالي {toArabicIndic(pagesPerPrayer)}{' '}
                {pagesPerPrayer === 1 ? 'صفحة' : pagesPerPrayer === 2 ? 'صفحتان' : 'صفحات'} بعد كل صلاة
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {PRAYERS.map((p) => {
                const checked = state.prayerPortionsToday[p.key];
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => togglePrayerPortion(p.key)}
                    className={`rounded-xl px-3 py-3 border text-center transition-colors ${
                      checked
                        ? 'bg-[#14533C] text-white border-[#14533C]'
                        : 'bg-white dark:bg-[#0D1412] border-[#181A18]/12 dark:border-white/12 hover:border-[#14533C]/45'
                    }`}
                  >
                    <div className="inline-flex items-center justify-center gap-1.5 text-xs font-medium">
                      {checked && <Check className="w-3.5 h-3.5" />}
                      <span>{p.label}</span>
                    </div>
                    <div className="mt-1 text-[11px] opacity-80 tabular-nums">
                      {toArabicIndic(pagesPerPrayer)} ص
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Plan Settings & Manual Position Adjustment */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            <Calendar className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3]" />
            <span>اختر مدة الختمة</span>
          </div>
          <div className="space-y-2">
            {PRESET_PLANS.map((plan) => (
              <button
                key={plan.days}
                type="button"
                onClick={() => handleSetTargetDays(plan.days)}
                className={`w-full text-right px-4 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors ${
                  state.targetDays === plan.days
                    ? 'bg-[#14533C] text-white border-[#14533C]'
                    : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/40'
                }`}
              >
                {plan.label}
              </button>
            ))}
          </div>
          <label className="block text-xs text-[#5E625D] dark:text-[#A5AEA8] pt-1">
            أو حدّد عدداً مخصّصاً من الأيام (٧ – ٣٦٥):
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="number"
                min={7}
                max={365}
                value={state.targetDays}
                onChange={(e) => handleSetTargetDays(Number(e.target.value))}
                className="w-28 px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
              />
              <span className="text-xs tabular-nums">
                = {toArabicIndic(dailyPages)} صفحة يومياً
              </span>
            </div>
          </label>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              تعديل موضع القراءة الحالي
            </h3>
            <p className="text-xs text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
              إذا كنت قد بدأت ختمتك بالفعل في مصحف آخر، أدخل رقم الصفحة التي وصلت إليها للمتابعة من هنا.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={TOTAL_PAGES}
                value={Math.min(TOTAL_PAGES, state.currentPage)}
                onChange={(e) => {
                  const v = Math.max(1, Math.min(TOTAL_PAGES, Number(e.target.value) || 1));
                  update({ ...state, currentPage: v });
                }}
                className="w-28 px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
              />
              <button
                type="button"
                onClick={() => onJumpToPage(Math.min(TOTAL_PAGES, state.currentPage))}
                className="px-4 py-2 rounded-lg border border-[#14533C]/40 text-[#14533C] dark:text-[#66C7A3] text-xs font-medium hover:bg-[#14533C] hover:text-white transition-colors"
              >
                فتح الصفحة
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#181A18]/12 dark:border-white/12 text-xs font-medium text-[#5E625D] dark:text-[#A5AEA8] hover:bg-[#F4F1EA] dark:hover:bg-white/5 transition-colors self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>بدء ختمة جديدة من البداية</span>
          </button>
        </div>
      </section>

      <JuzProgressGrid onJumpToPage={onJumpToPage} />
    </div>
  );
}
