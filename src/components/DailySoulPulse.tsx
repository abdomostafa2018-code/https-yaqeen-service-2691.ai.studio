import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  BookOpen,
  CalendarCheck2,
  Heart,
  Sparkles,
  Flame,
  Wind,
} from 'lucide-react';
import type {
  AppRoute,
  HabitsSubTab,
  PrayerKey,
  PrayerLogStatus,
} from '../types';
import { toArabicIndic } from '../data/quranData';
import { getDateKey } from '../utils/hijriCalendar';

const GOOD_DEEDS = [
  { title: 'ابتسامة وكلمة طيبة', desc: 'أدخل السرور على قلب شخص قريب منك برسالة أو اتصال قصير.' },
  { title: 'صدقة خفية يسيرة', desc: 'تصدق ولو بقليل، أو أطعم طائراً، أو أَهِدِ شيئاً نافعاً بنية خالصة.' },
  { title: 'صلة رحم اليوم', desc: 'اطمئن على والديك أو أحد أقاربك واسمع منه بحب وصبر.' },
  { title: 'إماطة أذى أو إتقان عمل', desc: 'اجعل مكانك أو عملك أنظف وأحسن، فالله يحب الإحسان في كل شيء.' },
  { title: 'دعاء بظهر الغيب', desc: 'اختر شخصين من أحبابك وادعُ لهما بالخير والهداية والتوفيق في سرك.' },
  { title: 'كفّ الغضب والعفو', desc: 'تجاوز اليوم عن خطأ صغير واحتسب أجر الحلم عند الله.' },
  { title: 'تعليم نافع أو مشاركة آية', desc: 'شارك آية قرآنية أو فائدة صحيحة تنير قلب غيرك.' },
  { title: 'مضاعفة الاستغفار والصلاة على النبي ﷺ', desc: 'خصص ثلاث دقائق هادئة للاستغفار والصلاة على رسول الله ﷺ.' },
  { title: 'حفظ اللسان', desc: 'امسك لسانك اليوم عن كل لغو أو غيبة، واذكر الله كلما تذكرت.' },
  { title: 'ركعتا شكر لله', desc: 'تأمل نعمة واحدة اعتدت عليها واشكر الله عليها بسجدتين خاشعتين.' },
];

const LS_DEED_KEY = 'yaqeen_daily_deed_v1';

interface DeedStore {
  completedDates: string[];
}

function loadDeedStore(): DeedStore {
  try {
    const raw = localStorage.getItem(LS_DEED_KEY);
    if (!raw) return { completedDates: [] };
    const p = JSON.parse(raw) as Partial<DeedStore>;
    return { completedDates: Array.isArray(p.completedDates) ? p.completedDates : [] };
  } catch {
    return { completedDates: [] };
  }
}

function readKhatmahMeta(): { page: number; pct: number } {
  try {
    const raw = localStorage.getItem('yaqeen_khatmah_state');
    if (!raw) return { page: 1, pct: 0 };
    const p = JSON.parse(raw) as { currentPage?: number };
    const cp = Math.min(605, Math.max(1, Number(p.currentPage) || 1));
    const done = Math.min(604, Math.max(0, cp - 1));
    return { page: Math.min(604, cp), pct: Math.round((done / 604) * 100) };
  } catch {
    return { page: 1, pct: 0 };
  }
}

function readActiveDuasCount(): number {
  try {
    const raw = localStorage.getItem('yaqeen_personal_duas');
    if (!raw) return 0;
    const list = JSON.parse(raw) as { answered?: boolean }[];
    return Array.isArray(list) ? list.filter((d) => !d.answered).length : 0;
  } catch {
    return 0;
  }
}

interface DailySoulPulseProps {
  now: Date;
  todayPrayerLog: Partial<Record<Exclude<PrayerKey, 'sunrise'>, PrayerLogStatus>>;
  onOpenSerenity: () => void;
  onNavigate: (
    route: AppRoute,
    options?: {
      habitsTab?: HabitsSubTab;
    }
  ) => void;
}

