import { useState, useEffect } from 'react';
import { BookOpen, CheckCircle2, Circle, Layers, CalendarCheck2, ChevronLeft } from 'lucide-react';
import { toArabicIndic } from '../data/quranData';

interface LearnPlan {
  id: string;
  title: string;
  duration: string;
  dailyGoal: string;
  description: string;
  totalSteps: number;
}

interface QuranTopic {
  id: string;
  title: string;
  summary: string;
  surahs: { num: number; name: string; note: string }[];
}

const LEARNING_PLANS: LearnPlan[] = [
  {
    id: 'amma-plan',
    title: 'حفظ جزء عمّ كاملاً في ٣٠ يوماً',
    duration: '٣٠ يوماً',
    dailyGoal: 'نصف صفحة أو سورة قصيرة يومياً',
    description: 'خطة لطيفة ومناسبة للمبتدئين والأبناء لبناء عادة الحفظ والمراجعة اليومية بعد الفجر.',
    totalSteps: 30,
  },
  {
    id: 'fatihah-reflection',
    title: 'تدبر وفهم السبع المثاني وقصار السور',
    duration: '١٤ يوماً',
    dailyGoal: 'سورة واحدة مع قراءة معانيها',
    description: 'تساعدك على زيادة الخشوع في الصلوات اليومية بفهم معاني السور التي تقرؤها دائماً.',
    totalSteps: 14,
  },
  {
    id: 'baqarah-plan',
    title: 'تلاوة وحفظ سورة البقرة بالتدرّج',
    duration: '٤٨ يوماً',
    dailyGoal: 'صفحة واحدة يومياً (٥ أيام أسبوعياً + يومان مراجعة)',
    description: 'منهج متوازن يجمع بين الثبات اليومي ومراجعة الصفحات السابقة حتى تترسّخ في القلب.',
    totalSteps: 48,
  },
  {
    id: 'kahf-friday',
    title: 'ورد سورة الكهف والملك والسجدة',
    duration: '١٠ أسابيع',
    dailyGoal: 'مقطع واحد أسبوعياً مع الاستماع والتكرار',
    description: 'تركيز على السور ذات الفضائل اليومية والأسبوعية في حياة المسلم.',
    totalSteps: 10,
  },
];

const QURAN_TOPICS: QuranTopic[] = [
  {
    id: 'tawhid',
    title: 'التوحيد ومعرفة الله وأسمائه',
    summary: 'الآيات والسور التي ترسخ اليقين بعظمة الله ورحمته وربوبيته.',
    surahs: [
      { num: 1, name: 'الفاتحة', note: 'أمّ الكتاب ومحور العبادة والاستعانة' },
      { num: 112, name: 'الإخلاص', note: 'تعدل ثلث القرآن في بيان صفة الرحمن' },
      { num: 59, name: 'الحشر', note: 'خواتيمها جامعة لأسماء الله الحسنى' },
    ],
  },
  {
    id: 'patience',
    title: 'الصبر والسكينة وتفريج الكرب',
    summary: 'سور تواسي القلوب المتعبة وتبشّر باليسر بعد العسر.',
    surahs: [
      { num: 93, name: 'الضحى', note: 'تثبيت القلب وتذكيره بنعم الله' },
      { num: 94, name: 'الشرح', note: 'مع كل عسر يسران' },
      { num: 12, name: 'يوسف', note: 'أعظم قصة في الصبر والعفو وحسن العاقبة' },
    ],
  },
  {
    id: 'ethics',
    title: 'الأخلاق وبناء الأسرة وبر الوالدين',
    summary: 'منهج عملي لتقويم اللسان والوفاء وبر الوالدين وحسن الجوار.',
    surahs: [
      { num: 31, name: 'لقمان', note: 'وصايا أبوية جامعة في التربية والأخلاق' },
      { num: 49, name: 'الحجرات', note: 'دستور الآداب الاجتماعية وحفظ اللسان' },
      { num: 17, name: 'الإسراء', note: 'آيات البر والعدل والرحمة بالوالدين' },
    ],
  },
  {
    id: 'hereafter',
    title: 'الدار الآخرة والحساب والجنة',
    summary: 'مواضيع تُحيي القلب وتذكّر بقيمة العمل الصالح في هذه الحياة.',
    surahs: [
      { num: 67, name: 'الملك', note: 'سورة منجية تُقرأ كل ليلة قبل النوم' },
      { num: 56, name: 'الواقعة', note: 'مشاهد يوم القيامة وأصناف الناس' },
      { num: 55, name: 'الرحمن', note: 'تعداد النعم ووصف الجنتين' },
    ],
  },
];

