import { useMemo, useState } from 'react';
import { Award, CheckCircle2, XCircle, Flame, CalendarDays } from 'lucide-react';
import { toArabicIndic } from '../data/quranData';
import { getDateKey } from '../utils/hijriCalendar';

interface RamadanQuestion {
  day: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const RAMADAN_QUESTIONS: RamadanQuestion[] = [
  {
    day: 1,
    question: 'في أي سنة هجرية فُرض صيام شهر رمضان المبارك؟',
    options: ['السنة الأولى للهجرة', 'السنة الثانية للهجرة', 'السنة الثالثة للهجرة', 'السنة الخامسة للهجرة'],
    correctIndex: 1,
    explanation: 'فُرض صيام شهر رمضان في شهر شعبان من السنة الثانية للهجرة.',
  },
  {
    day: 2,
    question: 'ما هي السورة التي تُلقّب بـ «عروس القرآن» أو «قلب القرآن»؟',
    options: ['سورة الفاتحة / الإخلاص', 'سورة الرحمن / يس', 'سورة الكهف / الملك', 'سورة البقرة / آل عمران'],
    correctIndex: 1,
    explanation: 'اشتهرت سورة الرحمن بلقب عروس القرآن وسورة يس بلقب قلب القرآن في الأثر الشائع.',
  },
  {
    day: 3,
    question: 'كم عدد أجزاء القرآن الكريم؟',
    options: ['٢٠ جزءاً', '٢٨ جزءاً', '٣٠ جزءاً', '٦٠ جزءاً'],
    correctIndex: 2,
    explanation: 'القرآن الكريم مقسم إلى ٣٠ جزءاً و٦٠ حزباً و١١٤ سورة.',
  },
  {
    day: 4,
    question: 'أي غزوة وقعت في السابع عشر من رمضان في السنة الثانية للهجرة؟',
    options: ['غزوة أحد', 'غزوة بدر الكبرى', 'غزوة الخندق', 'غزوة خيبر'],
    correctIndex: 1,
    explanation: 'غزوة بدر الكبرى سماها الله «يوم الفرقان» ووقعت في ١٧ رمضان سنة ٢ هـ.',
  },
  {
    day: 5,
    question: 'ما هي الليلة التي أُنزل فيها القرآن الكريم جملةً واحدة إلى السماء الدنيا؟',
    options: ['ليلة الإسراء والمعراج', 'ليلة النصف من شعبان', 'ليلة القدر', 'أول ليلة من رمضان'],
    correctIndex: 2,
    explanation: 'قال تعالى: ﴿إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ﴾ وهي خير من ألف شهر.',
  },
  {
    day: 6,
    question: 'ما حكم من أكل أو شرب ناسياً وهو صائم في رمضان؟',
    options: ['يفسد صومه ويقضيه', 'صومه صحيح ويتمه', 'عليه كفارة إطعام مسكين', 'يصوم يومين متتابعين'],
    correctIndex: 1,
    explanation: 'قال النبي ﷺ: «فليتم صومه، فإنما أطعمه الله وسقاه» (متفق عليه).',
  },
  {
    day: 7,
    question: 'ما السورة التي نزلت فيها آية الصيام ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ﴾؟',
    options: ['سورة آل عمران', 'سورة النساء', 'سورة البقرة', 'سورة المائدة'],
    correctIndex: 2,
    explanation: 'وردت آيات الصيام في سورة البقرة بداية من الآية ١٨٣.',
  },
  {
    day: 8,
    question: 'أي باب من أبواب الجنة خُصّص للصائمين؟',
    options: ['باب السلام', 'باب الريان', 'باب الفردوس', 'باب التوبة'],
    correctIndex: 1,
    explanation: 'قال ﷺ: «إن في الجنة باباً يُقال له الريان يدخل منه الصائمون يوم القيامة».',
  },
  {
    day: 9,
    question: 'ما هي السورة التي تخلو من البسملة في بدايتها؟',
    options: ['سورة الأنفال', 'سورة التوبة', 'سورة يونس', 'سورة النمل'],
    correctIndex: 1,
    explanation: 'سورة التوبة هي السورة الوحيدة بدون بسملة، بينما تكررت البسملة مرتين في سورة النمل.',
  },
  {
    day: 10,
    question: 'في أي سنة هجرية كان فتح مكة المكرمة في شهر رمضان؟',
    options: ['السنة السادسة للهجرة', 'السنة السابعة للهجرة', 'السنة الثامنة للهجرة', 'السنة العاشرة للهجرة'],
    correctIndex: 2,
    explanation: 'وقع فتح مكة الأعظم في ٢٠ رمضان من السنة الثامنة للهجرة.',
  },
  {
    day: 11,
    question: 'ما اسم الدعاء الذي علّمه النبي ﷺ للسيدة عائشة إذا وافقت ليلة القدر؟',
    options: ['ربنا آتنا في الدنيا حسنة', 'اللهم إنك عفو تحب العفو فاعف عني', 'اللهم إني أسألك الجنة', 'يا مقلب القلوب'],
    correctIndex: 1,
    explanation: 'رواه الترمذي وصححه: «قولي: اللهم إنك عفو تحب العفو فاعف عني».',
  },
  {
    day: 12,
    question: 'ما هو أجر من صام رمضان ثم أتبعه ستّاً من شوال؟',
    options: ['كصيام شهرين', 'كصيام نصف السنة', 'كصيام الدهر كله', 'كصيام عشرة أشهر'],
    correctIndex: 2,
    explanation: 'قال ﷺ: «من صام رمضان ثم أتبعه ستاً من شوال كان كصيام الدهر» (رواه مسلم).',
  },
];

const LS_KEY = 'yaqeen_ramadan_daily_quiz_v1';

interface QuizRecord {
  dateKey: string;
  questionDay: number;
  selectedIndex: number;
  isCorrect: boolean;
}

interface RamadanQuizStore {
  records: Record<string, QuizRecord>;
}

function loadStore(): RamadanQuizStore {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw) as RamadanQuizStore;
  } catch {
    // ignore
  }
  return { records: {} };
}

