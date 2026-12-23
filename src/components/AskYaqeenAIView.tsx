import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, Download, Check, RotateCcw, AlertCircle, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { saveCardAsImage } from '../utils/saveCardImage';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isOfflineSaved?: boolean;
}

interface OfflineFaqEntry {
  keywords: string[];
  question: string;
  answer: string;
}

const OFFLINE_FAQS: OfflineFaqEntry[] = [
  {
    keywords: ['حفظ', 'القرآن', 'خطة', 'ختمة'],
    question: 'كيف أبدأ في حفظ القرآن الكريم بخطة سهلة وثابتة؟',
    answer:
      'ابدأ بمقدار صغير ثابت يومياً (نصف صفحة أو ٣ إلى ٥ آيات بعد الفجر)، واستمع للآيات بصوت قارئ متقن قبل الحفظ لتصحيح النطق، وكرّر كل آية ١٠ مرات ثم اربطها بما قبلها، واجعل يومياً وقتاً للمراجعة يساوي ضعف الجديد.',
  },
  {
    keywords: ['الضحى', 'ضحى', 'صلاة الضحى'],
    question: 'ما فضل صلاة الضحى ومتى يبدأ وقتها وينتهي؟',
    answer:
      'صلاة الضحى صدقة عن كل مفصل من مفاصل الجسد، وأقلها ركعتان وتصل إلى ثمانٍ أو أكثر. يبدأ وقتها بعد شروق الشمس بنحو ١٥–٢٠ دقيقة، وينتهي قبل دخول وقت الظهر بنحو ١٠–١٥ دقيقة، وأفضلها حين تشتد حرارة الشمس.',
  },
  {
    keywords: ['الزكاة', 'الصدقة', 'زكاة', 'صدقة', 'الفرق'],
    question: 'ما الفرق بين الزكاة والصدقة؟',
    answer:
      'الزكاة ركن واجب من أركان الإسلام لها نصاب وحول ومقدار محدد (غالباً ٢.٥٪) ومصارف معينة، أما الصدقة فمستحبة وتجوز في أي وقت وبأي قدر ولو بكلمة طيبة أو ابتسامة، وتصرف على سائر وجوه الخير.',
  },
  {
    keywords: ['الخشوع', 'خشوع', 'صلاة', 'سرحان'],
    question: 'كيف أحافظ على الخشوع في الصلاة؟',
    answer:
      'استعد للصلاة بالوضوء المتقن وترك الشواغل قبل التكبير، وتأمّل معاني الفاتحة والأذكار وأنت تقرؤها ببطء، واجعل نظرك لموضع سجودك، واستحضر أنك تقف بين يدي الله الذي يرد عليك في كل آية من الفاتحة.',
  },
  {
    keywords: ['قصر', 'مسافر', 'السفر', 'جمع'],
    question: 'ما هو حكم قصر الصلاة للمسافر؟',
    answer:
      'يُسنّ للمسافر الذي ينوي مسافة سفر (تقدّر بنحو ٨٠ كم فأكثر عند جمهور الفقهاء) قصر الصلاة الرباعية (الظهر والعصر والعشاء) إلى ركعتين، ويجوز له الجمع بين الظهر والعصر وبين المغرب والعشاء، بينما لا تُقصر الفجر والمغرب.',
  },
  {
    keywords: ['أذكار', 'اذكار', 'ذكر', 'أجر', 'قصيرة'],
    question: 'اذكر لي أذكاراً قصيرة لها أجر عظيم.',
    answer:
      '• «سبحان الله وبحمده، سبحان الله العظيم» (خفيفتان على اللسان ثقيلتان في الميزان).\n• «لا حول ولا قوة إلا بالله» (كنز من كنوز الجنة).\n• «سبحان الله والحمد لله ولا إله إلا الله والله أكبر».\n• الصلاة على النبي ﷺ (من صلى عليه واحدة صلى الله عليه عشراً).\n• «لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير».',
  },
  {
    keywords: ['الوضوء', 'وضوء', 'تيمم'],
    question: 'ما هي فرائض الوضوء الأساسية؟',
    answer:
      'فرائض الوضوء الأساسية: النية، غسل الوجه (مع المضمضة والاستنشاق عند الحنابلة)، غسل اليدين إلى المرفقين، مسح الرأس، غسل الرجلين إلى الكعبين، والترتيب والموالاة.',
  },
  {
    keywords: ['الاستخارة', 'استخارة', 'صلاة الاستخارة'],
    question: 'كيف أصلي صلاة الاستخارة؟',
    answer:
      'تتوضأ وتصلي ركعتين من غير الفريضة في أي وقت غير وقت الكراهة، وبعد السلام تثني على الله وتصلي على النبي ﷺ ثم تقرأ دعاء الاستخارة المعروف: «اللهم إني أستخيرك بعلمك وأستقدرك بقدرتك...» وتسمي حاجتك، ثم تمضي في الأمر وتثق بتيسير الله.',
  },
  {
    keywords: ['توبة', 'التوبة', 'استغفار', 'ذنب'],
    question: 'ما هي شروط التوبة الصادقة؟',
    answer:
      'للتوبة النصوح ٣ شروط: الإقلاع عن الذنب فوراً، والندم الصادق على فعله، والعزم على عدم العودة إليه. وإذا كان الذنب متعلقاً بحق أحد من الناس فيُضاف شرط رابع وهو رد الحق أو طلب المسامحة.',
  },
  {
    keywords: ['جمعة', 'الجمعة', 'الكهف'],
    question: 'ما أبرز سنن يوم الجمعة؟',
    answer:
      'من أبرز سنن يوم الجمعة: الاغتسال والتطيب ولبس أحسن الثياب، التبكير لصلاة الجمعة، قراءة سورة الكهف، الإكثار من الصلاة على النبي ﷺ، وتحرّي ساعة الإجابة خاصة في آخر ساعة قبل المغرب.',
  },
  {
    keywords: ['صيام', 'الصيام', 'رمضان', 'قضاء'],
    question: 'ما أبرز آداب الصيام وسننه؟',
    answer:
      'تعجيل الفطر وتأخير السحور ولو بجرعة ماء، الدعاء عند الإفطار، حفظ اللسان والسمع والبصر عن اللغو والأذى، الإكثار من قراءة القرآن والصدقة، والإكثار من الذكر والاستغفار.',
  },
  {
    keywords: ['رقية', 'الرقية', 'حسد', 'تحصين'],
    question: 'كيف أرقي نفسي وأهلي؟',
    answer:
      'اقرأ الفاتحة وآية الكرسي وأواخر سورة البقرة وسور الإخلاص والفلق والناس (٣ مرات) مع النفث الخفيف والمسح على الجسد، وقل: «بسم الله أرقيك من كل شيء يؤذيك...»، وحافظ على أذكار الصباح والمساء يومياً.',
  },
];

