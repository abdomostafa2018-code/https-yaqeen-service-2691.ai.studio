import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  BookOpen,
  Compass,
  Star,
  Shield,
  Calendar,
  HeartHandshake,
  ChevronLeft,
} from 'lucide-react';
import type {
  AppRoute,
  CalendarSubTab,
  HadithSubTab,
  HabitsSubTab,
  PrayerGuideSubTab,
} from '../types';
import { normalizeArabic, SURAH_AUDIO_LIST, toArabicIndic } from '../data/quranData';
import { ASMA_UL_HUSNA } from '../data/asmaUlHusna';
import { RUQYAH_ITEMS } from '../data/ruqyahData';
import { RELIGIOUS_STORIES } from '../data/storiesData';
import { FOUR_IMAMS } from '../data/imamsData';
import { TEN_PROMISED_LIST } from '../data/tenPromisedData';

interface SearchEntry {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  route: AppRoute;
  options?: {
    prayerGuideTab?: PrayerGuideSubTab;
    habitsTab?: HabitsSubTab;
    calendarTab?: CalendarSubTab;
    hadithTab?: HadithSubTab;
    surahNumber?: number;
  };
  icon: typeof BookOpen;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (
    route: AppRoute,
    options?: {
      prayerGuideTab?: PrayerGuideSubTab;
      habitsTab?: HabitsSubTab;
      calendarTab?: CalendarSubTab;
      hadithTab?: HadithSubTab;
      surahNumber?: number;
    }
  ) => void;
}

