import { useMemo, useState } from 'react';
import { Award, CheckCircle2, XCircle, Flame, ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import { toArabicIndic } from '../data/quranData';

interface RamadanQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const RAMADAN_QUESTIONS: RamadanQuestion[] = [
  {
    id: 1,
    question: 'في أي سنة هجرية فُرض صيام شهر رمضان المبارك؟',
    options: ['السنة الأولى للهجرة', 'السنة الثانية للهجرة', 'السنة الثالثة للهجرة', 'السنة الخامسة للهجرة'],
    correctIndex: 1,
    explanation: 'فُرض صيام شهر رمضان في شهر شعبان من السنة الثانية للهجرة.',
  },
  {
    id: 2,
    question: 'ما هي السورة التي تُلقّب بـ «عروس القرآن» أو «قلب القرآن»؟',
    options: ['سورة الفاتحة / الإخلاص', 'سورة الرحمن / يس', 'سورة الكهف / الملك', 'سورة البقرة / آل عمران'],
    correctIndex: 1,
    explanation: 'اشتهرت سورة الرحمن بلقب عروس القرآن وسورة يس بلقب قلب القرآن في الأثر الشائع.',
  },
  {
    id: 3,
    question: 'كم عدد أجزاء القرآن الكريم؟',
    options: ['٢٠ جزءاً', '٢٨ جزءاً', '٣٠ جزءاً', '٦٠ جزءاً'],
    correctIndex: 2,
    explanation: 'القرآن الكريم مقسم إلى ٣٠ جزءاً و٦٠ حزباً و١١٤ سورة.',
  },
  {
    id: 4,
    question: 'أي غزوة وقعت في السابع عشر من رمضان في السنة الثانية للهجرة؟',
    options: ['غزوة أحد', 'غزوة بدر الكبرى', 'غزوة الخندق', 'غزوة خيبر'],
    correctIndex: 1,
    explanation: 'غزوة بدر الكبرى سماها الله «يوم الفرقان» ووقعت في ١٧ رمضان سنة ٢ هـ.',
  },
  {
    id: 5,
    question: 'ما هي الليلة التي أُنزل فيها القرآن الكريم جملةً واحدة إلى السماء الدنيا؟',
    options: ['ليلة الإسراء والمعراج', 'ليلة النصف من شعبان', 'ليلة القدر', 'أول ليلة من رمضان'],
    correctIndex: 2,
    explanation: 'قال تعالى: ﴿إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ﴾ وهي خير من ألف شهر.',
  },
  {
    id: 6,
    question: 'ما حكم من أكل أو شرب ناسياً وهو صائم في رمضان؟',
    options: ['يفسد صومه ويقضيه', 'صومه صحيح ويتمه', 'عليه كفارة إطعام مسكين', 'يصوم يومين متتابعين'],
    correctIndex: 1,
    explanation: 'قال النبي ﷺ: «فليتم صومه، فإنما أطعمه الله وسقاه» (متفق عليه).',
  },
  {
    id: 7,
    question: 'ما السورة التي نزلت فيها آية الصيام ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ﴾؟',
    options: ['سورة آل عمران', 'سورة النساء', 'سورة البقرة', 'سورة المائدة'],
    correctIndex: 2,
    explanation: 'وردت آيات الصيام في سورة البقرة بداية من الآية ١٨٣.',
  },
  {
    id: 8,
    question: 'أي باب من أبواب الجنة خُصّص للصائمين؟',
    options: ['باب السلام', 'باب الريان', 'باب الفردوس', 'باب التوبة'],
    correctIndex: 1,
    explanation: 'قال ﷺ: «إن في الجنة باباً يُقال له الريان يدخل منه الصائمون يوم القيامة».',
  },
  {
    id: 9,
    question: 'ما هي السورة التي تخلو من البسملة في بدايتها؟',
    options: ['سورة الأنفال', 'سورة التوبة', 'سورة يونس', 'سورة النمل'],
    correctIndex: 1,
    explanation: 'سورة التوبة هي السورة الوحيدة بدون بسملة، بينما تكررت البسملة مرتين في سورة النمل.',
  },
  {
    id: 10,
    question: 'في أي سنة هجرية كان فتح مكة المكرمة في شهر رمضان؟',
    options: ['السنة السادسة للهجرة', 'السنة السابعة للهجرة', 'السنة الثامنة للهجرة', 'السنة العاشرة للهجرة'],
    correctIndex: 2,
    explanation: 'وقع فتح مكة الأعظم في ٢٠ رمضان من السنة الثامنة للهجرة.',
  },
  {
    id: 11,
    question: 'ما اسم الدعاء الذي علّمه النبي ﷺ للسيدة عائشة إذا وافقت ليلة القدر؟',
    options: ['ربنا آتنا في الدنيا حسنة', 'اللهم إنك عفو تحب العفو فاعف عني', 'اللهم إني أسألك الجنة', 'يا مقلب القلوب'],
    correctIndex: 1,
    explanation: 'رواه الترمذي وصححه: «قولي: اللهم إنك عفو تحب العفو فاعف عني».',
  },
  {
    id: 12,
    question: 'ما هو أجر من صام رمضان ثم أتبعه ستّاً من شوال؟',
    options: ['كصيام شهرين', 'كصيام نصف السنة', 'كصيام الدهر كله', 'كصيام عشرة أشهر'],
    correctIndex: 2,
    explanation: 'قال ﷺ: «من صام رمضان ثم أتبعه ستاً من شوال كان كصيام الدهر» (رواه مسلم).',
  },
  {
    id: 13,
    question: 'ما هو الترتيب العددي لشهر رمضان في التقويم الهجري؟',
    options: ['الشهر الثامن', 'الشهر التاسع', 'الشهر العاشر', 'الشهر الحادي عشر'],
    correctIndex: 1,
    explanation: 'شهر رمضان هو الشهر التاسع في السنة الهجرية بين شعبان وشوال.',
  },
  {
    id: 14,
    question: 'من هو الصحابي الذي أشار بتثبيت فكرة جمع صلاة التراويح في إمام واحد؟',
    options: ['أبو بكر الصديق', 'عمر بن الخطاب', 'عثمان بن عفان', 'علي بن أبي طالب'],
    correctIndex: 1,
    explanation: 'جمع عمر بن الخطاب رضي الله عنه الناس في التراويح على إمام واحد هو أبي بن كعب.',
  },
  {
    id: 15,
    question: 'ما اسم الوجبة المباركة التي يُسنّ تأخيرها قبيل الفجر في رمضان؟',
    options: ['العشاء', 'السحور', 'الضحى', 'الفطور'],
    correctIndex: 1,
    explanation: 'قال النبي ﷺ: «تسحروا فإن في السحور بركة» (متفق عليه).',
  },
  {
    id: 16,
    question: 'كم عدد ركعات العمرة في رمضان إذا قورن أجرها بالحج؟',
    options: ['تعدل حجة مع النبي ﷺ', 'تعدل صوم سنة', 'تعدل قيام ليلة', 'تعدل عتق رقبة'],
    correctIndex: 0,
    explanation: 'قال ﷺ: «عمرة في رمضان تعدل حجة» أو «حجة معي».',
  },
  {
    id: 17,
    question: 'في أي العشر من رمضان تُلتمس ليلة القدر على الأرجح؟',
    options: ['العشر الأول', 'العشر الأوسط', 'الوتر من العشر الأواخر', 'ليلة السابع عشر فقط'],
    correctIndex: 2,
    explanation: 'قال ﷺ: «تحرّوا ليلة القدر في الوتر من العشر الأواخر من رمضان».',
  },
  {
    id: 18,
    question: 'ما هي العبادة التي يُسنّ فعلها في المسجد خلال العشر الأواخر من رمضان؟',
    options: ['الاعتكاف', 'صلاة الاستسقاء', 'الكسوف', 'الطواف فقط'],
    correctIndex: 0,
    explanation: 'كان النبي ﷺ يعتكف العشر الأواخر من رمضان حتى توفاه الله.',
  },
  {
    id: 19,
    question: 'ما هي الصدقة الواجبة في ختام شهر رمضان قبل صلاة العيد؟',
    options: ['زكاة الزروع', 'زكاة الفطر', 'صدقة التطوع', 'الكفارة الكبرى'],
    correctIndex: 1,
    explanation: 'فُرضت زكاة الفطر طُهرةً للصائم من اللغو والرفث وطُعمةً للمساكين.',
  },
  {
    id: 20,
    question: 'ما هي أطول سورة في القرآن الكريم؟',
    options: ['سورة آل عمران', 'سورة النساء', 'سورة البقرة', 'سورة الأعراف'],
    correctIndex: 2,
    explanation: 'سورة البقرة هي أطول سورة في القرآن الكريم وعدد آياتها ٢٨٦ آية.',
  },
  {
    id: 21,
    question: 'أي نبي كان يكثر الصيام يوماً ويفطر يوماً؟',
    options: ['نوح عليه السلام', 'داود عليه السلام', 'موسى عليه السلام', 'إبراهيم عليه السلام'],
    correctIndex: 1,
    explanation: 'أفضل الصيام صيام داود عليه السلام: كان يصوم يوماً ويفطر يوماً.',
  },
  {
    id: 22,
    question: 'كم مرة ذُكر اسم «رمضان» في القرآن الكريم؟',
    options: ['مرة واحدة', 'مرتان', 'ثلاث مرات', 'أربع مرات'],
    correctIndex: 0,
    explanation: 'ذُكر رمضان مرة واحدة في سورة البقرة: ﴿شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ﴾.',
  },
  {
    id: 23,
    question: 'بماذا يُستحب أن يُفطر الصائم إذا تيسّر؟',
    options: ['بالخبز واللبن', 'بالرطب أو التمر فإن لم يجد فالماء', 'بالعسل فقط', 'بالعصير البارد'],
    correctIndex: 1,
    explanation: 'كان النبي ﷺ يفطر على رطبات قبل أن يصلي، فإن لم تكن فعلى تمرات، فإن لم تكن حسا حسوات من ماء.',
  },
  {
    id: 24,
    question: 'ما هو أجر من فطّر صائماً في رمضان؟',
    options: ['له نصف أجره', 'له مثل أجره من غير أن ينقص من أجر الصائم شيء', 'له عشر حسنات فقط', 'تُضاعف صدقته مرتين'],
    correctIndex: 1,
    explanation: 'قال ﷺ: «من فطّر صائماً كان له مثل أجره غير أنه لا ينقص من أجر الصائم شيئاً».',
  },
  {
    id: 25,
    question: 'ما هي السورة التي تعادل ثلث القرآن الكريم؟',
    options: ['سورة الكوثر', 'سورة الإخلاص', 'سورة الفاتحة', 'سورة النصر'],
    correctIndex: 1,
    explanation: 'أخبر النبي ﷺ أن «قل هو الله أحد» تعدل ثلث القرآن.',
  },
  {
    id: 26,
    question: 'ما اسم الغار الذي كان يتعبد فيه النبي ﷺ حين نزل عليه الوحي في رمضان؟',
    options: ['غار ثور', 'غار حراء', 'جبل أحد', 'وادي العقيق'],
    correctIndex: 1,
    explanation: 'نزل الوحي أول مرة على النبي ﷺ في غار حراء بجبل النور في مكة المكرمة.',
  },
  {
    id: 27,
    question: 'ما هي أول سورة نزلت آياتها الأولى على النبي ﷺ في رمضان؟',
    options: ['سورة الفاتحة', 'سورة المدثر', 'سورة العلق', 'سورة القلم'],
    correctIndex: 2,
    explanation: 'أول ما نزل: ﴿اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ﴾ من سورة العلق.',
  },
  {
    id: 28,
    question: 'من هو الصحابي الملقب بسيف الله المسلول؟',
    options: ['حمزة بن عبد المطلب', 'خالد بن الوليد', 'سعد بن أبي وقاص', 'جعفر بن أبي طالب'],
    correctIndex: 1,
    explanation: 'لقّبه النبي ﷺ بسيف الله المسلول يوم غزوة مؤتة.',
  },
  {
    id: 29,
    question: 'ما هي صلاة النافلة التي تُصلى عقب العشاء وتُختم بالوتر في ليالي رمضان؟',
    options: ['صلاة الضحى', 'صلاة التراويح', 'صلاة الاستسقاء', 'صلاة الشروق'],
    correctIndex: 1,
    explanation: 'صلاة التراويح سنة مؤكدة تُقام جماعة في مساجد المسلمين كل ليلة في رمضان.',
  },
  {
    id: 30,
    question: 'ما هي الدعوة المستجابة الخاصة بالصائم عند إفطاره؟',
    options: ['دعوة لا تُرد', 'خاصة بالليل فقط', 'خاصة بأول يوم فقط', 'خاصة بالعشر الأواخر فقط'],
    correctIndex: 0,
    explanation: 'قال ﷺ: «إن للصائم عند فطره لدعوةً ما تُرد».',
  },
];

const LS_KEY = 'yaqeen_ramadan_continuous_quiz_v2';

interface QuizStore {
  totalAnswered: number;
  totalCorrect: number;
}

function loadStore(): QuizStore {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as QuizStore;
      return {
        totalAnswered: Number(p.totalAnswered) || 0,
        totalCorrect: Number(p.totalCorrect) || 0,
      };
    }
  } catch {
    // ignore
  }
  return { totalAnswered: 0, totalCorrect: 0 };
}