export function DailySoulPulse({
  now,
  todayPrayerLog,
  onOpenSerenity,
  onNavigate,
}: DailySoulPulseProps) {
  const dateKey = getDateKey(now);
  const [deedStore, setDeedStore] = useState<DeedStore>(() => loadDeedStore());

  const dayOfYear = useMemo(() => {
    const start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now.getTime() - start.getTime()) / (24 * 3600 * 1000));
  }, [dateKey]);

  const todayDeed = GOOD_DEEDS[dayOfYear % GOOD_DEEDS.length];
  const deedDoneToday = deedStore.completedDates.includes(dateKey);

  const toggleDeedToday = () => {
    const nextDates = deedDoneToday
      ? deedStore.completedDates.filter((d) => d !== dateKey)
      : [...deedStore.completedDates, dateKey];
    const next = { completedDates: nextDates };
    setDeedStore(next);
    try {
      localStorage.setItem(LS_DEED_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const deedStreak = useMemo(() => {
    let streak = 0;
    const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (!deedStore.completedDates.includes(getDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (deedStore.completedDates.includes(getDateKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }, [deedStore.completedDates, dateKey]);

  const prayersDone = (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).filter(
    (p) => (todayPrayerLog[p] ?? 'none') !== 'none'
  ).length;

  const khatmah = readKhatmahMeta();
  const activeDuas = readActiveDuasCount();

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Daily Good Deed Challenge Card */}
      <div className="lg:col-span-5 rounded-2xl bg-[#FBF6EA] dark:bg-[#17150F] border border-[#C9B382]/45 p-5 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>غرس اليوم · عمل يسير وأجر عظيم</span>
            </div>
            <h3 className="mt-1.5 text-base font-semibold text-[#181A18] dark:text-[#F5EFE0]">
              {todayDeed.title}
            </h3>
            <p className="mt-1 text-xs text-[#5A5343] dark:text-[#CFC6B2] leading-relaxed">
              {todayDeed.desc}
            </p>
          </div>
          {deedStreak > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#9A7B3E]/15 text-[#8C6C2F] dark:text-[#E2C27A] text-[11px] font-semibold tabular-nums shrink-0">
              <Flame className="w-3 h-3" />
              <span>{toArabicIndic(deedStreak)}</span>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={toggleDeedToday}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors self-start ${
            deedDoneToday
              ? 'bg-[#14533C] text-white'
              : 'bg-white dark:bg-[#0D1412] text-[#14533C] dark:text-[#66C7A3] border border-[#C9B382]/55 hover:bg-[#14533C] hover:text-white'
          }`}
        >
          {deedDoneToday ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
          <span>{deedDoneToday ? 'تمت بحمد الله' : 'سأنجزها اليوم'}</span>
        </button>
      </div>

      {/* Live Spiritual Rhythm Metrics (read straight from local device state) */}
      <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('habits', { habitsTab: 'prayers' })}
          className="text-right rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 hover:border-[#14533C]/40 transition-colors flex flex-col justify-between gap-3"
        >
          <CalendarCheck2 className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3]" />
          <div>
            <div className="text-xl font-bold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
              {toArabicIndic(prayersDone)} / ٥
            </div>
            <div className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
              صلوات اليوم
            </div>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#ECE8E0] dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#14533C] dark:bg-[#5DC69F] transition-all"
              style={{ width: `${(prayersDone / 5) * 100}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('mushaf')}
          className="text-right rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 hover:border-[#14533C]/40 transition-colors flex flex-col justify-between gap-3"
        >
          <BookOpen className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3]" />
          <div>
            <div className="text-xl font-bold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
              {toArabicIndic(khatmah.pct)}٪
            </div>
            <div className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
              الختمة · ص {toArabicIndic(khatmah.page)}
            </div>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#ECE8E0] dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#9A7B3E] dark:bg-[#D4B46E] transition-all"
              style={{ width: `${khatmah.pct}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('habits', { habitsTab: 'journal' })}
          className="text-right rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 hover:border-[#14533C]/40 transition-colors flex flex-col justify-between gap-3"
        >
          <Heart className="w-4 h-4 text-[#9A7B3E] dark:text-[#E2C27A]" />
          <div>
            <div className="text-xl font-bold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
              {toArabicIndic(activeDuas)}
            </div>
            <div className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
              أدعية في دفترك
            </div>
          </div>
          <span className="text-[10px] font-medium text-[#14533C] dark:text-[#66C7A3]">
            افتح الدفتر ←
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSerenity}
          className="text-right rounded-2xl bg-[#14533C] text-white border border-[#14533C] p-4 hover:bg-[#0f422f] transition-colors flex flex-col justify-between gap-3"
        >
          <Wind className="w-4 h-4 text-[#E2C27A]" />
          <div>
            <div className="text-base font-bold leading-snug">
              غرفة السكينة
            </div>
            <div className="text-[11px] text-white/80 mt-0.5">
              تنفس · ذكر · مطر
            </div>
          </div>
          <span className="text-[10px] font-medium text-[#FFE4A8]">
            ابدأ جلسة ←
          </span>
        </button>
      </div>
    </section>
  );
}
