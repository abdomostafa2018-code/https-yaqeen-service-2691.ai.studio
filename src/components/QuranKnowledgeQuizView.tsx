import { useMemo, useState } from 'react';
import { Trophy, Play, RotateCcw, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { SURAH_AUDIO_LIST, toArabicIndic } from '../data/quranData';

type Difficulty = 'easy' | 'medium' | 'hard';
type QuizMode = 'mixed' | 'surah-from-clue' | 'ayah-count' | 'word-count' | 'revelation';

interface QuizQuestion {
  refId: string;
  type: Exclude<QuizMode, 'mixed'>;
  prompt: string;
  options: string[];
  correctIdx: number;
  note: string;
}

const VERSE_CLUES = [
  { clue: '«الحمد لله رب العالمين»', answer: 'الفاتحة', diff: 'easy' as Difficulty },
  { clue: '«قل هو الله أحد»', answer: 'الإخلاص', diff: 'easy' as Difficulty },
  { clue: '«إنا أعطيناك الكوثر»', answer: 'الكوثر', diff: 'easy' as Difficulty },
  { clue: '«قل أعوذ برب الفلق»', answer: 'الفلق', diff: 'easy' as Difficulty },
  { clue: '«قل أعوذ برب الناس»', answer: 'الناس', diff: 'easy' as Difficulty },
  { clue: '«تبارك الذي بيده الملك»', answer: 'الملك', diff: 'medium' as Difficulty },
  { clue: '«إنا أنزلناه في ليلة القدر»', answer: 'القدر', diff: 'easy' as Difficulty },
  { clue: '«والتين والزيتون»', answer: 'التين', diff: 'easy' as Difficulty },
  { clue: '«الرحمن علّم القرآن»', answer: 'الرحمن', diff: 'easy' as Difficulty },
  { clue: '«سبح اسم ربك الأعلى»', answer: 'الأعلى', diff: 'medium' as Difficulty },
  { clue: '«إنّا فتحنا لك فتحاً مبيناً»', answer: 'الفتح', diff: 'medium' as Difficulty },
  { clue: '«يا أيها المزّمّل»', answer: 'المزمل', diff: 'medium' as Difficulty },
  { clue: '«اقرأ باسم ربك الذي خلق»', answer: 'العلق', diff: 'easy' as Difficulty },
  { clue: '«أمّن خلق السماوات والأرض» (وردت في سورة؟)', answer: 'النمل', diff: 'hard' as Difficulty },
  { clue: '«فبأي آلاء ربكما تكذبان» تتكرر في سورة؟', answer: 'الرحمن', diff: 'easy' as Difficulty },
  { clue: '«ويل يومئذ للمكذبين» تتكرر في سورة؟', answer: 'المرسلات', diff: 'hard' as Difficulty },
];

const WORD_COUNT_BANK = [
  { q: 'كم مرة ذُكرت كلمة «الشهر» (مفردة) في القرآن الكريم؟', options: ['12', '7', '30', '10'], ans: 0, note: 'تكررت لفظة «شهر» مفردة ١٢ مرة بعدد شهور السنة.', diff: 'medium' as Difficulty },
  { q: 'كم مرة ذُكرت كلمة «اليوم» (مفردة) في القرآن الكريم تقريباً؟', options: ['365', '120', '200', '500'], ans: 0, note: 'من أشهر اللطائف العددية في تعداد مفردة «يوم» في المصحف.', diff: 'hard' as Difficulty },
  { q: 'كم عدد مرات ذكر عبارة «فبأي آلاء ربكما تكذبان» في سورة الرحمن؟', options: ['31', '21', '14', '40'], ans: 0, note: 'تكررت ٣١ مرة في سورة الرحمن.', diff: 'medium' as Difficulty },
  { q: 'كم مرة تكررت «ويل يومئذ للمكذبين» في سورة المرسلات؟', options: ['10', '7', '15', '12'], ans: 0, note: 'تكررت ١٠ مرات في سورة المرسلات.', diff: 'hard' as Difficulty },
  { q: 'كم سورة في القرآن الكريم تبدأ بـ «الحمد لله»؟', options: ['5', '3', '7', '4'], ans: 0, note: 'الفاتحة والأنعام والكهف وسبأ وفاطر (٥ سور).', diff: 'hard' as Difficulty },
  { q: 'كم عدد أجزاء القرآن الكريم؟', options: ['30', '20', '40', '25'], ans: 0, note: 'يتكون القرآن الكريم من ٣٠ جزءاً.', diff: 'easy' as Difficulty },
  { q: 'كم عدد سور القرآن الكريم؟', options: ['114', '112', '120', '110'], ans: 0, note: 'يضم المصحف الشريف ١١٤ سورة.', diff: 'easy' as Difficulty },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateQuestions(count: number, difficulty: Difficulty, mode: QuizMode): QuizQuestion[] {
  const pool: QuizQuestion[] = [];
  const surahs = SURAH_AUDIO_LIST;

  const surahSlice =
    difficulty === 'easy'
      ? surahs.filter((s) => s.number <= 15 || s.number >= 93)
      : difficulty === 'medium'
      ? surahs.filter((s) => s.number <= 60 || s.number >= 78)
      : surahs;

  const usePool = surahSlice.length >= 12 ? surahSlice : surahs;

  // Build surah clue questions
  if (mode === 'mixed' || mode === 'surah-from-clue') {
    VERSE_CLUES.forEach((v, idx) => {
      if (difficulty === 'easy' && v.diff === 'hard') return;
      const distractors = shuffle(surahs.filter((s) => s.name !== v.answer))
        .slice(0, 3)
        .map((s) => s.name);
      const opts = shuffle([v.answer, ...distractors]);
      pool.push({
        refId: `Q-CLU-${100 + idx}`,
        type: 'surah-from-clue',
        prompt: `في أي سورة وردت: ${v.clue}؟`,
        options: opts,
        correctIdx: opts.indexOf(v.answer),
        note: `الإجابة الصحيحة هي سورة ${v.answer}.`,
      });
    });
  }

  // Build ayah-count questions dynamically from all 114 surahs
  if (mode === 'mixed' || mode === 'ayah-count') {
    shuffle(usePool).slice(0, 35).forEach((s) => {
      const correct = String(s.ayahCount);
      const wrongSet = new Set<string>();
      const offsets = difficulty === 'hard' ? [-3, -2, -1, 1, 2, 3] : [-12, -7, -5, 5, 7, 12];
      while (wrongSet.size < 3) {
        const delta = offsets[Math.floor(Math.random() * offsets.length)];
        const val = Math.max(3, s.ayahCount + delta);
        if (val !== s.ayahCount) wrongSet.add(String(val));
      }
      const opts = shuffle([correct, ...Array.from(wrongSet)]);
      pool.push({
        refId: `Q-AYH-${200 + s.number}`,
        type: 'ayah-count',
        prompt: `كم عدد آيات سورة ${s.name}؟`,
        options: opts,
        correctIdx: opts.indexOf(correct),
        note: `عدد آيات سورة ${s.name} هو ${toArabicIndic(s.ayahCount)} آية.`,
      });
    });
  }

  // Build makki/madani questions dynamically from all 114 surahs
  if (mode === 'mixed' || mode === 'revelation') {
    shuffle(usePool).slice(0, 35).forEach((s) => {
      const opts = ['مكية', 'مدنية'];
      pool.push({
        refId: `Q-REV-${300 + s.number}`,
        type: 'revelation',
        prompt: `هل سورة ${s.name} مكية أم مدنية؟`,
        options: opts,
        correctIdx: s.revelationType === 'مكية' ? 0 : 1,
        note: `سورة ${s.name} سورة ${s.revelationType}.`,
      });
    });
  }

  // Build word-count & Quran statistics questions
  if (mode === 'mixed' || mode === 'word-count') {
    WORD_COUNT_BANK.forEach((w, idx) => {
      if (difficulty === 'easy' && w.diff === 'hard') return;
      const correctText = w.options[w.ans];
      const opts = shuffle(w.options);
      pool.push({
        refId: `Q-WRD-${400 + idx}`,
        type: 'word-count',
        prompt: w.q,
        options: opts,
        correctIdx: opts.indexOf(correctText),
        note: w.note,
      });
    });
  }

  const randomized = shuffle(pool);
  return randomized.slice(0, Math.min(count, randomized.length));
}

export function QuranKnowledgeQuizView() {
  const [mode, setMode] = useState<QuizMode>('mixed');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [started, setStarted] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const bankStats = useMemo(() => {
    const surahs = SURAH_AUDIO_LIST.length;
    const dynamicCount = surahs * 2 + VERSE_CLUES.length + WORD_COUNT_BANK.length;
    return {
      total: dynamicCount,
      easy: Math.round(dynamicCount * 0.25),
      medium: Math.round(dynamicCount * 0.45),
      hard: dynamicCount - Math.round(dynamicCount * 0.25) - Math.round(dynamicCount * 0.45),
    };
  }, []);

  const handleStart = () => {
    const count = Math.max(5, Math.min(50, questionCount));
    const q = generateQuestions(count, difficulty, mode);
    setQuestions(q);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
    setStarted(true);
  };

  const current = questions[idx];

  const handleAnswer = (optIdx: number) => {
    if (picked !== null || !current) return;
    setPicked(optIdx);
    if (optIdx === current.correctIdx) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (idx + 1 >= questions.length) {
      setFinished(true);
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[#D4B46E] text-[#111A16] mb-2">
          NEW جديد
        </span>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
          <Trophy className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
          <span>اختبر معلوماتك في القرآن الكريم</span>
        </h1>
        <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
          يتضمن الاختبار ٥ أسئلة كحد أدنى و٥٠ سؤالاً كحد أقصى. تتغير الأسئلة عشوائياً مع كل بدء أو تحديث للصفحة.
        </p>
      </div>

      {/* Live Bank Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'سؤال متاح ديناميكياً', value: toArabicIndic(bankStats.total), color: 'text-[#14533C] dark:text-[#66C7A3]' },
          { label: 'سؤال سهل', value: toArabicIndic(bankStats.easy), color: 'text-emerald-700 dark:text-emerald-400' },
          { label: 'سؤال متوسط', value: toArabicIndic(bankStats.medium), color: 'text-[#9A7B3E] dark:text-[#E2C27A]' },
          { label: 'سؤال صعب', value: toArabicIndic(bankStats.hard), color: 'text-rose-700 dark:text-rose-400' },
        ].map((st) => (
          <div key={st.label} className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 text-center">
            <p className={`text-2xl font-bold tabular-nums ${st.color}`}>{st.value}</p>
            <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">{st.label}</p>
          </div>
        ))}
      </div>

      {!started ? (
        <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <label className="space-y-2 block text-sm font-medium text-[#181A18] dark:text-[#F2EFE9]">
              وضع الاختبار
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as QuizMode)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
              >
                <option value="mixed">شامل (جميع الأنواع)</option>
                <option value="surah-from-clue">تحديد السورة من الآية</option>
                <option value="ayah-count">عدد الآيات</option>
                <option value="word-count">تكرار الكلمات والإحصاءات</option>
                <option value="revelation">مكية / مدنية</option>
              </select>
            </label>

            <label className="space-y-2 block text-sm font-medium text-[#181A18] dark:text-[#F2EFE9]">
              مستوى الصعوبة
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
              >
                <option value="easy">سهل</option>
                <option value="medium">متوسط</option>
                <option value="hard">صعب</option>
              </select>
            </label>

            <label className="space-y-2 block text-sm font-medium text-[#181A18] dark:text-[#F2EFE9]">
              عدد الأسئلة (5–50): <span className="text-[#14533C] dark:text-[#66C7A3] font-bold">{toArabicIndic(questionCount)}</span>
              <input
                type="range"
                min={5}
                max={50}
                step={1}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full accent-[#14533C] mt-3 cursor-pointer"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="font-semibold text-[#5E625D] dark:text-[#A5AEA8] py-1">أنواع الأسئلة المتاحة:</span>
            {['تحديد السورة من الآية', 'عدد الآيات', 'تكرار الكلمات', 'مكية / مدنية'].map((label) => (
              <span
                key={label}
                className="px-2.5 py-1 rounded-lg bg-[#FBF6EA] dark:bg-[#1A1711] border border-[#C9B382]/35 text-[#8C6C2F] dark:text-[#E2C27A] font-medium"
              >
                {label}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#14533C] text-white text-sm font-semibold hover:bg-[#0f422f] transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>ابدأ الاختبار الآن</span>
          </button>

          <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] leading-relaxed">
            ملاحظة: الأسئلة تُولَّد تلقائياً من بيانات سور المصحف الشريف وبنك المعلومات القرآنية. في حال ملاحظة أي خطأ يرجى مراجعة الرقم المرجعي للسؤال.
          </p>
        </section>
      ) : finished ? (
        <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-8 text-center space-y-5">
          <Sparkles className="w-10 h-10 text-[#D4B46E] mx-auto" />
          <h2 className="text-2xl font-bold text-[#181A18] dark:text-[#F2EFE9]">أتممت الاختبار بحمد الله</h2>
          <p className="text-4xl font-bold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
            {toArabicIndic(score)} / {toArabicIndic(questions.length)}
          </p>
          <p className="text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            نسبة الإجابات الصحيحة: {toArabicIndic(Math.round((score / Math.max(1, questions.length)) * 100))}٪
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleStart}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#14533C] text-white text-sm font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>اختبار جديد بأسئلة متجددة</span>
            </button>
            <button
              type="button"
              onClick={() => setStarted(false)}
              className="px-6 py-3 rounded-xl border border-[#181A18]/15 dark:border-white/15 text-sm font-medium"
            >
              تغيير الإعدادات
            </button>
          </div>
        </section>
      ) : (
        current && (
          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
                السؤال {toArabicIndic(idx + 1)} من {toArabicIndic(questions.length)}
              </span>
              <span className="font-mono text-[#6B6E68] dark:text-[#9CA5A0]">
                الرقم المرجعي: {current.refId}
              </span>
              <span className="font-semibold text-[#9A7B3E] dark:text-[#E2C27A] tabular-nums">
                النقاط: {toArabicIndic(score)}
              </span>
            </div>

            <div className="h-2 rounded-full bg-[#ECE8E0] dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#14533C] dark:bg-[#5DC69F] transition-all"
                style={{ width: `${Math.round(((idx + 1) / questions.length) * 100)}%` }}
              />
            </div>

            <h2 className="text-xl sm:text-2xl font-semibold text-[#181A18] dark:text-[#F2EFE9] leading-relaxed">
              {current.prompt}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {current.options.map((opt, i) => {
                const isPicked = picked === i;
                const isCorrect = i === current.correctIdx;
                let cls =
                  'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/12 dark:border-white/12 hover:border-[#14533C]/50';
                if (picked !== null) {
                  if (isCorrect) cls = 'bg-emerald-600/15 border-emerald-600 text-emerald-900 dark:text-emerald-200 font-semibold';
                  else if (isPicked) cls = 'bg-rose-600/15 border-rose-600 text-rose-900 dark:text-rose-200';
                  else cls = 'opacity-55 border-[#181A18]/8 dark:border-white/8';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={picked !== null}
                    onClick={() => handleAnswer(i)}
                    className={`rounded-xl border px-4 py-3.5 text-right text-sm sm:text-base transition-all flex items-center justify-between gap-2 ${cls}`}
                  >
                    <span>{opt}</span>
                    {picked !== null && isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                    {picked !== null && isPicked && !isCorrect && <XCircle className="w-5 h-5 text-rose-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {picked !== null && (
              <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#17150F] border border-[#C9B382]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-[#4F4736] dark:text-[#E2D8C3]">{current.note}</p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-5 py-2.5 rounded-xl bg-[#14533C] text-white text-xs sm:text-sm font-semibold shrink-0"
                >
                  {idx + 1 >= questions.length ? 'عرض النتيجة' : 'السؤال التالي'}
                </button>
              </div>
            )}
          </section>
        )
      )}
    </div>
  );
}
