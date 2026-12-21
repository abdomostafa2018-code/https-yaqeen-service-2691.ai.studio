export const APP_VERSION = '2.4.0';
export const SEEN_VERSION_LS_KEY = 'yaqeen_seen_version';
export const SEEN_SETTINGS_BADGE_LS_KEY = 'yaqeen_seen_settings_v24';

export interface ChangelogItem {
  id: string;
  title: string;
  description: string;
  badge: string;
  action?: 'settings' | 'mushaf' | 'cards' | 'radio';
}

export const LATEST_RELEASE_HIGHLIGHTS: ChangelogItem[] = [
  {
    id: 'settings-adhan-salawat',
    title: 'إعدادات الأذان و«صلِّ على محمد ﷺ»',
    description:
      'تحكم كامل في صوت الأذان واختيار المؤذن، دعاء ما بعد الأذان تلقائياً، وتذكير متكرر للصلاة على النبي ﷺ مع تحديد ساعات الهدوء، وتذكير قيام الليل وحجم الخط.',
    badge: 'جديد',
    action: 'settings',
  },
  {
    id: 'full-offline-tafsir',
    title: 'المصحف والتفسير كاملاً بدون إنترنت',
    description:
      'تم حفظ المصحف كاملاً (١١٤ سورة) مع التفسير الميسّر كاملاً للعمل دون نت، بالإضافة لحفظ التلاوات وصوتيات الأذان التي تستمع إليها تلقائياً.',
    badge: 'جديد',
    action: 'mushaf',
  },
  {
    id: 'offline-everywhere',
    title: 'كل الأقسام تعمل بدون نت ما عدا الراديو',
    description:
      'الأذكار، المسبحة، المواقيت، البطاقات والفيديوهات، وأسئلة «اسأل يقين» الشائعة تعمل بدون إنترنت، بينما البث الإذاعي المباشر فقط يحتاج إنترنت.',
    badge: 'جديد',
    action: 'radio',
  },
  {
    id: 'cards-videos-300',
    title: 'مكتبة ٣٠٠+ خلفية و١٠٠+ فيديو إسلامي',
    description:
      'خلفيات متنوعة للقرآن ورمضان وعيد الفطر وعيد الأضحى مع مؤثرات فيديو جاهزة للمشاركة بدون إنترنت.',
    badge: 'محدّث',
    action: 'cards',
  },
  {
    id: 'tasbih-custom',
    title: 'المسبحة الإلكترونية: ذكر خاص والمسافة',
    description:
      'أضف أذكارك الخاصة واحفظها على جهازك، مع تشغيل زر المسافة للتسبيح والتحكم في الاهتزاز.',
    badge: 'محدّث',
  },
  {
    id: 'stories-30',
    title: '٣٠ قصة دينية كاملة + قسم الصحابيات',
    description:
      'أضفنا ١٦ قصة جديدة في الأنبياء والقرآن والسيرة والصحابة والصحابيات، مع المفضلة والمشاركة وتكبير الخط وشريط التقدم.',
    badge: 'جديد',
  },
];