export function RamadanQuizPanel() {
  const todayKey = getDateKey(new Date());
  const [store, setStore] = useState<RamadanQuizStore>(() => loadStore());

  // Deterministic question of the day rotating through the bank
  const todayQuestionIndex = useMemo(() => {
    const d = new Date();
    const start = new Date(d.getFullYear(), 0, 1);
    const dayOfYear = Math.floor((d.getTime() - start.getTime()) / (24 * 3600 * 1000));
    return Math.abs(dayOfYear) % RAMADAN_QUESTIONS.length;
  }, [todayKey]);

  const todayQuestion = RAMADAN_QUESTIONS[todayQuestionIndex];
  const todayRecord = store.records[todayKey] ?? null;

  const stats = useMemo(() => {
    const list = Object.values(store.records);
    const correct = list.filter((r) => r.isCorrect).length;
    return { answered: list.length, correct };
  }, [store.records]);

  const handleAnswer = (optionIdx: number) => {
    if (todayRecord) return;
    const rec: QuizRecord = {
      dateKey: todayKey,
      questionDay: todayQuestion.day,
      selectedIndex: optionIdx,
      isCorrect: optionIdx === todayQuestion.correctIndex,
    };
    const next: RamadanQuizStore = {
      records: { ...store.records, [todayKey]: rec },
    };
    setStore(next);
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
            <Award className="w-6 h-6 text-[#9A7B3E] dark:text-[#E2C27A]" />
            <span>مسابقة رمضان اليومية</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            سؤال جديد واحد كل يوم — أجب عنه واجمع نقاط معرفتك الإسلامية مع الشرح العلمي.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs shrink-0">
          <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/40 px-4 py-2 text-center">
            <div className="inline-flex items-center gap-1 text-[#9A7B3E] dark:text-[#E2C27A]">
              <Flame className="w-3.5 h-3.5" />
              <span>إجابات صحيحة</span>
            </div>
            <div className="text-lg font-bold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
              {toArabicIndic(stats.correct)} / {toArabicIndic(stats.answered)}
            </div>
          </div>
        </div>
      </div>

      {/* Today's Featured Question Card */}
      <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#C9B382]/40 p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-lg bg-[#14533C]/10 text-[#14533C] dark:bg-[#5DC69F]/15 dark:text-[#66C7A3]">
            <CalendarDays className="w-3.5 h-3.5" />
            <span>سؤال اليوم ({toArabicIndic(todayQuestion.day)})</span>
          </span>
          <span className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
            {todayRecord ? 'أجبت عن سؤال اليوم ✓' : 'متاح للإجابة الآن'}
          </span>
        </div>

        <h2 className="text-xl sm:text-2xl font-semibold text-[#181A18] dark:text-[#F2EFE9] leading-relaxed">
          {todayQuestion.question}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {todayQuestion.options.map((opt, idx) => {
            const isChosen = todayRecord?.selectedIndex === idx;
            const isCorrect = idx === todayQuestion.correctIndex;
            let cls =
              'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/12 dark:border-white/12 hover:border-[#14533C]/50 text-[#181A18] dark:text-[#F2EFE9]';
            if (todayRecord) {
              if (isCorrect) {
                cls =
                  'bg-[#14533C] text-white border-[#14533C] dark:bg-[#1E5C46] dark:border-[#66C7A3]';
              } else if (isChosen && !isCorrect) {
                cls =
                  'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border-rose-400';
              } else {
                cls =
                  'bg-[#F8F6F1]/60 dark:bg-[#0D1412]/50 border-[#181A18]/8 dark:border-white/8 text-[#6B6E68] dark:text-[#8E9691] opacity-75';
              }
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={Boolean(todayRecord)}
                onClick={() => handleAnswer(idx)}
                className={`text-right px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors flex items-center justify-between gap-2 ${cls}`}
              >
                <span>{opt}</span>
                {todayRecord && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                {todayRecord && isChosen && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>

        {todayRecord && (
          <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/40 p-4 space-y-1 animate-fade-in">
            <p className="text-sm font-semibold text-[#14533C] dark:text-[#66C7A3]">
              {todayRecord.isCorrect ? 'إجابة صحيحة! أحسنت وبارك الله فيك.' : 'إجابة غير صحيحة — إليك الفائدة:'}
            </p>
            <p className="text-xs sm:text-sm text-[#4F4736] dark:text-[#DFD5BE] leading-relaxed">
              {todayQuestion.explanation}
            </p>
            <p className="text-[11px] text-[#8C7B52] dark:text-[#C5B488] pt-1">
              عد غداً للإجابة عن سؤال المسابقة الجديد.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
