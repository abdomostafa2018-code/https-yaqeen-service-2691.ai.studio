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
  Download,
  Check,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Mic,
  MicOff,
  Volume2,
  Sparkles,
} from 'lucide-react';
import { SURAH_AUDIO_LIST, toArabicIndic } from '../data/quranData';
import { saveCardAsImage } from '../utils/saveCardImage';
import { normalizeArabicForHifz, speakArabicMale } from '../utils/audioSpeech';

const HIFZ_CORRECTOR_PASSAGES = [
  {
    id: 'fatihah',
    label: 'سورة الفاتحة',
    text: 'بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين إياك نعبد وإياك نستعين اهدنا الصراط المستقيم صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين',
  },
  {
    id: 'ikhlas',
    label: 'سورة الإخلاص',
    text: 'قل هو الله أحد الله الصمد لم يلد ولم يولد ولم يكن له كفوا أحد',
  },
  {
    id: 'falaq',
    label: 'سورة الفلق',
    text: 'قل أعوذ برب الفلق من شر ما خلق ومن شر غاسق إذا وقب ومن شر النفاثات في العقد ومن شر حاسد إذا حسد',
  },
  {
    id: 'nas',
    label: 'سورة الناس',
    text: 'قل أعوذ برب الناس ملك الناس إله الناس من شر الوسواس الخناس الذي يوسوس في صدور الناس من الجنة والناس',
  },
  {
    id: 'kursi',
    label: 'آية الكرسي',
    text: 'الله لا إله إلا هو الحي القيوم لا تأخذه سنة ولا نوم له ما في السماوات وما في الأرض من ذا الذي يشفع عنده إلا بإذنه يعلم ما بين أيديهم وما خلفهم ولا يحيطون بشيء من علمه إلا بما شاء وسع كرسيه السماوات والأرض ولا يؤوده حفظهما وهو العلي العظيم',
  },
];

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

interface FatwaItem {
  category: string;
  q: string;
  a: string;
}

const FATWA_CATEGORIES = ['الكل', 'القرآن', 'الطهارة', 'الصلاة', 'الصيام', 'الزكاة', 'المعاملات والآداب'];