const STATIC_SHORTCUTS: SearchEntry[] = [
  {
    id: 'sc-qibla',
    title: 'بوصلة القبلة واتجاه الكعبة',
    subtitle: 'تحديد القبلة بدقة فلكياً وحساب المسافة',
    category: 'الصلاة',
    route: 'prayer-guide',
    options: { prayerGuideTab: 'qibla' },
    icon: Compass,
  },
  {
    id: 'sc-prayer-steps',
    title: 'تعليم الصلاة والوضوء خطوة بخطوة',
    subtitle: 'صفة الصلاة، المسافر والمريض، الجماعة، الجنازة، الاستخارة',
    category: 'الصلاة',
    route: 'prayer-guide',
    options: { prayerGuideTab: 'steps' },
    icon: Compass,
  },
  {
    id: 'sc-schedule',
    title: 'أوقات النهي والصلوات الخمس والسنن',
    subtitle: 'عدد الركعات وأوقات الكراهة ومستثنياتها',
    category: 'الصلاة',
    route: 'prayer-guide',
    options: { prayerGuideTab: 'schedule' },
    icon: Compass,
  },
  {
    id: 'sc-tracker',
    title: 'متابعة الصلوات الخمس اليومية',
    subtitle: 'سجل صلواتك في وقتها أو جماعة أو قضاء',
    category: 'عاداتي',
    route: 'habits',
    options: { habitsTab: 'prayers' },
    icon: HeartHandshake,
  },
  {
    id: 'sc-zakat',
    title: 'حاسبة الزكاة الشرعية',
    subtitle: 'نصاب الذهب والفضة والنقود وعروض التجارة',
    category: 'عاداتي',
    route: 'habits',
    options: { habitsTab: 'zakat' },
    icon: HeartHandshake,
  },
  {
    id: 'sc-friday',
    title: 'عبادات وسنن يوم الجمعة',
    subtitle: 'سورة الكهف، عداد الصلاة على النبي ﷺ، ساعة الإجابة',
    category: 'عاداتي',
    route: 'habits',
    options: { habitsTab: 'friday' },
    icon: HeartHandshake,
  },
  {
    id: 'sc-adhkar',
    title: 'أذكار الصباح والمساء وبعد الصلاة والنوم',
    subtitle: 'بعدّاد تفاعلي ومسبحة إلكترونية',
    category: 'الأذكار',
    route: 'hadith-adhkar',
    options: { hadithTab: 'adhkar' },
    icon: Star,
  },
  {
    id: 'sc-duas',
    title: 'الأدعية الجامعة والقرآنية والنبوية',
    subtitle: 'أدعية تفريج الكرب والرزق والشفاء والوالدين',
    category: 'الأذكار',
    route: 'hadith-adhkar',
    options: { hadithTab: 'duas' },
    icon: Star,
  },
  {
    id: 'sc-ruqyah',
    title: 'الرقية الشرعية الشاملة',
    subtitle: 'الضوابط والآيات والأدعية النبوية للشفاء والتحصين',
    category: 'التحصين',
    route: 'hadith-adhkar',
    options: { hadithTab: 'ruqyah' },
    icon: Shield,
  },
  {
    id: 'sc-calendar',
    title: 'التقويم الهجري والمناسبات وأيام الصيام',
    subtitle: 'الأيام البيض، الإثنين والخميس، رمضان والأعياد',
    category: 'التقويم',
    route: 'calendar',
    options: { calendarTab: 'calendar' },
    icon: Calendar,
  },
  {
    id: 'sc-cards',
    title: 'صانع البطاقات والفيديو الديني بالصوت',
    subtitle: 'تصميم بطاقة أو فيديو بآية قرآنية تتحرك مع صوت المقرئ',
    category: 'التصميم',
    route: 'cards',
    icon: Star,
  },
  {
    id: 'sc-umrah',
    title: 'العمرة والطواف التفاعلي',
    subtitle: 'دليل المناسك خطوة بخطوة وعداد حي لسبعة أشواط الطواف والسعي',
    category: 'الصلاة والمناسك',
    route: 'prayer-guide',
    options: { prayerGuideTab: 'umrah' },
    icon: Compass,
  },
  {
    id: 'sc-journal',
    title: 'دفتر الدعاء والمحاسبة اليومية',
    subtitle: 'أدعيتك الخاصة وسجل الإجابة وتدوينات الامتنان والتدبر محلياً',
    category: 'عاداتي',
    route: 'habits',
    options: { habitsTab: 'journal' },
    icon: HeartHandshake,
  },
  {
    id: 'sc-fidyah',
    title: 'فدية الصيام وكفارة اليمين والنسخ الاحتياطي',
    subtitle: 'حاسبة الفدية والكفارة مع تصدير واستعادة بياناتك بأمان',
    category: 'عاداتي',
    route: 'habits',
    options: { habitsTab: 'zakat' },
    icon: HeartHandshake,
  },
  {
    id: 'sc-qada',
    title: 'مُتتبّع القضاء والفوائت (الصلوات والصيام)',
    subtitle: 'خطة ميسّرة لقضاء الصلوات الفائتة وأيام الصيام مع موعد الإتمام المتوقع',
    category: 'عاداتي',
    route: 'habits',
    options: { habitsTab: 'prayers' },
    icon: Compass,
  },
  {
    id: 'sc-inheritance',
    title: 'حاسبة المواريث الشرعية المبسّطة',
    subtitle: 'حساب الأنصبة والفروض والتعصيب والعول والرد والمسألة العمرية',
    category: 'عاداتي',
    route: 'habits',
    options: { habitsTab: 'zakat' },
    icon: HeartHandshake,
  },
  {
    id: 'sc-quiz',
    title: 'اختبر معرفتك الإسلامية',
    subtitle: 'مسابقة ثقافية في القرآن والسيرة والفقه والصحابة مع الشرح العلمي',
    category: 'القصص والتعلّم',
    route: 'stories',
    icon: Star,
  },
  {
    id: 'sc-ask-ai',
    title: 'اسأل يقين',
    subtitle: 'مساعد معرفي يجيب على أسئلتك الدينية والعبادية بوضوح',
    category: 'مساعدة معرفية',
    route: 'ask-ai',
    icon: Star,
  },
  {
    id: 'sc-mosques',
    title: 'المساجد القريبة مني',
    subtitle: 'خريطة تفاعلية لأقرب المساجد والاتجاهات المباشرة',
    category: 'الصلاة',
    route: 'mosques',
    icon: Compass,
  },
  {
    id: 'sc-radio',
    title: 'راديو القرآن الكريم (مصر والسعودية)',
    subtitle: 'بث إذاعي مباشر من القاهرة والمملكة العربية السعودية',
    category: 'الصوتيات',
    route: 'radio',
    icon: BookOpen,
  },
  {
    id: 'sc-tasbih',
    title: 'المسبحة الإلكترونية',
    subtitle: 'عدّاد تسبيح تفاعلي مع حفظ الإجمالي اليومي والكلي',
    category: 'الأذكار',
    route: 'tasbih',
    icon: Star,
  },
  {
    id: 'sc-ramadan-quiz',
    title: 'مسابقة رمضان اليومية',
    subtitle: 'سؤال واحد متجدد يومياً مع الشرح العلمي',
    category: 'المسابقات',
    route: 'ramadan-quiz',
    icon: Star,
  },
  {
    id: 'sc-khatmah-challenge',
    title: 'تحدي الختمة القرآنية',
    subtitle: 'شارات المواظبة وتنبيه الورد الفائت ومشاركة الإنجاز',
    category: 'المصحف',
    route: 'khatmah',
    icon: BookOpen,
  },
  {
    id: 'sc-adhan',
    title: 'الأذان الصوتي والإقامة ودعاء ما بعد الأذان',
    subtitle: 'استمع لأذان الحرمين والقاهرة والفجر مع الدعاء المأثور',
    category: 'الصلاة',
    route: 'prayer-guide',
    options: { prayerGuideTab: 'adhan' },
    icon: Compass,
  },
];

