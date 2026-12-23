export const APP_VERSION = '3.1.0';
export const SEEN_VERSION_LS_KEY = 'yaqeen_seen_version';
export const SEEN_SETTINGS_BADGE_LS_KEY = 'yaqeen_seen_settings_v31';

export interface ChangelogItem {
  id: string;
  title: string;
  description: string;
  badge: string;
  action?:
    | 'settings'
    | 'mushaf'
    | 'cards'
    | 'radio'
    | 'nawawi'
    | 'tools'
    | 'learn'
    | 'quran-quiz'
    | 'deceased'
    | 'widget'
    | 'listen'
    | 'occasions'
    | 'sunnah';
}

export const LATEST_RELEASE_HIGHLIGHTS: ChangelogItem[] = [
  {
    id: 'real-muezzin-fix',
    title: 'إصلاح صوت المؤذن الحقيقي (بدون موسيقى) + تنبيه قبل ١٠ دقائق',
    description:
      'تم استبدال روابط الأذان القديمة بتسجيلات حقيقية موثوقة لمؤذنين (الحرم المكي، النبوي، القاهرة، الفجر)، وإزالة النغمة الموسيقية نهائياً، مع تنبيه «اقتربت الصلاة — متبقي ١٠ دقائق».',
    badge: 'NEW',
    action: 'settings',
  },
  {
    id: 'listen-quran-obada',
    title: 'قسم «استمع للقرآن» — قراء مصر والسعودية والشيخ محمد عبادة',
    description:
      'قسم صوتي كامل يضم كبار القراء المصريين والسعوديين مع المصحف المرتل الكامل للشيخ محمد عبادة (١١٤ سورة) وتشغيل متواصل.',
    badge: 'NEW',
    action: 'listen',
  },
  {
    id: 'sunnah-books-hisn',
    title: 'مكتبة كتب السنن النبوية (الأصول التسعة) + حصن المسلم الكامل (١٣٢ باباً)',
    description:
      'تصفح وقراءة كتب السنن التسعة مع جدول عدد الكتب والأبواب والأحاديث وفهرس كل كتاب، بالإضافة لاكتمال فهرس حصن المسلم (١٣٢ باباً) وفهرس الأذكار والأدعية.',
    badge: 'NEW',
    action: 'sunnah',
  },
  {
    id: 'standalone-occasions',
    title: 'قسم «المناسبات القادمة» مستقل مع عداد بالثانية وفرق الرؤية',
    description:
      'عدّ تنازلي مباشر لكل مناسبة إسلامية باليوم والساعة والدقيقة والثانية مع ضبط فرق الرؤية الشرعية حسب البلد والتعديل اليدوي (+١ / -١ يوم).',
    badge: 'NEW',
    action: 'occasions',
  },
  {
    id: 'splash-image-light',
    title: 'شاشة بداية هادئة + حفظ آية ودعاء اليوم كصورة بالشعار + أداء أخف',
    description:
      'شاشة ترحيب سريعة بالشعار والآية الكريمة، وحفظ بطاقة آية ودعاء اليوم كاملة كصورة على الهاتف مع شعار يقين، وتسريع تحميل الموقع على الجوال.',
    badge: 'NEW',
    action: 'widget',
  },
];

export const NEW_NAV_BADGES = new Set<string>([
  'listen',
  'occasions',
  'sunnah',
  'learn',
  'nawawi',
  'tools',
  'quran-quiz',
  'deceased',
  'widget',
  'cards',
  'ramadan-quiz',
]);
