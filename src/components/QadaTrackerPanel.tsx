import { useMemo, useState } from 'react';
import { Minus, Plus, RotateCcw, Calendar, CheckCircle2 } from 'lucide-react';
import { PRAYER_LABELS } from '../utils/prayerTimes';
import { toArabicIndic } from '../data/quranData';
import type { PrayerKey } from '../types';

type FardKey = Exclude<PrayerKey, 'sunrise'>;
const FARD_KEYS: FardKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const LS_KEY = 'yaqeen_qada_tracker_v1';

interface QadaState {
  prayers: Record<FardKey, number>;
  fastingDays: number;
  dailyPace: number; // extra prayers per fard per day (e.g., 1 => 5 qada/day)
  totalCompleted: number;
}

const DEFAULT_STATE: QadaState = {
  prayers: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  fastingDays: 0,
  dailyPace: 1,
  totalCompleted: 0,
};

function loadState(): QadaState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<QadaState>;
    return {
      prayers: {
        fajr: Math.max(0, Number(parsed.prayers?.fajr) || 0),
        dhuhr: Math.max(0, Number(parsed.prayers?.dhuhr) || 0),
        asr: Math.max(0, Number(parsed.prayers?.asr) || 0),
        maghrib: Math.max(0, Number(parsed.prayers?.maghrib) || 0),
        isha: Math.max(0, Number(parsed.prayers?.isha) || 0),
      },
      fastingDays: Math.max(0, Number(parsed.fastingDays) || 0),
      dailyPace: Math.max(1, Math.min(10, Number(parsed.dailyPace) || 1)),
      totalCompleted: Math.max(0, Number(parsed.totalCompleted) || 0),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function QadaTrackerPanel() {
  const [state, setState] = useState<QadaState>(() => loadState());
  const [bulkDays, setBulkDays] = useState('30');
  const [showEstimator, setShowEstimator] = useState(false);

  const update = (next: QadaState) => {
    setState(next);
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const adjustPrayer = (key: FardKey, delta: number) => {
    const cur = state.prayers[key];
    const nextVal = Math.max(0, cur + delta);
    const actualCompleted = delta < 0 && nextVal < cur ? cur - nextVal : 0;
    update({
      ...state,
      prayers: { ...state.prayers, [key]: nextVal },
      totalCompleted: state.totalCompleted + actualCompleted,
    });
  };

  const markFullDayPaid = () => {
    let any = false;
    const nextPrayers = { ...state.prayers };
    let completed = 0;
    FARD_KEYS.forEach((k) => {
      if (nextPrayers[k] > 0) {
        nextPrayers[k] -= 1;
        completed += 1;
        any = true;
      }
    });
    if (!any) return;
    update({
      ...state,
      prayers: nextPrayers,
      totalCompleted: state.totalCompleted + completed,
    });
  };

  const addBulkDays = (daysCount: number) => {
    const d = Math.max(1, Math.floor(daysCount) || 0);
    if (!d) return;
    const nextPrayers = { ...state.prayers };
    FARD_KEYS.forEach((k) => {
      nextPrayers[k] += d;
    });
    update({ ...state, prayers: nextPrayers });
    setShowEstimator(false);
  };

  const totalRemaining = useMemo(
    () => FARD_KEYS.reduce((sum, k) => sum + state.prayers[k], 0),
    [state.prayers]
  );

  const maxSinglePrayer = useMemo(
    () => Math.max(...FARD_KEYS.map((k) => state.prayers[k])),
    [state.prayers]
  );

  const estimatedDays = maxSinglePrayer > 0 ? Math.ceil(maxSinglePrayer / state.dailyPace) : 0;
  const finishDate = useMemo(() => {
    if (!estimatedDays) return null;
    const d = new Date();
    d.setDate(d.getDate() + estimatedDays);
    return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
  }, [estimatedDays]);

  return (
    <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            مُتتبّع القضاء والفوائت (الصلوات والصيام)
          </h2>
          <p className="mt-0.5 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
            خطة هادئة ومُيسّرة لقضاء ما فاتك بالتدريج دون رهق — تُحفظ على جهازك بخصوصية تامة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEstimator((v) => !v)}
            className="text-xs font-medium px-3 py-2 rounded-lg border border-[#14533C]/35 text-[#14533C] dark:text-[#66C7A3] hover:bg-[#14533C]/10"
          >
            {showEstimator ? 'إغلاق الحاسبة' : 'إضافة أيام فائتة'}
          </button>
          {totalRemaining > 0 && (
            <button
              type="button"
              onClick={markFullDayPaid}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg bg-[#14533C] text-white hover:bg-[#0f422f]"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>قضيت يوماً كاملاً (٥ صلوات)</span>
            </button>
          )}
        </div>
      </div>

      {/* Bulk Estimator */}
      {showEstimator && (
        <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-4 flex flex-col sm:flex-row sm:items-end gap-3">
          <label className="text-xs text-[#5A5343] dark:text-[#CFC6B2] space-y-1">
            <span>عدد الأيام الفائتة لإضافتها للصلوات الخمس:</span>
            <input
              type="number"
              min={1}
              value={bulkDays}
              onChange={(e) => setBulkDays(e.target.value)}
              className="block w-36 px-3 py-2 rounded-lg bg-white dark:bg-[#0D1412] border border-[#C9B382]/50 text-sm tabular-nums"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => addBulkDays(Number(bulkDays))}
              className="px-4 py-2 rounded-lg bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f]"
            >
              إضافة {toArabicIndic(Math.max(1, Number(bulkDays) || 1))} يوم
            </button>
            <button
              type="button"
              onClick={() => addBulkDays(30)}
              className="px-3 py-2 rounded-lg border border-[#C9B382]/50 text-xs"
            >
              + شهر (٣٠)
            </button>
            <button
              type="button"
              onClick={() => addBulkDays(365)}
              className="px-3 py-2 rounded-lg border border-[#C9B382]/50 text-xs"
            >
              + سنة (٣٦٥)
            </button>
          </div>
        </div>
      )}

      {/* 5 Prayers Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {FARD_KEYS.map((key) => {
          const val = state.prayers[key];
          return (
            <div
              key={key}
              className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-3.5 text-center space-y-2.5"
            >
              <div className="text-xs font-medium text-[#5E625D] dark:text-[#A5AEA8]">
                {PRAYER_LABELS[key]}
              </div>
              <div className="text-2xl font-bold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
                {toArabicIndic(val)}
              </div>
              <div className="flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustPrayer(key, -1)}
                  disabled={val === 0}
                  className="w-8 h-8 rounded-lg bg-[#14533C] text-white disabled:opacity-35 flex items-center justify-center hover:bg-[#0f422f]"
                  aria-label={`قضاء صلاة ${PRAYER_LABELS[key]}`}
                  title="قضيت واحدة"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustPrayer(key, 1)}
                  className="w-8 h-8 rounded-lg border border-[#181A18]/15 dark:border-white/15 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10"
                  aria-label={`إضافة صلاة ${PRAYER_LABELS[key]}`}
                  title="إضافة واحدة"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {/* Fasting Days Qada */}
        <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-3.5 text-center space-y-2.5">
          <div className="text-xs font-medium text-[#8C6C2F] dark:text-[#E2C27A]">
            أيام الصيام
          </div>
          <div className="text-2xl font-bold text-[#8C6C2F] dark:text-[#E2C27A] tabular-nums">
            {toArabicIndic(state.fastingDays)}
          </div>
          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                update({
                  ...state,
                  fastingDays: Math.max(0, state.fastingDays - 1),
                })
              }
              disabled={state.fastingDays === 0}
              className="w-8 h-8 rounded-lg bg-[#9A7B3E] text-white disabled:opacity-35 flex items-center justify-center hover:bg-[#826630]"
              aria-label="قضاء يوم صيام"
              title="قضيت يوماً"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => update({ ...state, fastingDays: state.fastingDays + 1 })}
              className="w-8 h-8 rounded-lg border border-[#C9B382]/60 flex items-center justify-center hover:bg-[#9A7B3E]/10"
              aria-label="إضافة يوم صيام"
              title="إضافة يوم"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Pace & Projection Bar */}
      <div className="pt-3 border-t border-[#181A18]/8 dark:border-white/8 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[#5E625D] dark:text-[#A5AEA8]">وتيرة القضاء اليومية:</span>
          <div className="inline-flex rounded-lg border border-[#181A18]/12 dark:border-white/12 overflow-hidden">
            {[1, 2, 3].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => update({ ...state, dailyPace: p })}
                className={`px-3 py-1.5 font-medium transition-colors ${
                  state.dailyPace === p
                    ? 'bg-[#14533C] text-white'
                    : 'bg-white dark:bg-[#0D1412] text-[#4F534E] dark:text-[#A5AEA8]'
                }`}
              >
                {p === 1 ? 'يوم/يوم' : p === 2 ? 'يومان/يوم' : '٣ أيام/يوم'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[#4F534E] dark:text-[#B9BFBA]">
          <span className="tabular-nums">
            أُنجز حتى الآن:{' '}
            <strong className="text-[#14533C] dark:text-[#66C7A3]">
              {toArabicIndic(state.totalCompleted)} صلاة
            </strong>
          </span>
          {finishDate ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-[#9A7B3E]" />
              <span>موعد الإتمام المتوقع: {finishDate}</span>
            </span>
          ) : (
            <span className="text-[#14533C] dark:text-[#66C7A3]">لا توجد فوائت مسجّلة حالياً</span>
          )}
          {(totalRemaining > 0 || state.totalCompleted > 0 || state.fastingDays > 0) && (
            <button
              type="button"
              onClick={() => update(DEFAULT_STATE)}
              className="inline-flex items-center gap-1 text-[#6B6E68] hover:text-red-600"
              title="تصفير سجل القضاء"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>تصفير</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