export function GlobalSearchModal({ isOpen, onClose, onNavigate }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const allEntries = useMemo<SearchEntry[]>(() => {
    const surahs: SearchEntry[] = SURAH_AUDIO_LIST.map((s) => ({
      id: `surah-${s.number}`,
      title: `سورة ${s.name}`,
      subtitle: `${s.revelationType} · ${toArabicIndic(s.ayahCount)} آية · ترتيب ${toArabicIndic(s.number)}`,
      category: 'المصحف',
      route: 'mushaf',
      options: { surahNumber: s.number },
      icon: BookOpen,
    }));

    const asma: SearchEntry[] = ASMA_UL_HUSNA.map((a) => ({
      id: `asma-${a.number}`,
      title: `${a.name} (${a.number})`,
      subtitle: a.meaning,
      category: 'أسماء الله',
      route: 'hadith-adhkar',
      options: { hadithTab: 'asma' },
      icon: Star,
    }));

    const ruqyah: SearchEntry[] = RUQYAH_ITEMS.map((r) => ({
      id: `rq-${r.id}`,
      title: r.title,
      subtitle: r.summary,
      category: 'الرقية الشرعية',
      route: 'hadith-adhkar',
      options: { hadithTab: 'ruqyah' },
      icon: Shield,
    }));

    const stories: SearchEntry[] = RELIGIOUS_STORIES.map((st) => ({
      id: `story-${st.id}`,
      title: st.title,
      subtitle: `${st.category} · ${st.subtitle}`,
      category: 'القصص',
      route: 'stories',
      icon: BookOpen,
    }));

    const imams: SearchEntry[] = FOUR_IMAMS.map((im) => ({
      id: `imam-${im.id}`,
      title: im.name,
      subtitle: `${im.kunya} · ${im.birthplace}`,
      category: 'الأئمة الأربعة',
      route: 'calendar',
      options: { calendarTab: 'imams' },
      icon: Calendar,
    }));

    const promised: SearchEntry[] = TEN_PROMISED_LIST.map((p) => ({
      id: `ten-${p.id}`,
      title: p.name,
      subtitle: p.title,
      category: 'العشرة المبشرون',
      route: 'calendar',
      options: { calendarTab: 'ten-promised' },
      icon: Star,
    }));

    return [...STATIC_SHORTCUTS, ...surahs, ...ruqyah, ...asma, ...stories, ...imams, ...promised];
  }, []);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const results = useMemo(() => {
    const q = normalizeArabic(query.trim());
    if (!q) return STATIC_SHORTCUTS;
    return allEntries
      .filter(
        (e) =>
          normalizeArabic(e.title).includes(q) ||
          normalizeArabic(e.subtitle).includes(q) ||
          normalizeArabic(e.category).includes(q)
      )
      .slice(0, 18);
  }, [query, allEntries]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-start justify-center p-4 pt-16 sm:pt-24 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="البحث السريع في يقين"
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#181A18]/10 dark:border-white/10">
          <Search className="w-5 h-5 text-[#14533C] dark:text-[#66C7A3] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن سورة، قبلة، زكاة، رقية، اسم من أسماء الله، قصة، أو إمام..."
            className="flex-1 bg-transparent text-sm sm:text-base text-[#181A18] dark:text-[#F2EFE9] placeholder:text-[#8E928C] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center shrink-0"
            aria-label="إغلاق البحث"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6B6E68] dark:text-[#9CA5A0]">
              لا توجد نتائج مطابقة لـ «{query}».
            </div>
          ) : (
            results.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.route, item.options);
                    onClose();
                  }}
                  className="w-full text-right flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl hover:bg-[#F4F1EA] dark:hover:bg-white/8 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#181A18] dark:text-[#F2EFE9] truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] truncate">
                        {item.category} · {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ChevronLeft className="w-4 h-4 text-[#8E928C] shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
