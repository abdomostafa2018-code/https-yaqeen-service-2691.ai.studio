import { useState } from 'react';
import {
  Wrench,
  Brain,
  Baby,
  Scale,
  BarChart3,
  Music,
  BookOpenCheck,
  Trophy,
  HeartHandshake,
  ChevronLeft,
  Copy,
  Check,
} from 'lucide-react';
import { SURAH_AUDIO_LIST, toArabicIndic } from '../data/quranData';

type ToolId = 'hifz' | 'kids' | 'fatwa' | 'stats' | 'tajweed' | 'sajdah' | 'khatm-dua';

const SAJDAH_PLACES = [
  { surah: 7, name: 'الأعراف', ayah: 206, note: 'موضع إجماع' },
  { surah: 13, name: 'الرعد', ayah: 15, note: 'سجدة تلاوة' },
  { surah: 16, name: 'النحل', ayah: 50, note: 'سجدة تلاوة' },
  { surah: 17, name: 'الإسراء', ayah: 109, note: 'سجدة تلاوة' },
  { surah: 19, name: 'مريم', ayah: 58, note: 'سجدة تلاوة' },
  { surah: 22, name: 'الحج', ayah: 18, note: 'السجدة الأولى' },
  { surah: 22, name: 'الحج', ayah: 77, note: 'السجدة الثانية (عند الشافعية والحنابلة)' },
  { surah: 25, name: 'الفرقان', ayah: 60, note: 'سجدة تلاوة' },
  { surah: 27, name: 'النمل', ayah: 26, note: 'سجدة تلاوة' },
  { surah: 32, name: 'السجدة', ayah: 15, note: 'سجدة تلاوة' },
  { surah: 38, name: 'ص', ayah: 24, note: 'سجدة شكر عند بعض العلماء وسجدة تلاوة عند آخرين' },
  { surah: 41, name: 'فصلت', ayah: 38, note: 'سجدة تلاوة' },
  { surah: 53, name: 'النجم', ayah: 62, note: 'سجدة تلاوة' },
  { surah: 84, name: 'الانشقاق', ayah: 21, note: 'سجدة تلاوة' },
  { surah: 96, name: 'العلق', ayah: 19, note: 'سجدة تلاوة' },
];

const TAJWEED_RULES = [
  { title: 'الإظهار الحلقي', chars: 'ء هـ ع ح غ خ', desc: 'إخراج النون الساكنة أو التنوين من مخرجهما بوضوح دون غنة زائدة.' },
  { title: 'الإدغام بغنة وبغير غنة', chars: 'ي ر م ل و ن', desc: 'إدخال النون الساكنة أو التنوين في الحرف التالي (بغنة في: ينمو، وبغير غنة في: ل، ر).' },
  { title: 'الإقلاب', chars: 'ب', desc: 'قلب النون الساكنة أو التنوين ميماً مخفاة مع الغنة عند حرف الباء.' },
  { title: 'الإخفاء الحقيقي', chars: 'باقي حروف الهجاء (١٥ حرفاً)', desc: 'نطق النون بين الإظهار والإدغام مع بقاء الغنة بمقدار حركتين.' },
  { title: 'القلقلة', chars: 'ق ط ب ج د', desc: 'اضطراب الصوت في مخرج الحرف الساكن ليظهر واضحاً (قطب جد).' },
  { title: 'أحكام المد', chars: 'ا و ي', desc: 'المد الطبيعي حركتان، والمد الفرعي يزيد إلى ٤ أو ٥ أو ٦ حركات بحسب الهمز أو السكون.' },
];

const KIDS_LESSONS = [
  { title: 'سورة الفاتحة — خطوة خطوة', tip: 'اقرؤوا الآية ٣ مرات مع الطفل بلحن هادئ وشجعوه بكلمة طيبة.' },
  { title: 'سورة الإخلاص — تعريف الله تعالى', tip: 'اشرح للطفل ببساطة أن الله واحد أحد ليس له مثيل وهو خالق كل شيء.' },
  { title: 'سورتا الفلق والناس — التحصين اليومي', tip: 'علّمه جمع الكفين قبل النوم وقراءتهما مع المسح على الوجه والجسد.' },
  { title: 'آداب تلاوة القرآن للصغار', tip: 'الجلوس باحترام، البدء بالبسملة، حسن الاستماع، وتقبّل الجائزة المعنوية بعد الحفظ.' },
];

const SHORT_FATWAS = [
  { q: 'هل يجوز قراءة القرآن من الهاتف بدون وضوء؟', a: 'يجوز لمس شاشة الهاتف وقراءة القرآن منها بدون وضوء عند أكثر أهل العلم المعاصرين، وإن كان الوضوء أفضل وأعظم أجراً.' },
  { q: 'ما حكم سجود التلاوة لمن قرأ آية سجدة؟', a: 'سجود التلاوة سنة مؤكدة عند جمهور العلماء (وواجب عند الحنفية)، ويكبّر للسجود ويدعو ثم يرفع.' },
  { q: 'هل يجب ختم القرآن في رمضان؟', a: 'ليس واجباً، وإنما هو سنة ومنافسة مستحبة؛ والقدر الذي يخشع به قلبك وتتدبره هو الأفضل.' },
  { q: 'ما حكم نسيان دعاء ختم القرآن؟', a: 'لا حرج في ذلك، فالدعاء عند الختم مستحب بما تيسر من جوامع الدعاء وليس مقيداً بصيغة واجبة.' },
];

