import { useEffect, useState } from 'react';
import { RotateCcw, Volume2, VolumeX, Check } from 'lucide-react';
import { toArabicIndic } from '../data/quranData';
import { playGentleChime } from '../utils/sound';

interface DhikrPreset {
  id: string;
  label: string;
  virtue: string;
  defaultTarget: number;
}

const DHIKR_PRESETS: DhikrPreset[] = [
  { id: 'subhan', label: 'سبحان الله', virtue: 'تُكتب له ألف حسنة أو يُحطّ عنه ألف خطيئة (بالمئة)', defaultTarget: 33 },
  { id: 'hamd', label: 'الحمد لله', virtue: 'تملأ الميزان وتجلب البركة والزيادة', defaultTarget: 33 },
  { id: 'akbar', label: 'الله أكبر', virtue: 'من الباقيات الصالحات وأحبّ الكلام إلى الله', defaultTarget: 34 },
  { id: 'istighfar', label: 'أستغفر الله العظيم', virtue: 'سبب للفرج وسعة الرزق ومحو الذنوب', defaultTarget: 100 },
  { id: 'tahlil', label: 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير', virtue: 'عدل عشر رقاب في اليوم ومئة حسنة', defaultTarget: 100 },
  { id: 'salawat', label: 'اللهم صلّ وسلّم على نبينا محمد ﷺ', virtue: 'من صلّى عليّ صلاةً صلّى الله عليه بها عشراً', defaultTarget: 100 },
  { id: 'hawqala', label: 'لا حول ولا قوة إلا بالله', virtue: 'كنز من كنوز الجنة', defaultTarget: 33 },
  { id: 'baqiyat', label: 'سبحان الله وبحمده، سبحان الله العظيم', virtue: 'كلمتان خفيفتان على اللسان ثقيلتان في الميزان', defaultTarget: 100 },
];

const LS_KEY = 'yaqeen_electronic_tasbih_v1';

interface TasbihStore {
  lifetimeTotal: number;
  todayDate: string;
  todayTotal: number;
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadStore(): TasbihStore {
  const today = todayStr();
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TasbihStore;
      return {
        lifetimeTotal: Number(parsed.lifetimeTotal) || 0,
        todayDate: today,
        todayTotal: parsed.todayDate === today ? Number(parsed.todayTotal) || 0 : 0,
      };
    }
  } catch {
    // ignore
  }
  return { lifetimeTotal: 0, todayDate: today, todayTotal: 0 };
}

export function ElectronicTasbihPanel() {
  const [selectedId, setSelectedId] = useState<string>(DHIKR_PRESETS[0].id);
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState<number>(33); // 0 = open/infinite
  const [soundOn, setSoundOn] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);
  const [store, setStore] = useState<TasbihStore>(() => loadStore());

  const activeDhikr = DHIKR_PRESETS.find((d) => d.id === selectedId) ?? DHIKR_PRESETS[0];

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(store));
    } catch {
      // ignore
    }
  }, [store]);

  const handleTap = () => {
    const next = count + 1;
    setCount(next);

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(target > 0 && next === target ? [40, 40, 60] : 18);
    }

    if (target > 0 && next === target) {
      setJustCompleted(true);
      if (soundOn) playGentleChime();
      window.setTimeout(() => setJustCompleted(false), 1800);
    }

    const today = todayStr();
    setStore((prev) => ({
      lifetimeTotal: prev.lifetimeTotal + 1,
      todayDate: today,
      todayTotal: (prev.todayDate === today ? prev.todayTotal : 0) + 1,
    }));
  };

  const progress = target > 0 ? Math.min(1, count / target) : 0;
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            المسبحة الإلكترونية
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            اضغط على الحلقة أو اضغط مفتاح المسافة للتسبيح بهدوء مع حفظ إجمالي أذكارك تلقائياً.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs shrink-0">
          <div className="rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 px-4 py-2 text-center">
            <div className="text-[#6B6E68] dark:text-[#9CA5A0]">اليوم</div>
            <div className="text-lg font-bold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
              {toArabicIndic(store.todayTotal)}
            </div>
          </div>
          <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/40 px-4 py-2 text-center">
            <div className="text-[#9A7B3E] dark:text-[#E2C27A]">الإجمالي الكلي</div>
            <div className="text-lg font-bold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
              {toArabicIndic(store.lifetimeTotal)}
            </div>
          </div>
        </div>
      </div>

      {/* Dhikr Selector */}
      <div className="flex flex-wrap gap-2">
        {DHIKR_PRESETS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => {
              setSelectedId(d.id);
              setCount(0);
              setTarget(d.defaultTarget);
              setJustCompleted(false);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors ${
              selectedId === d.id
                ? 'bg-[#14533C] text-white border-[#14533C]'
                : 'bg-white dark:bg-[#121A17] border-[#181A18]/10 dark:border-white/10 text-[#4F534E] dark:text-[#C5CBC6] hover:border-[#14533C]/45'
            }`}
          >
            {d.label.length > 26 ? `${d.label.slice(0, 24)}...` : d.label}
          </button>
        ))}
      </div>

      {/* Tactile Counter Stage */}
      <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-10 flex flex-col items-center text-center space-y-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="font-editorial text-2xl sm:text-3xl leading-relaxed text-[#14533C] dark:text-[#84D4B5]">
            {activeDhikr.label}
          </p>
          <p className="text-xs sm:text-sm text-[#6B6E68] dark:text-[#9CA5A0]">{activeDhikr.virtue}</p>
        </div>

        {/* Interactive Progress Ring Button */}
        <button
          type="button"
          onClick={handleTap}
          className="relative w-60 h-60 rounded-full flex items-center justify-center focus:outline-none focus:ring-4 focus:ring-[#14533C]/25 active:scale-[0.97] transition-transform select-none cursor-pointer bg-[#F8F6F1] dark:bg-[#0D1412] shadow-inner"
          aria-label="اضغط للتسبيح"
        >
          <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              className="text-[#E6E2D8] dark:text-white/10"
            />
            {target > 0 && (
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="text-[#14533C] dark:text-[#66C7A3] transition-all duration-150"
              />
            )}
          </svg>
          <div className="relative flex flex-col items-center">
            <span className="text-5xl font-bold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
              {toArabicIndic(count)}
            </span>
            <span className="mt-1 text-xs font-medium text-[#6B6E68] dark:text-[#9CA5A0] tabular-nums">
              {target > 0 ? `من ${toArabicIndic(target)}` : 'تسبيح مفتوح'}
            </span>
            {justCompleted && (
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#14533C] dark:text-[#66C7A3]">
                <Check className="w-3.5 h-3.5" />
                <span>تقبّل الله</span>
              </span>
            )}
          </div>
        </button>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {[33, 99, 100, 0].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTarget(t);
                setCount(0);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                target === t
                  ? 'bg-[#9A7B3E] text-white border-[#9A7B3E]'
                  : 'border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3] hover:bg-[#F4F1EA] dark:hover:bg-white/5'
              }`}
            >
              {t === 0 ? 'مفتوح' : `هدف ${toArabicIndic(t)}`}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              soundOn
                ? 'bg-[#14533C]/12 text-[#14533C] dark:text-[#66C7A3] border-[#14533C]/35'
                : 'border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3]'
            }`}
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundOn ? 'تنبيه الإتمام' : 'بصمت'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCount(0);
              setJustCompleted(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3] hover:bg-[#F4F1EA] dark:hover:bg-white/5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>تصفير الدورة</span>
          </button>
        </div>
      </section>
    </div>
  );
}
