import { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { toArabicIndic } from '../data/quranData';

const UMRAH_STEPS = [
  {
    id: 'u1',
    title: '١. الإحرام من الميقات',
    detail: 'الاغتسال والتطيب في البدن (لا الثوب)، لبس ملابس الإحرام، ثم النية والتلبية: «لَبَّيْكَ اللَّهُمَّ عُمْرَةً».',
    dua: 'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ.',
  },
  {
    id: 'u2',
    title: '٢. دخول المسجد الحرام',
    detail: 'الدخول بالقدم اليمنى بسكينة وخشوع وقطع التلبية عند البدء بالطواف.',
    dua: 'بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ.',
  },
  {
    id: 'u3',
    title: '٣. الطواف حول الكعبة (٧ أشواط)',
    detail: 'تبدأ من الحجر الأسود جاعلاً الكعبة عن يسارك. الرَّمَل للرجال في الأشواط الثلاثة الأولى مع الاضطباع إن أمكن.',
    dua: 'بين الركن اليماني والحجر الأسود: «رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ».',
  },
  {
    id: 'u4',
    title: '٤. ركعتا الطواف وماء زمزم',
    detail: 'صلاة ركعتين خلف مقام إبراهيم أو في أي مكان بالمسجد الحرام (بالكافرون والإخلاص)، ثم الشرب من ماء زمزم والدعاء.',
    dua: '«اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا وَاسِعًا، وَشِفَاءً مِنْ كُلِّ دَاءٍ».',
  },
  {
    id: 'u5',
    title: '٥. السعي بين الصفا والمروة (٧ أشواط)',
    detail: 'الذهاب من الصفا إلى المروة شوط، والعودة من المروة إلى الصفا شوط. يُهرول الرجال بين العلمين الأخضرين.',
    dua: 'عند الصفا والمروة: «لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ».',
  },
  {
    id: 'u6',
    title: '٦. الحلق أو التقصير (التحلل)',
    detail: 'يحلق الرجل شعره (وهو أفضل) أو يقصّر من جميع رأسه. وتقصّر المرأة قدر أنملة من أطراف شعرها. وبذلك تكتمل العمرة.',
    dua: '«اللَّهُمَّ اغْفِرْ لِلْمُحَلِّقِينَ» — تقبّل الله عمرتكم وسعيكم.',
  },
];

const ROUND_PROMPTS = [
  'البدء بسم الله والله أكبر والدعاء لنفسك بالثبات والإخلاص.',
  'الدعاء للوالدين والأهل والأحبة بالمغفرة والرحمة والعافية.',
  'سؤال الله صلاح الدين والدنيا والآخرة وحسن الخاتمة.',
  'الإكثار من الاستغفار والتسبيح والتهليل وحمد الله على نعمه.',
  'الدعاء بتفريج الهموم والرزق الحلال والشفاء لكل مريض.',
  'الدعاء للأمة الإسلامية بالخير والأمن والفرج القريب.',
  'ختم الطواف/السعي بحمد الله والتضرع لقبول العمرة ودخول الجنة.',
];

export function UmrahGuidePanel() {
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useState<'tawaf' | 'sai'>('tawaf');
  const [tawafRound, setTawafRound] = useState(0);
  const [saiRound, setSaiRound] = useState(0);

  const activeRound = mode === 'tawaf' ? tawafRound : saiRound;
  const setRound = mode === 'tawaf' ? setTawafRound : setSaiRound;
  const isDone = activeRound >= 7;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Interactive 7-Round Tawaf & Sa'i Counter */}
      <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              عدّاد أشواط الطواف والسعي التفاعلي
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#5E625D] dark:text-[#A5AEA8]">
              اضغط الزر عند إتمام كل شوط حتى لا تنسى العدد، مع تذكير لطيف بأذكار ودعاء كل شوط.
            </p>
          </div>
          <div className="inline-flex items-center p-1 rounded-xl bg-[#EDE9E0] dark:bg-white/10 self-start">
            <button
              type="button"
              onClick={() => setMode('tawaf')}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === 'tawaf'
                  ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                  : 'text-[#575A55] dark:text-[#B4B9B3]'
              }`}
            >
              الطواف ({toArabicIndic(tawafRound)}/٧)
            </button>
            <button
              type="button"
              onClick={() => setMode('sai')}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === 'sai'
                  ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                  : 'text-[#575A55] dark:text-[#B4B9B3]'
              }`}
            >
              السعي ({toArabicIndic(saiRound)}/٧)
            </button>
          </div>
        </div>

        {/* Visual 7-segment progress */}
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, i) => {
            const done = i < activeRound;
            return (
              <div
                key={i}
                className={`h-2.5 rounded-full transition-colors ${
                  done ? 'bg-[#14533C] dark:bg-[#5DC69F]' : 'bg-[#ECE8E0] dark:bg-white/10'
                }`}
              />
            );
          })}
        </div>

        <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-5 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="text-center sm:text-right space-y-1.5 flex-1">
            <p className="text-xs font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">
              {isDone
                ? mode === 'tawaf'
                  ? 'اكتملت أشواط الطواف السبعة'
                  : 'اكتملت أشواط السعي السبعة'
                : `${mode === 'tawaf' ? 'الطواف' : 'السعي'} · الشوط ${toArabicIndic(activeRound + 1)} من ٧`}
            </p>
            <p className="text-sm sm:text-base text-[#181A18] dark:text-[#F5EFE0] leading-relaxed">
              {isDone
                ? mode === 'tawaf'
                  ? 'تقبل الله طوافك! صلِّ ركعتي الطواف واشرب من ماء زمزم ثم توجّه إلى الصفا.'
                  : 'تقبل الله سعيك! الآن الحلق أو التقصير وبذلك تتمّ عمرتك بإذن الله.'
                : ROUND_PROMPTS[activeRound]}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={isDone}
              onClick={() => setRound((r) => Math.min(7, r + 1))}
              className="px-6 py-3 rounded-xl bg-[#14533C] text-white text-sm font-semibold hover:bg-[#0f422f] transition-colors disabled:opacity-45 tabular-nums"
            >
              {isDone ? 'مكتمل ✓' : `إتمام الشوط ${toArabicIndic(activeRound + 1)}`}
            </button>
            <button
              type="button"
              onClick={() => setRound(0)}
              className="w-11 h-11 rounded-xl border border-[#C9B382]/50 hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition-colors"
              aria-label="تصفير العداد"
              title="تصفير العداد"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Step-by-Step Umrah Checklist */}
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
          مناسك العمرة خطوة بخطوة
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {UMRAH_STEPS.map((st) => {
            const done = Boolean(checkedSteps[st.id]);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setCheckedSteps((prev) => ({ ...prev, [st.id]: !prev[st.id] }))}
                className={`text-right rounded-2xl border p-5 transition-colors space-y-2 ${
                  done
                    ? 'bg-[#14533C]/6 dark:bg-[#162720] border-[#14533C]/35 dark:border-[#5DC69F]/40'
                    : 'bg-white dark:bg-[#121A17] border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm sm:text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    {st.title}
                  </h4>
                  <span
                    className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-[#14533C] border-[#14533C] text-white'
                        : 'border-[#181A18]/20 dark:border-white/20'
                    }`}
                  >
                    {done && <Check className="w-3.5 h-3.5" />}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                  {st.detail}
                </p>
                <p className="text-xs text-[#9A7B3E] dark:text-[#E2C27A] leading-relaxed pt-1 border-t border-[#181A18]/6 dark:border-white/6">
                  {st.dua}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