const HIFZ_PROMPTS = [
  { cue: 'سورة تبدأ بـ «قُلْ هُوَ اللَّهُ أَحَدٌ»', answer: 'سورة الإخلاص (رقم ١١٢)' },
  { cue: 'أطول سورة في القرآن الكريم', answer: 'سورة البقرة (٢٨٦ آية)' },
  { cue: 'السورة التي لا تبدأ بالبسملة', answer: 'سورة التوبة (رقم ٩)' },
  { cue: 'سورة تُسمّى قلب القرآن (عند كثير من السلف)', answer: 'سورة يس (رقم ٣٦)' },
  { cue: 'سورة تكررت فيها البسملة مرتين', answer: 'سورة النمل (رقم ٢٧)' },
  { cue: 'أقصر سورة في القرآن الكريم', answer: 'سورة الكوثر (٣ آيات)' },
];

const KHATM_DUA_TEXT =
  'اللَّهُمَّ ارْحَمْنِي بِالْقُرْآنِ، وَاجْعَلْهُ لِي إِمَامًا وَنُورًا وَهُدًى وَرَحْمَةً. اللَّهُمَّ ذَكِّرْنِي مِنْهُ مَا نُسِّيتُ، وَعَلِّمْنِي مِنْهُ مَا جَهِلْتُ، وَارْزُقْنِي تِلَاوَتَهُ آنَاءَ اللَّيْلِ وَأَطْرَافَ النَّهَارِ، وَاجْعَلْهُ لِي حُجَّةً يَا رَبَّ الْعَالَمِينَ. اللَّهُمَّ اجْعَلْ خَيْرَ عُمُرِي آخِرَهُ، وَخَيْرَ عَمَلِي خَوَاتِمَهُ، وَخَيْرَ أَيَّامِي يَوْمَ أَلْقَاكَ فِيهِ. اللَّهُمَّ اغْفِرْ لَنَا وَلِوَالِدَيْنَا وَلِجَمِيعِ الْمُسْلِمِينَ.';

interface ToolsHubViewProps {
  onOpenQuranQuiz: () => void;
  onOpenSurah: (surahNumber: number) => void;
}

