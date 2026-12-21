import { useMemo, useState } from 'react';
import { Award, CheckCircle2, XCircle, RotateCcw, ArrowLeft } from 'lucide-react';
import { QUIZ_QUESTIONS, QUIZ_TOPICS, type QuizQuestion, type QuizTopic } from '../data/quizData';
import { toArabicIndic } from '../data/quranData';

const LS_KEY = 'yaqeen_quiz_stats_v1';

interface QuizStats {
  bestScorePct: number;
  totalAnswered: number;
  totalCorrect: number;
  currentStreak: number;
}

function loadStats(): QuizStats {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return { bestScorePct: 0, totalAnswered: 0, totalCorrect: 0, currentStreak: 0 };
    const p = JSON.parse(raw) as Partial<QuizStats>;
    return {
      bestScorePct: Number(p.bestScorePct) || 0,
      totalAnswered: Number(p.totalAnswered) || 0,
      totalCorrect: Number(p.totalCorrect) || 0,
      currentStreak: Number(p.currentStreak) || 0,
    };
  } catch {
    return { bestScorePct: 0, totalAnswered: 0, totalCorrect: 0, currentStreak: 0 };
  }
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function IslamicQuizPanel() {
  const [topic, setTopic] = useState<QuizTopic>('الكل');
  const [deck, setDeck] = useState<QuizQuestion[]>(() => shuffle(QUIZ_QUESTIONS).slice(0, 8));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [finished, setFinished] = useState(false);
  const [stats, setStats] = useState<QuizStats>(() => loadStats());

  const saveStats = (next: QuizStats) => {
    setStats(next);
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const startRound = (nextTopic: QuizTopic = topic) => {
    const pool =
      nextTopic === 'الكل'
        ? QUIZ_QUESTIONS
        : QUIZ_QUESTIONS.filter((q) => q.topic === nextTopic);
    setTopic(nextTopic);
    setDeck(shuffle(pool).slice(0, Math.min(pool.length, nextTopic === 'الكل' ? 8 : 5)));
    setIndex(0);
    setPicked(null);
    setSessionCorrect(0);
    setFinished(false);
  };

  const current = deck[index];

  const handleAnswer = (optIdx: number) => {
    if (picked !== null || !current) return;
    setPicked(optIdx);
    const isCorrect = optIdx === current.correctIndex;
    if (isCorrect) setSessionCorrect((c) => c + 1);

    const nextStats: QuizStats = {
      bestScorePct: stats.bestScorePct,
      totalAnswered: stats.totalAnswered + 1,
      totalCorrect: stats.totalCorrect + (isCorrect ? 1 : 0),
      currentStreak: isCorrect ? stats.currentStreak + 1 : 0,
    };
    saveStats(nextStats);
  };

  const handleNext = () => {
    if (index + 1 >= deck.length) {
      const pct = Math.round((sessionCorrect / Math.max(1, deck.length)) * 100);
      saveStats({
        ...stats,
        bestScorePct: Math.max(stats.bestScorePct, pct),
      });
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
  };

  const sessionPct = useMemo(
    () => Math.round((sessionCorrect / Math.max(1, deck.length)) * 100),
    [sessionCorrect, deck.length]
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Topic Picker & Stats Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {QUIZ_TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => startRound(t)}
              className={`text-xs sm:text-sm font-medium px-3.5 py-2 rounded-lg border transition-colors ${
                topic === t
                  ? 'bg-[#14533C] text-white border-[#14533C]'
                  : 'bg-white dark:bg-[#121A17] border-[#181A18]/12 dark:border-white/12 text-[#4F534E] dark:text-[#B9BFBA]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
          <span className="px-3 py-1.5 rounded-lg bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/40 text-[#8C6C2F] dark:text-[#E2C27A]">
            أفضل نتيجة: {toArabicIndic(stats.bestScorePct)}٪
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 text-[#4F534E] dark:text-[#B9BFBA]">
            الإجابات الصحيحة المتتالية: {toArabicIndic(stats.currentStreak)}
          </span>
        </div>
      </div>

      {/* Quiz Card */}
      <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8 max-w-3xl mx-auto">
        {finished ? (
          <div className="text-center space-y-5 py-6">
            <div className="w-16 h-16 rounded-2xl bg-[#14533C]/10 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center mx-auto">
              <Award className="w-8 h-8" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#181A18] dark:text-[#F2EFE9]">
                {sessionPct >= 80
                  ? 'ما شاء الله! معرفة راسخة ومتميزة'
                  : sessionPct >= 50
                  ? 'أحسنت! خطوة جميلة نحو المزيد من التعلّم'
                  : 'بارك الله فيك — كل محاولة تزيدك علماً ونوراً'}
              </h2>
              <p className="mt-2 text-sm text-[#5E625D] dark:text-[#A5AEA8] tabular-nums">
                أجبت بشكل صحيح على {toArabicIndic(sessionCorrect)} من {toArabicIndic(deck.length)} أسئلة ({toArabicIndic(sessionPct)}٪)
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => startRound(topic)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#14533C] text-white text-sm font-medium hover:bg-[#0f422f]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>جولة جديدة</span>
              </button>
              <button
                type="button"
                onClick={() => startRound('الكل')}
                className="px-5 py-2.5 rounded-xl border border-[#181A18]/12 dark:border-white/12 text-sm font-medium hover:bg-[#F4F1EA] dark:hover:bg-white/5"
              >
                أسئلة شاملة متنوعة
              </button>
            </div>
          </div>
        ) : current ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
              <span className="font-medium text-[#9A7B3E] dark:text-[#E2C27A]">
                {current.topic}
              </span>
              <span className="tabular-nums">
                سؤال {toArabicIndic(index + 1)} من {toArabicIndic(deck.length)}
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[#ECE8E0] dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#14533C] dark:bg-[#5DC69F] transition-all duration-300"
                style={{ width: `${Math.round(((index + (picked !== null ? 1 : 0)) / deck.length) * 100)}%` }}
              />
            </div>

            <h2 className="text-lg sm:text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9] leading-relaxed">
              {current.question}
            </h2>

            <div className="space-y-2.5">
              {current.options.map((opt, optIdx) => {
                const isSelected = picked === optIdx;
                const isCorrect = optIdx === current.correctIndex;
                let cls =
                  'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/45';
                if (picked !== null) {
                  if (isCorrect) {
                    cls =
                      'bg-[#14533C]/12 border-[#14533C] text-[#14533C] dark:text-[#84D4B5]';
                  } else if (isSelected && !isCorrect) {
                    cls =
                      'bg-rose-500/12 border-rose-500 text-rose-800 dark:text-rose-200';
                  } else {
                    cls =
                      'bg-[#F8F6F1]/50 dark:bg-[#0D1412]/50 border-[#181A18]/8 dark:border-white/8 opacity-65';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={picked !== null}
                    onClick={() => handleAnswer(optIdx)}
                    className={`w-full text-right px-4 py-3.5 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 transition-colors ${cls}`}
                  >
                    <span>{opt}</span>
                    {picked !== null && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3] shrink-0" />
                    )}
                    {picked !== null && isSelected && !isCorrect && (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {picked !== null && (
              <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-4 space-y-3 animate-fade-in">
                <p className="text-xs sm:text-sm text-[#4F4736] dark:text-[#DED4BE] leading-relaxed">
                  <strong>الفائدة العلمية:</strong> {current.explanation}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f]"
                  >
                    <span>{index + 1 >= deck.length ? 'عرض النتيجة النهائية' : 'السؤال التالي'}</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