function findOfflineFaq(query: string): OfflineFaqEntry | null {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return null;
  let best: OfflineFaqEntry | null = null;
  let bestScore = 0;
  for (const entry of OFFLINE_FAQS) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (normalized.includes(kw.toLowerCase())) score += 2;
    }
    if (normalized === entry.question.trim().toLowerCase()) score += 10;
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  return bestScore > 0 ? best : null;
}

const STARTER_QUESTIONS = [
  'كيف أبدأ في حفظ القرآن الكريم بخطة سهلة وثابتة؟',
  'ما فضل صلاة الضحى ومتى يبدأ وقتها وينتهي؟',
  'ما الفرق بين الزكاة والصدقة؟',
  'كيف أحافظ على الخشوع في الصلاة؟',
  'ما هو حكم قصر الصلاة للمسافر؟',
  'اذكر لي أذكاراً قصيرة لها أجر عظيم.',
];

const ASK_STORAGE_KEY = 'yaqeen_ask_chat_history_v2';

export function AskYaqeenAIView() {
  const isOnline = useOnlineStatus();
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(ASK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(ASK_STORAGE_KEY, JSON.stringify(messages.slice(-80)));
    } catch {
      // ignore storage quota
    }
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, loading]);

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setErrorMsg(null);

    if (!isOnline) {
      const match = findOfflineFaq(trimmed);
      if (match) {
        setMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            role: 'model',
            text: match.answer,
            isOfflineSaved: true,
          },
        ]);
      } else {
        setErrorMsg(
          'أنت الآن بدون إنترنت. يمكنك اختيار أحد الأسئلة المحفوظة أو تصفح المصحف والتفسير والأذكار بدون نت، وعند عودة الاتصال سيرد عليك يقين مباشرةً بأي سؤال جديد.'
        );
      }
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/ask-yaqeen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { answer?: string; error?: string };

      if (!res.ok || !data.answer) {
        setErrorMsg(data.error ?? 'تعذّر الحصول على إجابة حالياً. يرجى المحاولة مرة أخرى.');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.answer!,
        },
      ]);
    } catch {
      const match = findOfflineFaq(trimmed);
      if (match) {
        setMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            role: 'model',
            text: match.answer,
            isOfflineSaved: true,
          },
        ]);
      } else {
        setErrorMsg('تعذّر الاتصال بالخادم الآن. تأكد من اتصالك بالإنترنت ثم أعد المحاولة.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveImage = async (text: string, id: string) => {
    const ok = await saveCardAsImage({
      title: 'اسأل يقين',
      text,
      source: 'إجابة محفوظة من يقين',
      filename: `yaqeen-answer-${id}`,
    });
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
            <span>اسأل يقين</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            اكتب سؤالك في القرآن أو العبادات أو الأذكار أو السيرة وسيرد عليك يقين بإجابة واضحة وموثوقة.
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setErrorMsg(null);
              try {
                localStorage.removeItem(ASK_STORAGE_KEY);
              } catch {
                // ignore
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#181A18]/12 dark:border-white/12 text-xs font-medium hover:bg-[#EFECE5] dark:hover:bg-white/10 self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>مسح المحادثة</span>
          </button>
        )}
      </div>

      {!isOnline && (
        <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#1A1711] border border-[#C9B382]/45 px-4 py-3 text-xs sm:text-sm text-[#575346] dark:text-[#E2D6BE] flex items-start gap-2.5">
          <WifiOff className="w-4 h-4 shrink-0 mt-0.5 text-[#9A7B3E] dark:text-[#E2C27A]" />
          <p className="leading-relaxed">
            أنت الآن بدون إنترنت: يمكنك تصفح الأسئلة الإيمانية الشائعة المحفوظة على جهازك فوراً، وللأسئلة المفتوحة الجديدة اتصل بالإنترنت.
          </p>
        </div>
      )}

      {/* Chat Container */}
      <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 overflow-hidden flex flex-col min-h-[460px] max-h-[70vh]">
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="py-6 space-y-6">
              <div className="text-center space-y-2 max-w-lg mx-auto">
                <div className="w-12 h-12 rounded-2xl bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  بمَ تود أن تسأل اليوم؟
                </h2>
                <p className="text-xs sm:text-sm text-[#6B6E68] dark:text-[#9CA5A0] leading-relaxed">
                  اختر أحد الأسئلة المقترحة بالأسفل أو اكتب سؤالك بنفسك.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl mx-auto">
                {(isOnline ? STARTER_QUESTIONS : OFFLINE_FAQS.map((f) => f.question)).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendQuestion(q)}
                    className="text-right px-4 py-3 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 text-xs sm:text-sm text-[#2F332E] dark:text-[#DDE2DC] hover:border-[#14533C]/45 hover:bg-[#14533C]/5 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#14533C] text-white'
                      : 'bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 text-[#181A18] dark:text-[#F2EFE9]'
                  }`}
                >
                  <div>{m.text}</div>
                  {m.role === 'model' && (
                    <div className="mt-2.5 pt-2 border-t border-[#181A18]/8 dark:border-white/8 flex items-center justify-between gap-2">
                      {m.isOfflineSaved ? (
                        <span className="text-[11px] font-medium text-[#9A7B3E] dark:text-[#E2C27A]">
                          معلومة محفوظة بدون نت
                        </span>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => void handleSaveImage(m.text, m.id)}
                        className="inline-flex items-center gap-1 text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] hover:text-[#14533C] dark:hover:text-[#66C7A3]"
                      >
                        {copiedId === m.id ? <Check className="w-3 h-3 text-[#14533C]" /> : <Download className="w-3 h-3" />}
                        <span>{copiedId === m.id ? 'تم حفظ الصورة' : 'حفظ كصورة'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-end">
              <div className="rounded-2xl px-4 py-3 bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 text-xs text-[#6B6E68] dark:text-[#9CA5A0] inline-flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#14533C] dark:bg-[#66C7A3] animate-pulse" />
                <span>جارٍ تجهيز الإجابة...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/60 dark:border-amber-700/60 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          className="border-t border-[#181A18]/10 dark:border-white/10 p-3 sm:p-4 bg-[#FBF9F5] dark:bg-[#0E1613] flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="اكتب سؤالك هنا..."
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-xl bg-white dark:bg-[#141F1B] border border-[#181A18]/12 dark:border-white/12 text-sm text-[#181A18] dark:text-[#F2EFE9] focus:outline-none focus:border-[#14533C]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-[#14533C] text-white text-sm font-medium hover:bg-[#0f422f] disabled:opacity-45 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">إرسال</span>
          </button>
        </form>
      </section>

      <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] text-center">
        تنبيه: إجابات «اسأل يقين» للمعرفة والتذكير العام. في الفتاوى الشخصية الدقيقة والأحكام الخاصة يرجى مراجعة دار الإفتاء أو عالم ثقة.
      </p>
    </div>
  );
}
