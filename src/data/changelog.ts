export const APP_VERSION = '3.4.0';
export const SEEN_VERSION_LS_KEY = 'yaqeen_seen_version';
export const WHATS_NEW_VERSION_LS_KEY = 'whatsNewVersion';
export const SEEN_SETTINGS_BADGE_LS_KEY = 'yaqeen_seen_settings_v34';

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
    | 'tawasheeh'
    | 'occasions'
    | 'sunnah';
}

export const LATEST_RELEASE_HIGHLIGHTS: ChangelogItem[] = [
  {
    id: 'tawasheeh-offline-v34',
    title: 'قسم «تواشيح وابتهالات» المستقل — ٣٢ مقطعًا كاملًا بدون نت',
    description:
      'قسم مستقل كليًا عن «استمع للقرآن» يضم ١٤ ابتهالًا كاملًا للشيخ نصر الدين طوبار و١٨ ابتهالًا كاملًا للشيخ سيد النقشبندي، مع تبويب «المحمّل بدون نت»، وتحميل بشريط تقدّم فعلي وإلغاء وحذف، ومشغل سفلي مستمر يعمل أثناء التنقل.',
    badge: 'جديد',
    action: 'tawasheeh',
  },
  {
    id: 'silent-speech-dedupe-v34',
    title: 'منع تكرار الإشعارات والصوت الصامت للأذان والنطق',
    description:
      'معرّف فريد (nid) ووسم (tag) لكل إشعار، وقناة صامتة لإشعارات الأذان والنطق حتى لا تتداخل نغمة النظام فوق الصوت، مع منع تشغيل أي صوت تلقائيًا عند الفتح العادي أو تحديث الصفحة.',
    badge: 'تحديث',
    action: 'settings',
  },
  {
    id: 'unified-logo-cards-v34',
    title: 'توحيد ألوان كروت الحفظ والمشاركة مع اللوجو الجديد',
    description:
      'جميع صور وكروت الحفظ والمشاركة (الأدعية، الأذكار، الأحاديث، آية اليوم، الصدقة الجارية، وشهادات القرآن) تتناسق تلقائيًا مع ألوان اللوجو الجديد (العاجي #F5F1E6 والأخضر #184534 والذهبي #D1BC94) في وضعي النهار والليل.',
    badge: 'هوية موحدة',
    action: 'cards',
  },
  {
    id: 'listen-quran-obada',
    title: 'قسم «استمع للقرآن» — قراء مصر والسعودية والشيخ محمد عبادة',
    description:
      'قسم صوتي كامل يضم كبار القراء المصريين والسعوديين مع المصحف المرتل الكامل للشيخ محمد عبادة (١١٤ سورة) وتشغيل متواصل.',
    badge: 'مميز',
    action: 'listen',
  },
  {
    id: 'sunnah-books-hisn',
    title: 'مكتبة كتب السنن النبوية (الأصول التسعة) + حصن المسلم الكامل',
    description:
      'تصفح وقراءة كتب السنن التسعة مع جدول الإحصائيات وفهرس كل كتاب، بالإضافة لاكتمال فهرس حصن المسلم (١٣٢ باباً) وفهرس الأذكار والأدعية.',
    badge: 'مميز',
    action: 'sunnah',
  },
];

export const NEW_NAV_BADGES = new Set<string>([
  'tawasheeh',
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
