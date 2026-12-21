import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, RotateCcw } from 'lucide-react';
import { JUZ_LIST } from '../utils/quranDb';
import { toArabicIndic } from '../data/quranData';

export type JuzStatus = 'none' | 'reading' | 'review' | 'memorized';

const LS_KEY = 'yaqeen_juz_progress_v1';

const STATUS_META: Record<
  JuzStatus,
  { label: string; short: string; cellCls: string }
> = {
  none: {
    label: 'لم يبدأ',
    short: '—',
    cellCls:
      'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/10 dark:border-white/10 text-[#4F534E] dark:text-[#A5AEA8]',
  },
  reading: {
    label: 'قراءة',
    short: 'قراءة',
    cellCls:
      'bg-sky-600/12 dark:bg-sky-500/15 border-sky-600/35 text-sky-900 dark:text-sky-200',
  },
  review: {
    label: 'مراجعة',
    short: 'مراجعة',
    cellCls:
      'bg-[#9A7B3E]/15 dark:bg-[#D4B46E]/18 border-[#C9B382]/55 text-[#785B22] dark:text-[#E8C982]',
  },
  memorized: {
    label: 'محفوظ',
    short: 'محفوظ',
    cellCls:
      'bg-[#14533C] border-[#14533C] text-white dark:bg-[#1E5C46]',
  },
};

const CYCLE: JuzStatus[] = ['none', 'reading', 'review', 'memorized'];

function loadProgress(): Record<number, JuzStatus> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Record<number, JuzStatus>) : {};
  } catch {
    return {};
  }
}

interface JuzProgressGridProps {
  onJumpToPage: (page: number) => void;
}

export function JuzProgressGrid({ onJumpToPage }: JuzProgressGridProps) {
  const [statuses, setStatuses] = useState<Record<number, JuzStatus>>(() => loadProgress());
  const [selectedJuz, setSelectedJuz] = useState<number | null>(null);

  const persist = (next: Record<number, JuzStatus>) => {
    setStatuses(next);
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const cycleJuz = (juzNum: number) => {
    const cur = statuses[juzNum] ?? 'none';
    const nextIdx = (CYCLE.indexOf(cur) + 1) % CYCLE.length;
    persist({ ...statuses, [juzNum]: CYCLE[nextIdx] });
    setSelectedJuz(juzNum);
  };

  const setJuzStatus = (juzNum: number, status: JuzStatus) => {
    persist({ ...statuses, [juzNum]: status });
  };

  const counts = useMemo(() => {
    let memorized = 0;
    let review = 0;
    let reading = 0;
    for (let i = 1; i <= 30; i += 1) {
      const s = statuses[i] ?? 'none';
      if (s === 'memorized') memorized += 1;
      else if (s === 'review') review += 1;
      else if (s === 'reading') reading += 1;
    }
    return { memorized, review, reading, touched: memorized + review + reading };
  }, [statuses]);

  const activeInfo = selectedJuz ? JUZ_LIST.find((j) => j.number === selectedJuz) : null;

  return (
    <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            خريطة الأجزاء الثلاثين (الحفظ والمراجعة)
          </h3>
          <p className="mt-0.5 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
            اضغط على أي جزء لتغيير حالته: لم يبدأ ← قراءة ← مراجعة ← محفوظ بفضل الله.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            persist({});
            setSelectedJuz(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-[#181A18]/12 dark:border-white/12 text-[#5E625D] dark:text-[#A5AEA8] hover:bg-[#F4F1EA] dark:hover:bg-white/5 self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>تصفير الخريطة</span>
        </button>
      </div>

      {/* Live Stats */}
      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="rounded-xl bg-[#14533C]/8 dark:bg-[#182922] border border-[#14533C]/20 p-3">
          <div className="text-[11px] text-[#14533C] dark:text-[#66C7A3]">محفوظ</div>
          <div className="text-xl font-bold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
            {toArabicIndic(counts.memorized)} / ٣٠
          </div>
        </div>
        <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/40 p-3">
          <div className="text-[11px] text-[#9A7B3E] dark:text-[#E2C27A]">قيد المراجعة</div>
          <div className="text-xl font-bold text-[#8C6C2F] dark:text-[#E2C27A] tabular-nums">
            {toArabicIndic(counts.review)}
          </div>
        </div>
        <div className="rounded-xl bg-sky-600/8 dark:bg-sky-500/12 border border-sky-600/25 p-3">
          <div className="text-[11px] text-sky-800 dark:text-sky-300">قراءة حالية</div>
          <div className="text-xl font-bold text-sky-900 dark:text-sky-200 tabular-nums">
            {toArabicIndic(counts.reading)}
          </div>
        </div>
      </div>

      {/* 30-Juz Visual Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
        {JUZ_LIST.map((juz) => {
          const st = statuses[juz.number] ?? 'none';
          const meta = STATUS_META[st];
          const isSelected = selectedJuz === juz.number;
          return (
            <button
              key={juz.number}
              type="button"
              onClick={() => cycleJuz(juz.number)}
              className={`rounded-xl p-2.5 border text-center transition-all hover:scale-[1.02] ${
                meta.cellCls
              } ${isSelected ? 'ring-2 ring-[#D4B46E]' : ''}`}
              title={`الجزء ${toArabicIndic(juz.number)} — ${juz.name} (${meta.label})`}
            >
              <div className="text-xs font-bold tabular-nums">
                جزء {toArabicIndic(juz.number)}
              </div>
              <div className="mt-0.5 text-[10px] opacity-85 truncate">
                {st === 'none' ? juz.name : meta.short}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Juz Quick Drawer */}
      {activeInfo && (
        <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/10 dark:border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              <CheckCircle2 className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3]" />
              <span>
                الجزء {toArabicIndic(activeInfo.number)} · {activeInfo.name}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {CYCLE.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setJuzStatus(activeInfo.number, opt)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition-colors ${
                    (statuses[activeInfo.number] ?? 'none') === opt
                      ? 'bg-[#14533C] text-white border-[#14533C]'
                      : 'bg-white dark:bg-[#121A17] border-[#181A18]/12 dark:border-white/12'
                  }`}
                >
                  {STATUS_META[opt].label}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onJumpToPage(activeInfo.startPage)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>فتح في المصحف (ص {toArabicIndic(activeInfo.startPage)})</span>
          </button>
        </div>
      )}
    </section>
  );
}
