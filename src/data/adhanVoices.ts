export interface AdhanVoiceOption {
  id: 'makkah' | 'madinah' | 'egypt' | 'fajr-alafasy';
  title: string;
  subtitle: string;
  url: string;
  isFajr?: boolean;
}

export const ADHAN_VOICES: AdhanVoiceOption[] = [
  {
    id: 'makkah',
    title: 'أذان الحرم المكي الشريف',
    subtitle: 'الشيخ علي أحمد ملا — نداء خاشع من مكة المكرمة',
    url: 'https://www.islamcan.com/audio/adhan/azan1.mp3',
  },
  {
    id: 'madinah',
    title: 'أذان المسجد النبوي الشريف',
    subtitle: 'نداء مهيب من المدينة المنورة',
    url: 'https://www.islamcan.com/audio/adhan/azan2.mp3',
  },
  {
    id: 'egypt',
    title: 'أذان القاهرة العريق',
    subtitle: 'التلاوة المصرية الأصيلة للأذان',
    url: 'https://www.islamcan.com/audio/adhan/azan5.mp3',
  },
  {
    id: 'fajr-alafasy',
    title: 'أذان الفجر — الشيخ مشاري العفاسي',
    subtitle: 'يتضمن «الصلاة خيرٌ من النوم»',
    url: 'https://www.islamcan.com/audio/adhan/azan19.mp3',
    isFajr: true,
  },
];

export const SALAWAT_PHRASES = [
  'اللهم صلِّ وسلِّم على نبينا محمد ﷺ',
  'صلِّ على محمد — من صلى عليَّ صلاةً صلى الله عليه بها عشراً',
  'اللهم صلِّ على محمد وعلى آل محمد كما صليت على إبراهيم وعلى آل إبراهيم',
  'عطّر لسانك بالصلاة على الحبيب المصطفى ﷺ',
];

export const ISTIGHFAR_PHRASES = [
  'أستغفر الله العظيم وأتوب إليه',
  'سبحان الله وبحمده، سبحان الله العظيم',
  'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير',
  'لا حول ولا قوة إلا بالله العلي العظيم',
];