const SHORT_FATWAS: FatwaItem[] = [
  {
    category: 'القرآن',
    q: 'هل يجوز قراءة القرآن من الهاتف بدون وضوء؟',
    a: 'يجوز لمس شاشة الهاتف وقراءة القرآن منها بدون وضوء عند أكثر أهل العلم المعاصرين؛ لأن الشاشة ليست مصحفاً ورقياً، وإن كان الوضوء أفضل وأعظم أجراً.',
  },
  {
    category: 'القرآن',
    q: 'ما حكم سجود التلاوة لمن قرأ آية سجدة؟',
    a: 'سجود التلاوة سنة مؤكدة عند جمهور العلماء (وواجب عند الحنفية)، يكبّر للسجود ويسجد واحدة يقول فيها: سبحان ربي الأعلى، ثم يرفع دون تشهد أو سلام خارج الصلاة.',
  },
  {
    category: 'القرآن',
    q: 'هل يجب ختم القرآن في رمضان؟',
    a: 'ليس واجباً، وإنما هو سنة ومنافسة مستحبة؛ والقدر الذي يخشع به قلبك وتتدبره هو الأفضل، ومن استطاع الختم مرة أو أكثر فله أجر عظيم.',
  },
  {
    category: 'القرآن',
    q: 'ما حكم نسيان دعاء ختم القرآن؟',
    a: 'لا حرج في ذلك، فالدعاء عند الختم مستحب بما تيسر من جوامع الدعاء وليس مقيداً بصيغة واجبة.',
  },
  {
    category: 'القرآن',
    q: 'هل يجوز قراءة القرآن للوالدين المتوفيين وإهداء الثواب؟',
    a: 'جمهور أهل العلم من الحنفية والحنابلة وكثير من المتأخرين يجيزون إهداء ثواب قراءة القرآن للمتوفي، مع اتفاق الجميع على وصول أجر الدعاء والصدقة الجارية له.',
  },
  {
    category: 'الطهارة',
    q: 'هل ينتقض الوضوء بخروج دم يسير من جرح أو فم؟',
    a: 'الراجح عند الشافعية والمالكية أن الدم الخارج من غير السبيلين لا ينقض الوضوء قلّ أو كثر، وإن كان الأحوط لمن تيسّر له إعادة الوضوء خروجاً من الخلاف.',
  },
  {
    category: 'الطهارة',
    q: 'ما حكم المسح على الجوارب (الشراب)؟',
    a: 'يجوز المسح على الخفين أو الجوارب السميكة الساترة للقدمين إذا لُبست على طهارة كاملة، يوماً وليلة للمقيم وثلاثة أيام بلياليها للمسافر.',
  },
  {
    category: 'الطهارة',
    q: 'متى يجوز التيمم بدلاً من الوضوء؟',
    a: 'يجوز عند فقد الماء أو تعذّر استعماله لمرض أو ضرر شديد أو خشية خروج الوقت في السفر؛ فيضرب بكفيه التراب الطاهر ضربة واحدة يمسح بها وجهه ثم كفيه.',
  },
  {
    category: 'الصلاة',
    q: 'ما حكم من نسي التشهد الأول في الصلاة الرباعية؟',
    a: 'إذا قام للثالثة وتذكر بعد أن استتم قائماً لا يرجع للتشهد الأول، بل يكمل صلاته ويسجد سجدتين للسهو قبل السلام (أو بعده).',
  },
  {
    category: 'الصلاة',
    q: 'هل تجب إعادة الصلاة إذا سرح المصلي؟',
    a: 'لا تجب إعادتها ما دام أتى بأركانها وشروطها، وإنما ينقص من أجرها بقدر ما غفل عنه؛ فليُقبل بقلبه ويستعذ بالله عند الوسوسة.',
  },
  {
    category: 'الصلاة',
    q: 'ما حكم صلاة الفريضة جالساً لمن يشتد عليه الألم؟',
    a: 'من عجز عن القيام أو شقّ عليه مشقة شديدة صلى جالساً، وإن لم يستطع الركوع والسجود أومأ بهما ويجعل سجوده أخفض من ركوعه، وله الأجر كاملاً.',
  },
  {
    category: 'الصلاة',
    q: 'هل يُقضى الوتر لمن نام عنه أو نسيه؟',
    a: 'نعم، يُستحب قضاؤه شفعاً من الضحى؛ فمن كان يوتر بثلاث صلاها أربعاً مثنى مثنى.',
  },
  {
    category: 'الصيام',
    q: 'هل استخدام بخاخ الربو أو قطرة العين يفطر الصائم؟',
    a: 'قطرة العين والأنف اليسيرة التي لا تصل للحلق وبخاخ الربو على قول كثير من المجامع الفقهية المعاصرة لا تفطر الصائم، والأفضل عند الاستطاعة تأجيل ما يمكن لما بعد الغروب.',
  },
  {
    category: 'الصيام',
    q: 'ما حكم من أكل أو شرب ناسياً في نهار رمضان؟',
    a: 'صومه صحيح تام بإجماع أهل العلم لقول النبي ﷺ: «فإنما أطعمه الله وسقاه»، ويلزمه التوقف فوراً بمجرد التذكر.',
  },
  {
    category: 'الصيام',
    q: 'هل يجوز الجمع بين نية قضاء رمضان وست شوال؟',
    a: 'الأفضل إفراد القضاء أولاً ثم صيام الست من شوال لتحصيل الأجر الكامل المذكور في الحديث: «من صام رمضان ثم أتبعه ستاً من شوال».',
  },
  {
    category: 'الزكاة',
    q: 'ما نصاب زكاة المال وكيف تُحسب؟',
    a: 'نصاب المال يعادل قيمة ٨٥ جراماً من الذهب الخالص (عيار ٢٤)، فإذا بلغ المال النصاب وحال عليه الحول الهجري وجب إخراج ربع العشر (٢.٥٪).',
  },
  {
    category: 'الزكاة',
    q: 'هل تجب الزكاة على الراتب الشهري الذي يُنفق أولاً بأول؟',
    a: 'لا زكاة على ما يُنفق في الحاجات الأساسية؛ وإنما تجب الزكاة على المدخر فقط إذا بلغ النصاب وحال عليه عام هجري كامل.',
  },
  {
    category: 'المعاملات والآداب',
    q: 'ما حكم ردّ السلام أثناء قراءة القرآن؟',
    a: 'يُشرع التوقف عند رأس الآية لردّ السلام لأنه واجب، ثم يعود القارئ إلى تلاوته دون حرج.',
  },
  {
    category: 'المعاملات والآداب',
    q: 'ما حكم قول «صدقة جارية» عن شخص حي؟',
    a: 'يجوز الصدقة عن الحي والميت، كسقي الماء وبناء المساجد ونشر العلم النافع، ويصل الأجر بإذن الله للطرفين.',
  },
  {
    category: 'المعاملات والآداب',
    q: 'ما حكم الغيبة وكيف يكفّر الإنسان عنها؟',
    a: 'الغيبة محرمة وكبيرة من كبائر الذنوب؛ وتكفيرها بالتوبة النصوح، والندم، وكثرة الاستغفار والدعاء لمن اغتابه وذكره بالخير في المجالس التي ذُمّ فيها.',
  },
];

