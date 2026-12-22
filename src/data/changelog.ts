export const APP_VERSION = '3.0.0';
export const SEEN_VERSION_LS_KEY = 'yaqeen_seen_version';
export const SEEN_SETTINGS_BADGE_LS_KEY = 'yaqeen_seen_settings_v30';

export interface ChangelogItem {
  id: string;
  title: string;
  description: string;
  badge: string;
  action?: 'settings' | 'mushaf' | 'cards' | 'radio' | 'nawawi' | 'tools' | 'learn' | 'quran-quiz' | 'deceased' | 'widget';
}

export const LATEST_RELEASE_HIGHLIGHTS: ChangelogItem[] = [
  {
    id: 'video-audio-instant',
    title: 'تشغيل صوت الفيديو والخلفيات الجديدة تلقائياً',
    description:
      'تم تفعيل الصوت مباشرة عند اختيار أي قالب فيديو (رمضان، العيد، الطبيعة)، وإضافة خلفيات الجبال والبحار والمساجد والحدائق وزينة رمضان وصلاة العيد.',
    badge: 'NEW',
    action: 'cards',
  },
  {
    id: 'adhan-offline-notifications',
    title: 'الأذان بدون نت ونفحات قرآنية كل ٥ ساعات',
    description:
      'المؤذنون يعملون الآن عبر تنبيه صوتي روحاني فوري بدون إنترنت مع إشعارات المتصفح المحسّنة، وإصلاح تذكيرات الصلاة على النبي والاستغفار والتسبيح.',
    badge: 'NEW',
    action: 'settings',
  },
  {
    id: 'nawawi-learn-tools',
    title: 'الأربعين النووية + قسم تعلّم + الأدوات + اختبار القرآن',
    description:
      'أُضيفت أقسام كاملة جديدة: الأربعين النووية مع الشرح وترجمة الراوي والصوت والفيديو، خطط ومواضيع القرآن، ٨ أدوات قرآنية، واختبار معلومات القرآن (٥–٥٠ سؤالاً).',
    badge: 'NEW',
    action: 'tools',
  },
  {
    id: 'deceased-sadaqah',
    title: 'الدعاء والصدقة الجارية للمتوفي مع صورة ومشاركة',
    description:
      'صمّم بطاقة صدقة جارية للمتوفي بأدعية وآيات قرآنية مع إمكانية إضافة صورة المتوفي ومشاركتها بسهولة.',
    badge: 'NEW',
    action: 'deceased',
  },
  {
    id: 'widget-and-radio',
    title: 'ويدجت الآيات والأذكار + راديو يعمل في الخلفية',
    description:
      'الراديو يستمر الآن بالعمل عند التصفح والرجوع مع ظهور عبارة «جاري التحميل...» ومستوى صوت فعّال، بالإضافة لصفحة ويدجت جاهزة للشاشة الرئيسية.',
    badge: 'NEW',
    action: 'widget',
  },
];

export const NEW_NAV_BADGES = new Set<string>([
  'learn',
  'nawawi',
  'tools',
  'quran-quiz',
  'deceased',
  'widget',
  'cards',
  'ramadan-quiz',
]);