export function ToolsHubView({ onOpenQuranQuiz, onOpenSurah }: ToolsHubViewProps) {
  const [activeTool, setActiveTool] = useState<ToolId>('hifz');
  const [hifzIdx, setHifzIdx] = useState(0);
  const [revealHifz, setRevealHifz] = useState(false);
  const [copiedKhatm, setCopiedKhatm] = useState(false);

  const totalAyahs = SURAH_AUDIO_LIST.reduce((acc, s) => acc + s.ayahCount, 0);
  const makkiCount = SURAH_AUDIO_LIST.filter((s) => s.revelationType === 'مكية').length;
  const madaniCount = SURAH_AUDIO_LIST.length - makkiCount;

  const toolItems: { id: ToolId; label: string; icon: typeof Wrench }[] = [
    { id: 'hifz', label: 'اختبار الحفظ', icon: Brain },
    { id: 'kids', label: 'تعليم القرآن للأطفال', icon: Baby },
    { id: 'fatwa', label: 'فتاوى وأحكام', icon: Scale },
    { id: 'stats', label: 'إحصائيات القرآن', icon: BarChart3 },
    { id: 'tajweed', label: 'قواعد التجويد', icon: Music },
    { id: 'sajdah', label: 'سجدات التلاوة', icon: BookOpenCheck },
    { id: 'khatm-dua', label: 'دعاء ختم القرآن', icon: HeartHandshake },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[#D4B46E] text-[#111A16] mb-2">
            NEW جديد
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
            <Wrench className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
            <span>أدوات القرآن الكريم</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            مجموعة شاملة من الأدوات المعينة على الحفظ والفهم والتجويد والتلاوة.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenQuranQuiz}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14533C] text-white text-xs sm:text-sm font-medium hover:bg-[#0f422f] self-start sm:self-auto"
        >
          <Trophy className="w-4 h-4 text-[#E2C27A]" />
          <span>اختبار القرآن (٥–٥٠ سؤالاً)</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Tool Tabs */}
      <div className="flex flex-wrap gap-2">
        {toolItems.map((t) => {
          const Icon = t.icon;
          const active = activeTool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTool(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#14533C] text-white border-[#14533C]'
                  : 'bg-white dark:bg-[#121A17] border-[#181A18]/10 dark:border-white/10 text-[#4F534E] dark:text-[#C5CBC6] hover:border-[#14533C]/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tool Panel */}
      <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-7">
        {activeTool === 'hifz' && (
          <div className="space-y-5 max-w-xl mx-auto text-center">
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">اختبار الحفظ السريع</h2>
            <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#17150F] border border-[#C9B382]/40 p-6 space-y-3">
              <p className="text-xs text-[#9A7B3E] dark:text-[#E2C27A]">
                بطاقة {toArabicIndic(hifzIdx + 1)} / {toArabicIndic(HIFZ_PROMPTS.length)}
              </p>
              <p className="text-lg sm:text-xl font-semibold text-[#181A18] dark:text-[#F5EFE0]">
                {HIFZ_PROMPTS[hifzIdx].cue}
              </p>
              {revealHifz && (
                <p className="pt-2 text-base font-bold text-[#14533C] dark:text-[#66C7A3]">
                  الإجابة: {HIFZ_PROMPTS[hifzIdx].answer}
                </p>
              )}
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setRevealHifz((v) => !v)}
                className="px-5 py-2.5 rounded-xl bg-[#14533C] text-white text-xs sm:text-sm font-medium"
              >
                {revealHifz ? 'إخفاء الإجابة' : 'إظهار الإجابة'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRevealHifz(false);
                  setHifzIdx((i) => (i + 1) % HIFZ_PROMPTS.length);
                }}
                className="px-5 py-2.5 rounded-xl border border-[#181A18]/15 dark:border-white/15 text-xs sm:text-sm font-medium"
              >
                السؤال التالي
              </button>
            </div>
          </div>
        )}

        {activeTool === 'kids' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">تعليم القرآن للأطفال</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {KIDS_LESSONS.map((l) => (
                <div key={l.title} className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-4 space-y-1.5">
                  <h3 className="font-semibold text-[#14533C] dark:text-[#66C7A3]">{l.title}</h3>
                  <p className="text-sm text-[#4F534E] dark:text-[#C5CBC6] leading-relaxed">{l.tip}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTool === 'fatwa' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">فتاوى وأحكام ميسّرة</h2>
            <div className="space-y-3">
              {SHORT_FATWAS.map((f) => (
                <div key={f.q} className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-4 space-y-1.5">
                  <h3 className="font-semibold text-[#181A18] dark:text-[#F2EFE9]">{f.q}</h3>
                  <p className="text-sm text-[#4F534E] dark:text-[#C5CBC6] leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
              ملاحظة: للأحكام الخاصة والفتاوى الدقيقة يرجى الرجوع لدار الإفتاء المعتمدة أو عالم ثقة.
            </p>
          </div>
        )}

        {activeTool === 'stats' && (
          <div className="space-y-5">
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">إحصائيات القرآن الكريم</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'عدد السور', value: toArabicIndic(SURAH_AUDIO_LIST.length) },
                { label: 'عدد الآيات', value: toArabicIndic(totalAyahs) },
                { label: 'السور المكية', value: toArabicIndic(makkiCount) },
                { label: 'السور المدنية', value: toArabicIndic(madaniCount) },
              ].map((st) => (
                <div key={st.label} className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-4 text-center">
                  <p className="text-2xl sm:text-3xl font-bold text-[#14533C] dark:text-[#66C7A3] tabular-nums">{st.value}</p>
                  <p className="text-xs text-[#5E625D] dark:text-[#A5AEA8] mt-1">{st.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTool === 'tajweed' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">قواعد التجويد الأساسية</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {TAJWEED_RULES.map((r) => (
                <div key={r.title} className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-[#14533C] dark:text-[#66C7A3]">{r.title}</h3>
                    <span className="text-xs font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">{r.chars}</span>
                  </div>
                  <p className="text-sm text-[#4F534E] dark:text-[#C5CBC6] leading-relaxed">{r.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTool === 'sajdah' && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              مواضع سجدات التلاوة في القرآن الكريم ({toArabicIndic(SAJDAH_PLACES.length)})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SAJDAH_PLACES.map((s) => (
                <button
                  key={`${s.surah}-${s.ayah}`}
                  type="button"
                  onClick={() => onOpenSurah(s.surah)}
                  className="text-right rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 hover:border-[#14533C]/45 p-3.5 flex items-center justify-between gap-2 transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#14533C] dark:text-[#84D4B5]">
                      سورة {s.name} · آية {toArabicIndic(s.ayah)}
                    </p>
                    <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">{s.note}</p>
                  </div>
                  <ChevronLeft className="w-4 h-4 text-[#8E928C] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTool === 'khatm-dua' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">دعاء ختم القرآن الكريم</h2>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(KHATM_DUA_TEXT).catch(() => undefined);
                  setCopiedKhatm(true);
                  setTimeout(() => setCopiedKhatm(false), 1600);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#14533C] text-white text-xs font-medium"
              >
                {copiedKhatm ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKhatm ? 'تم النسخ' : 'نسخ الدعاء'}</span>
              </button>
            </div>
            <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#17150F] border border-[#C9B382]/40 p-6">
              <p className="font-editorial text-xl sm:text-2xl leading-[2.1] text-[#14533C] dark:text-[#9BE2C6]">
                {KHATM_DUA_TEXT}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