interface HifzQuestion {
  cue: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

const HIFZ_PROMPTS: HifzQuestion[] = [
  {
    cue: 'سورة تبدأ بـ «قُلْ هُوَ اللَّهُ أَحَدٌ»',
    options: ['سورة الإخلاص', 'سورة الفلق', 'سورة الكافرون', 'سورة الناس'],
    correctIdx: 0,
    explanation: 'سورة الإخلاص (رقم ١١٢) هي التي تبدأ بـ «قل هو الله أحد» وتعدل ثلث القرآن.',
  },
  {
    cue: 'أطول سورة في القرآن الكريم',
    options: ['سورة آل عمران', 'سورة النساء', 'سورة البقرة', 'سورة الأعراف'],
    correctIdx: 2,
    explanation: 'سورة البقرة أطول سور القرآن الكريم بـ ٢٨٦ آية.',
  },
  {
    cue: 'السورة التي لا تبدأ بالبسملة',
    options: ['سورة الأنفال', 'سورة التوبة', 'سورة الفاتحة', 'سورة الرعد'],
    correctIdx: 1,
    explanation: 'سورة التوبة (رقم ٩) هي السورة الوحيدة التي لا تبدأ ببسم الله الرحمن الرحيم.',
  },
  {
    cue: 'سورة تُسمّى قلب القرآن (عند كثير من السلف)',
    options: ['سورة الملك', 'سورة الكهف', 'سورة الرحمن', 'سورة يس'],
    correctIdx: 3,
    explanation: 'سورة يس (رقم ٣٦) مشهورة بهذا الوصف عند كثير من السلف الصالح.',
  },
  {
    cue: 'سورة تكررت فيها البسملة مرتين',
    options: ['سورة النمل', 'سورة القصص', 'سورة الشعراء', 'سورة يوسف'],
    correctIdx: 0,
    explanation: 'في أول سورة النمل، وداخل الآية ٣٠ في كتاب سليمان: «إنه من سليمان وإنه بسم الله الرحمن الرحيم».',
  },
  {
    cue: 'أقصر سورة في القرآن الكريم',
    options: ['سورة العصر', 'سورة الكوثر', 'سورة النصر', 'سورة الإخلاص'],
    correctIdx: 1,
    explanation: 'سورة الكوثر (رقم ١٠٨) أقصر سور القرآن بـ ٣ آيات قصيرة.',
  },
  {
    cue: 'السورة التي تقي من فتنة الدجال عند قراءة أول عشر آيات منها',
    options: ['سورة الكهف', 'سورة الدخان', 'سورة الفتح', 'سورة الواقعة'],
    correctIdx: 0,
    explanation: 'ثبت في صحيح مسلم فضل حفظ وقراءة عشر آيات من أول سورة الكهف.',
  },
  {
    cue: 'سورة تُسمّى عروس القرآن في الأثر المشتهر',
    options: ['سورة الواقعة', 'سورة الرحمن', 'سورة تبارك', 'سورة مريم'],
    correctIdx: 1,
    explanation: 'سورة الرحمن (رقم ٥٥) تكررت فيها «فبأي آلاء ربكما تكذبان» ٣١ مرة.',
  },
  {
    cue: 'السورة الوحيدة التي سُميت باسم امرأة',
    options: ['سورة النساء', 'سورة الممتحنة', 'سورة مريم', 'سورة المجادلة'],
    correctIdx: 2,
    explanation: 'سورة مريم (رقم ١٩) هي السورة الوحيدة التي تحمل اسم امرأة.',
  },
  {
    cue: 'كم عدد أجزاء القرآن الكريم؟',
    options: ['٢٨ جزءاً', '٢٩ جزءاً', '٣٠ جزءاً', '٣٢ جزءاً'],
    correctIdx: 2,
    explanation: 'القرآن الكريم مقسم إلى ٣٠ جزءاً و٦٠ حزباً.',
  },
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
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [hifzScore, setHifzScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [fatwaCat, setFatwaCat] = useState<string>('الكل');
  const [savedKhatm, setSavedKhatm] = useState(false);

  // Interactive Hifz error corrector state (voice + typed recitation)
  const [passageId, setPassageId] = useState(HIFZ_CORRECTOR_PASSAGES[0].id);
  const [recitedText, setRecitedText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micNote, setMicNote] = useState('');
  const [checkedDiff, setCheckedDiff] = useState<{
    accuracy: number;
    words: { target: string; status: 'ok' | 'wrong' | 'missing'; spoken?: string }[];
  } | null>(null);

  const selectedPassage =
    HIFZ_CORRECTOR_PASSAGES.find((p) => p.id === passageId) ?? HIFZ_CORRECTOR_PASSAGES[0];

  const handleVoiceRecite = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicNote('الميكروفون للتعرّف الصوتي غير مدعوم في هذا المتصفح — يمكنك الكتابة مباشرة بالأسفل.');
      return;
    }
    setMicNote('تحدّث الآن واقرأ الآيات بصوت واضح...');
    setIsListening(true);
    try {
      const rec = new SpeechRec() as {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      rec.lang = 'ar-SA';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (ev) => {
        let full = '';
        for (let i = 0; i < ev.results.length; i++) {
          full += ev.results[i][0].transcript + ' ';
        }
        setRecitedText(full.trim());
      };
      rec.onerror = () => {
        setIsListening(false);
        setMicNote('تعذّر التقاط الصوت — تأكد من السماح بالميكروفون أو اكتب النص يدوياً.');
      };
      rec.onend = () => {
        setIsListening(false);
        setMicNote('تم تسجيل تلاوتك — اضغط «تصحيح التلاوة الآن».');
      };
      rec.start();
    } catch {
      setIsListening(false);
      setMicNote('تعذّر تشغيل الميكروفون — جرّب الكتابة اليدوية.');
    }
  };

  const handleCheckRecitation = () => {
    const targetWords = selectedPassage.text.trim().split(/\s+/);
    const spokenWordsRaw = recitedText.trim().split(/\s+/).filter(Boolean);
    const normTarget = targetWords.map(normalizeArabicForHifz);
    const normSpoken = spokenWordsRaw.map(normalizeArabicForHifz);

    let okCount = 0;
    const words = targetWords.map((t, i) => {
      const s = normSpoken[i];
      if (!s) {
        return { target: t, status: 'missing' as const };
      }
      if (s === normTarget[i]) {
        okCount++;
        return { target: t, status: 'ok' as const, spoken: spokenWordsRaw[i] };
      }
      return { target: t, status: 'wrong' as const, spoken: spokenWordsRaw[i] };
    });

    const accuracy = Math.round((okCount / Math.max(1, targetWords.length)) * 100);
    setCheckedDiff({ accuracy, words });
  };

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

  const currentQ = HIFZ_PROMPTS[hifzIdx];
  const isFinished = hifzIdx >= HIFZ_PROMPTS.length;

  const handleSelectOption = (idx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    setAnsweredCount((c) => c + 1);
    if (idx === currentQ.correctIdx) {
      setHifzScore((s) => s + 1);
    }
  };

  const handleNextQuestion = () => {
    setSelectedOpt(null);
    setHifzIdx((i) => i + 1);
  };

  const handleRestartHifz = () => {
    setHifzIdx(0);
    setSelectedOpt(null);
    setHifzScore(0);
    setAnsweredCount(0);
  };

  const filteredFatwas =
    fatwaCat === 'الكل' ? SHORT_FATWAS : SHORT_FATWAS.filter((f) => f.category === fatwaCat);

  const handleSaveKhatmImage = async () => {
    const ok = await saveCardAsImage({
      title: 'دعاء ختم القرآن الكريم',
      text: KHATM_DUA_TEXT,
      source: 'من جوامع الدعاء بعد ختم القرآن',
      filename: 'khatm-dua',
    });
    if (ok) {
      setSavedKhatm(true);
      setTimeout(() => setSavedKhatm(false), 1800);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
            <Wrench className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
            <span>أدوات القرآن الكريم</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            مجموعة شاملة من الأدوات المعينة على الحفظ والفهم والتجويد والفتاوى والتلاوة.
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
          <div className="space-y-5 max-w-xl mx-auto">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">اختبار الحفظ التفاعلي</h2>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] tabular-nums">
                النتيجة: {toArabicIndic(hifzScore)} / {toArabicIndic(answeredCount)}
              </span>
            </div>

            {/* Interactive Recitation Error Corrector */}
            <div className="rounded-2xl bg-[#F8F6F1] dark:bg-[#0E1613] border border-[#14533C]/20 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#14533C] dark:text-[#66C7A3] font-bold text-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>المصحّح التفاعلي للحفظ (صوت أو كتابة)</span>
                </div>
                <select
                  value={passageId}
                  onChange={(e) => {
                    setPassageId(e.target.value);
                    setCheckedDiff(null);
                    setRecitedText('');
                  }}
                  className="rounded-lg bg-white dark:bg-[#121A17] border border-[#181A18]/15 dark:border-white/15 px-3 py-1.5 text-xs font-medium"
                >
                  {HIFZ_CORRECTOR_PASSAGES.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>

              <textarea
                value={recitedText}
                onChange={(e) => setRecitedText(e.target.value)}
                rows={3}
                placeholder={`سمّع «${selectedPassage.label}» من حفظك كتابةً أو اضغط زر الميكروفون...`}
                className="w-full rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 p-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#14533C]/35"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleVoiceRecite}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    isListening
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#14533C] text-white hover:bg-[#0f422f]'
                  }`}
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{isListening ? 'جارٍ الاستماع...' : 'تسميع بالصوت'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCheckRecitation}
                  disabled={!recitedText.trim()}
                  className="px-4 py-2 rounded-xl bg-[#9A7B3E] hover:bg-[#826630] disabled:opacity-50 text-white text-xs font-bold"
                >
                  تصحيح التلاوة الآن
                </button>
                <button
                  type="button"
                  onClick={() => speakArabicMale(selectedPassage.text, { rate: 0.85, pitch: 0.88 })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#14533C]/30 text-[#14533C] dark:text-[#66C7A3] text-xs font-semibold hover:bg-[#14533C]/10"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>سماع النطق الصحيح</span>
                </button>
              </div>

              {micNote && <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">{micNote}</p>}

              {checkedDiff && (
                <div className="rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#181A18] dark:text-[#F2EFE9]">نتيجة التصحيح كلمة بكلمة:</span>
                    <span className={checkedDiff.accuracy >= 85 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}>
                      نسبة الدقة: {toArabicIndic(checkedDiff.accuracy)}٪
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 leading-loose">
                    {checkedDiff.words.map((w, i) => (
                      <span
                        key={i}
                        title={
                          w.status === 'ok'
                            ? 'صحيح'
                            : w.status === 'missing'
                            ? 'كلمة ناقصة'
                            : `قلتَ: ${w.spoken}`
                        }
                        className={`px-2 py-0.5 rounded-lg text-sm font-medium border ${
                          w.status === 'ok'
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-800 dark:text-emerald-200'
                            : w.status === 'missing'
                            ? 'bg-amber-500/15 border-amber-500/35 text-amber-800 dark:text-amber-200'
                            : 'bg-rose-500/15 border-rose-500/35 text-rose-800 dark:text-rose-200'
                        }`}
                      >
                        {w.target}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">
                    أخضر: صحيح · أحمر: خطأ أو تبديل · أصفر: كلمة ناقصة لم تُقرأ.
                  </p>
                </div>
              )}
            </div>

            {isFinished ? (
              <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#17150F] border border-[#C9B382]/40 p-7 text-center space-y-4">
                <Trophy className="w-10 h-10 text-[#9A7B3E] dark:text-[#E2C27A] mx-auto" />
                <p className="text-xl font-bold text-[#14533C] dark:text-[#9BE2C6]">
                  أحسنت! نتيجتك {toArabicIndic(hifzScore)} من {toArabicIndic(HIFZ_PROMPTS.length)}
                </p>
                <p className="text-sm text-[#5E625D] dark:text-[#A5AEA8]">
                  {hifzScore >= 8
                    ? 'ما شاء الله، حفظ ومعرفة قرآنية ممتازة!'
                    : hifzScore >= 5
                    ? 'جيد جداً، استمر في المراجعة والتدبر.'
                    : 'بداية طيبة، أعد المحاولة لتثبيت معلوماتك القرآنية.'}
                </p>
                <button
                  type="button"
                  onClick={handleRestartHifz}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#14533C] text-white text-sm font-medium hover:bg-[#0f422f]"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>إعادة الاختبار</span>
                </button>
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#17150F] border border-[#C9B382]/40 p-5 sm:p-6 space-y-2 text-center">
                  <p className="text-xs font-medium text-[#9A7B3E] dark:text-[#E2C27A]">
                    السؤال {toArabicIndic(hifzIdx + 1)} من {toArabicIndic(HIFZ_PROMPTS.length)}
                  </p>
                  <p className="text-lg sm:text-xl font-semibold text-[#181A18] dark:text-[#F5EFE0]">
                    {currentQ.cue}
                  </p>
                  <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">
                    اختر الإجابة الصحيحة بنفسك:
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentQ.options.map((opt, idx) => {
                    const answered = selectedOpt !== null;
                    const isCorrect = idx === currentQ.correctIdx;
                    const isChosen = idx === selectedOpt;
                    let cls =
                      'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/12 dark:border-white/12 text-[#181A18] dark:text-[#EAE7E1] hover:border-[#14533C]/50';
                    if (answered) {
                      if (isCorrect) {
                        cls = 'bg-emerald-600/15 border-emerald-600 text-emerald-800 dark:text-emerald-300 font-semibold';
                      } else if (isChosen) {
                        cls = 'bg-rose-600/15 border-rose-600 text-rose-700 dark:text-rose-300';
                      } else {
                        cls = 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/8 dark:border-white/8 opacity-55';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => handleSelectOption(idx)}
                        className={`rounded-xl border px-4 py-3.5 text-sm text-right flex items-center justify-between gap-2 transition-all ${cls}`}
                      >
                        <span>{opt}</span>
                        {answered && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />}
                        {answered && isChosen && !isCorrect && <XCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />}
                      </button>
                    );
                  })}
                </div>

                {selectedOpt !== null && (
                  <div className="space-y-3 animate-fade-in">
                    <div
                      className={`rounded-xl p-4 text-xs sm:text-sm leading-relaxed border ${
                        selectedOpt === currentQ.correctIdx
                          ? 'bg-emerald-600/10 border-emerald-600/30 text-emerald-900 dark:text-emerald-200'
                          : 'bg-rose-600/10 border-rose-600/30 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      <p className="font-bold mb-1">
                        {selectedOpt === currentQ.correctIdx ? 'إجابة صحيحة! أحسنت' : `الإجابة الصحيحة: ${currentQ.options[currentQ.correctIdx]}`}
                      </p>
                      <p>{currentQ.explanation}</p>
                    </div>
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#14533C] text-white text-sm font-medium hover:bg-[#0f422f]"
                      >
                        <span>{hifzIdx + 1 === HIFZ_PROMPTS.length ? 'عرض النتيجة النهائية' : 'السؤال التالي'}</span>
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                فتاوى وأحكام ميسّرة ({toArabicIndic(filteredFatwas.length)})
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FATWA_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFatwaCat(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    fatwaCat === cat
                      ? 'bg-[#14533C] text-white border-[#14533C]'
                      : 'border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3] hover:border-[#14533C]/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredFatwas.map((f) => (
                <div key={f.q} className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold text-[#181A18] dark:text-[#F2EFE9]">{f.q}</h3>
                    <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#D4B46E]/20 text-[#8A6B29] dark:text-[#E2C27A]">
                      {f.category}
                    </span>
                  </div>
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">دعاء ختم القرآن الكريم</h2>
              <button
                type="button"
                onClick={() => void handleSaveKhatmImage()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f]"
              >
                {savedKhatm ? <Check className="w-3.5 h-3.5 text-[#E2C27A]" /> : <Download className="w-3.5 h-3.5" />}
                <span>{savedKhatm ? 'تم حفظ الصورة' : 'حفظ كصورة بشعار يقين'}</span>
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