const PLAN_LS_KEY = 'yaqeen_learn_plans_progress_v1';

interface LearnQuranViewProps {
  onOpenSurah: (surahNumber: number) => void;
}

export function LearnQuranView({ onOpenSurah }: LearnQuranViewProps) {
  const [tab, setTab] = useState<'plans' | 'topics'>('plans');
  const [progress, setProgress] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem(PLAN_LS_KEY) || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(PLAN_LS_KEY, JSON.stringify(progress));
    } catch {
      // ignore
    }
  }, [progress]);

  const bumpStep = (plan: LearnPlan, delta: number) => {
    setProgress((prev) => ({
      ...prev,
      [plan.id]: Math.max(0, Math.min(plan.totalSteps, (prev[plan.id] ?? 0) + delta)),
    }));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[#D4B46E] text-[#111A16] mb-2">
            NEW جديد
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
            <span>تعلم القرآن الكريم</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            خطط تعلم وحفظ منظّمة ومواضيع القرآن الكريم مرتّبة للتدبر والعمل.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#EDE9E0] dark:bg-white/10 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('plans')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              tab === 'plans'
                ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                : 'text-[#575A55] dark:text-[#B4B9B3]'
            }`}
          >
            <CalendarCheck2 className="w-4 h-4" />
            <span>خطط تعلم القرآن</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('topics')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              tab === 'topics'
                ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                : 'text-[#575A55] dark:text-[#B4B9B3]'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>مواضيع القرآن</span>
          </button>
        </div>
      </div>

      {tab === 'plans' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LEARNING_PLANS.map((plan) => {
            const done = progress[plan.id] ?? 0;
            const pct = Math.round((done / plan.totalSteps) * 100);
            const completed = done >= plan.totalSteps;
            return (
              <div
                key={plan.id}
                className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">{plan.duration}</span>
                    <span className="text-[#14533C] dark:text-[#66C7A3] font-semibold tabular-nums">
                      {toArabicIndic(done)} / {toArabicIndic(plan.totalSteps)} ({toArabicIndic(pct)}٪)
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">{plan.title}</h2>
                  <p className="text-xs font-medium text-[#14533C] dark:text-[#66C7A3]">الورد اليومي: {plan.dailyGoal}</p>
                  <p className="text-sm text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">{plan.description}</p>
                </div>

                <div className="space-y-3">
                  <div className="h-2 rounded-full bg-[#ECE8E0] dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#14533C] dark:bg-[#5DC69F] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={completed}
                      onClick={() => bumpStep(plan, 1)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] disabled:opacity-50"
                    >
                      {completed ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                      <span>{completed ? 'اكتملت الخطة بحمد الله' : 'أتممت ورد اليوم (+١)'}</span>
                    </button>
                    {done > 0 && (
                      <button
                        type="button"
                        onClick={() => bumpStep(plan, -1)}
                        className="px-3 py-2 rounded-xl border border-[#181A18]/12 dark:border-white/12 text-xs font-medium"
                      >
                        تراجع
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {QURAN_TOPICS.map((topic) => (
            <section
              key={topic.id}
              className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-4"
            >
              <div>
                <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">{topic.title}</h2>
                <p className="mt-1 text-sm text-[#5E625D] dark:text-[#A5AEA8]">{topic.summary}</p>
              </div>
              <div className="space-y-2">
                {topic.surahs.map((s) => (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => onOpenSurah(s.num)}
                    className="w-full text-right rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 hover:border-[#14533C]/45 px-4 py-3 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#14533C] dark:text-[#84D4B5]">
                        سورة {s.name}
                      </p>
                      <p className="text-xs text-[#5E625D] dark:text-[#A5AEA8]">{s.note}</p>
                    </div>
                    <ChevronLeft className="w-4 h-4 text-[#8E928C] shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