export function RamadanQuizPanel() {
  const [store, setStore] = useState<QuizStore>(() => loadStore());
  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [finished, setFinished] = useState(false);

  // Shuffle order once per round session
  const [seed, setSeed] = useState(() => Date.now());
  const orderedQuestions = useMemo(() => {
    const copy = [...RAMADAN_QUESTIONS];
    let s = seed % 2147483647 || 1;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 16807) % 2147483647;
      const j = s % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [seed]);

  const currentQuestion = orderedQuestions[roundIdx];

  const handleAnswer = (optionIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionIdx);
    const isCorrect = optionIdx === currentQuestion.correctIndex;
    if (isCorrect) setRoundCorrect((c) => c + 1);
    const nextStore: QuizStore = {
      totalAnswered: store.totalAnswered + 1,
      totalCorrect: store.totalCorrect + (isCorrect ? 1 : 0),
    };
    setStore(nextStore);
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(nextStore));
    } catch {
      // ignore
    }
  };

  const handleNext = () => {
    if (roundIdx + 1 >= orderedQuestions.length) {
      setFinished(true);
      return;
    }
    setRoundIdx((i) => i + 1);
    setSelectedOption(null);
  };

  const handleRestart = () => {
    setRoundIdx(0);
    setSelectedOption(null);
    setRoundCorrect(0);
    setFinished(false);
    setSeed(Date.now());
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5 flex-wrap">
            <Award className="w-6 h-6 text-[#9A7B3E] dark:text-[#E2C27A]" />
            <span>مسابقة رمضان التفاعلية</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E2C27A] text-[#1A160B]">
              NEW
            </span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            ٣٠ سؤالاً متنوعاً بدون توقف — بمجرد الإجابة يظهر لك السؤال التالي مباشرة مع الشرح العلمي.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs shrink-0">
          <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/40 px-4 py-2 text-center">
            <div className="inline-flex items-center gap-1 text-[#9A7B3E] dark:text-[#E2C27A]">
              <Flame className="w-3.5 h-3.5" />
              <span>الإجمالي الصحيح</span>
            </div>
            <div className="text-lg font-bold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
              {toArabicIndic(store.totalCorrect)} / {toArabicIndic(store.totalAnswered)}
            </div>
          </div>
        </div>
      </div>

      {finished ? (
        <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#C9B382]/45 p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#14533C]/10 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center mx-auto">
            <Sparkles className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-[#181A18] dark:text-[#F2EFE9]">
            مبارك! أنهيت جميع أسئلة المسابقة ({toArabicIndic(orderedQuestions.length)})
          </h2>
          <p className="text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            نتيجتك في هذه الجولة: <strong className="text-[#14533C] dark:text-[#66C7A3] tabular-nums">{toArabicIndic(roundCorrect)} / {toArabicIndic(orderedQuestions.length)}</strong>
          </p>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#14533C] text-white text-sm font-semibold hover:bg-[#0f422f]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة المسابقة بترتيب جديد</span>
          </button>
        </section>
      ) : (
        <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#C9B382]/40 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="text-xs font-semibold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
              السؤال {toArabicIndic(roundIdx + 1)} من {toArabicIndic(orderedQuestions.length)}
            </span>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1 text-xs text-[#6B6E68] dark:text-[#9CA5A0] hover:text-[#14533C]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ترتيب جديد</span>
            </button>
          </div>

          <div className="h-1.5 rounded-full bg-[#ECE8E0] dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#14533C] dark:bg-[#66C7A3] transition-all duration-300"
              style={{ width: `${Math.round(((roundIdx + (selectedOption !== null ? 1 : 0)) / orderedQuestions.length) * 100)}%` }}
            />
          </div>

          <h2 className="text-xl sm:text-2xl font-semibold text-[#181A18] dark:text-[#F2EFE9] leading-relaxed">
            {currentQuestion.question}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((opt, idx) => {
              const isChosen = selectedOption === idx;
              const isCorrect = idx === currentQuestion.correctIndex;
              let cls =
                'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/12 dark:border-white/12 hover:border-[#14533C]/50 text-[#181A18] dark:text-[#F2EFE9]';
              if (selectedOption !== null) {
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
                  disabled={selectedOption !== null}
                  onClick={() => handleAnswer(idx)}
                  className={`text-right px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors flex items-center justify-between gap-2 min-h-[50px] ${cls}`}
                >
                  <span>{opt}</span>
                  {selectedOption !== null && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                  {selectedOption !== null && isChosen && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#14533C] dark:text-[#66C7A3]">
                  {selectedOption === currentQuestion.correctIndex
                    ? 'إجابة صحيحة! أحسنت وبارك الله فيك.'
                    : 'إجابة غير صحيحة — إليك الفائدة:'}
                </p>
                <p className="text-xs sm:text-sm text-[#4F4736] dark:text-[#DFD5BE] leading-relaxed">
                  {currentQuestion.explanation}
                </p>
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#14533C] text-white text-sm font-semibold hover:bg-[#0f422f] shrink-0 whitespace-nowrap"
              >
                <span>{roundIdx + 1 >= orderedQuestions.length ? 'عرض النتيجة' : 'السؤال التالي'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
