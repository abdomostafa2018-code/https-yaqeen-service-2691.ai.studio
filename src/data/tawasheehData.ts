export type TawasheehArtistId = 'tobar' | 'naqshabandi';

export interface TawasheehTrack {
  id: string;
  artistId: TawasheehArtistId;
  artistName: string;
  title: string;
  subtitle: string;
  durationSec: number;
  sizeBytes: number;
  url: string;
  sourceLabel: string;
}

export const TAWASHEEH_ARTISTS: Record<
  TawasheehArtistId,
  { id: TawasheehArtistId; name: string; shortName: string; bio: string }
> = {
  tobar: {
    id: 'tobar',
    name: 'الشيخ نصر الدين طوبار',
    shortName: 'نصر الدين طوبار',
    bio: 'رائد الابتهال الديني المصري (1920–1986)، اشتهر بصوته الخاشع وتضرّعاته الفجرية والرمضانية الكاملة.',
  },
  naqshabandi: {
    id: 'naqshabandi',
    name: 'الشيخ سيد النقشبندي',
    shortName: 'سيد النقشبندي',
    bio: 'أستاذ المداحين والمبتهلين (1920–1976)، ترك تراثًا خالدًا من التواشيح والابتهالات الإذاعية الكاملة.',
  },
};

function archiveUrl(identifier: string, filename: string): string {
  return `https://archive.org/download/${identifier}/${encodeURIComponent(filename).replace(/%2F/g, '/')}`;
}

export const TAWASHEEH_TRACKS: TawasheehTrack[] = [
  // ==================== الشيخ نصر الدين طوبار (14 ابتهالًا كاملًا) ====================
  {
    id: 'tobar-jal-al-munadi',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'جل المنادي ينادي',
    subtitle: 'ابتهال كامل',
    durationSec: 442,
    sizeBytes: 7078484,
    url: archiveUrl('20230916_20230916_0316', '004  جل المنادي ينادي ابتهالات نصر الدين طوبار.mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-ya-ilah-al-alamin',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'يا إله العالمين',
    subtitle: 'ابتهال خاشع كامل',
    durationSec: 466,
    sizeBytes: 7454648,
    url: archiveUrl(
      '20230916_20230916_0316',
      '007  يا إله العالمين - الشيخ نصر الدين طوبار - خشوع واحساس لايوصف.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-ya-munisi',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'يا مؤنسي في وحدتي',
    subtitle: 'يا منقذي في شدتي — تسجيل كامل',
    durationSec: 744,
    sizeBytes: 11907585,
    url: archiveUrl(
      '20230916_20230916_0316',
      '008  يا مؤنسي في وحدتي يا منقذي في شدتي _. نصر الدين طوبار.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-ya-man-amanta-yunus',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'يا من آمنت يونس في بطن الحوت',
    subtitle: 'ابتهال كامل',
    durationSec: 717,
    sizeBytes: 11478341,
    url: archiveUrl(
      '20230916_20230916_0316',
      '002  ابتهال يا من آمنت يونس فى بطن الحوت - الشيخ نصر الدين طوبار.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-khashoo-moathir',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'ابتهال خاشع مؤثر',
    subtitle: 'تسجيل كامل بخشوع عالٍ',
    durationSec: 517,
    sizeBytes: 8279281,
    url: archiveUrl(
      '20230916_20230916_0316',
      '003  الابتهال الذي ابكي المستمعين - الشيخ نصر الدين طوبار - خشوع واحساس عالي.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-ya-rab-odtu',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'يا رب عدت إلى رحابك',
    subtitle: 'ابتهال نادر كامل (59 دقيقة)',
    durationSec: 3555,
    sizeBytes: 56882083,
    url: archiveUrl(
      '20230916_20230916_0316',
      '001  إبتهال نادر-نصر الدين طوبار- يارب عدت إلى رحابك-59 دقيقة.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-dua-al-fajr',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'دعاء الفجر الكامل',
    subtitle: 'ابتهال الفجر وتضرعات كاملة (47 دقيقة)',
    durationSec: 2825,
    sizeBytes: 45200541,
    url: archiveUrl(
      '20230916_20230916_0316',
      '006  دعاء الفجر نصر الدين طوبار ابتهال الفجر كاملجميع الابتهالات 👇👇.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-amri-ilayk',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'أمري إليك',
    subtitle: 'نسخة كاملة عالية الجودة',
    durationSec: 611,
    sizeBytes: 24440014,
    url: archiveUrl(
      'mp-3-320-k_202602',
      '_السميعة _ نصر الدين طوبار - امري اليك كاملة(MP3_320K).mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-fi-hadat-al-layl',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'في هدأة الليل',
    subtitle: 'ابتهال مؤثر كامل',
    durationSec: 360,
    sizeBytes: 14447346,
    url: archiveUrl(
      'mp-3-320-k_202602',
      'ابتهال مؤثر - بكاء واحساس الشيخ نصر الدين طوبار - فى هدأة الليل(MP3_320K).mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-mujeeb-al-sailin',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'مجيب السائلين (حملت ذنبي)',
    subtitle: 'محفل نادر كامل',
    durationSec: 488,
    sizeBytes: 19570094,
    url: archiveUrl(
      'mp-3-320-k_202602',
      'مجيب السائلين حملت ذنبى الشيخ نصرالدين طوبار فى محفل نادر لأول مرة حصريّات(MP3_320K).mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-sala-dami',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'سال دمعي يا إلهي وليل طويل',
    subtitle: 'ابتهال كامل',
    durationSec: 683,
    sizeBytes: 27379056,
    url: archiveUrl(
      'mp-3-320-k_202602',
      'سال دمعي يا إلهي - وليل طويل - الشيخ نصر الدين طوبار - خشوع واحساس يبكي الحجر(MP3_320K).mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-ashraqa-al-haq',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'أشرق الحق',
    subtitle: 'ابتهال كامل',
    durationSec: 661,
    sizeBytes: 26456304,
    url: archiveUrl(
      'mp-3-320-k_202602',
      'الشيخ نصرالدين طوبار فيديو من اجمل واروع الابتهالات اشرق الحق __ احمد عبده ومدارس ا(MP3_32.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-ya-mawsim-al-quran',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'يا موسم القرآن',
    subtitle: 'ابتهال رمضاني كامل',
    durationSec: 112,
    sizeBytes: 4516490,
    url: archiveUrl('mp-3-320-k_202602', 'يا موسم القرآن  - الشيخ نصرالدين طوبار(MP3_320K).mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'tobar-man-siwak-yahmini',
    artistId: 'tobar',
    artistName: 'الشيخ نصر الدين طوبار',
    title: 'من سواك يحميني',
    subtitle: 'ابتهال مطوّل كامل',
    durationSec: 1396,
    sizeBytes: 55894034,
    url: archiveUrl(
      'mp-3-320-k_202602',
      'من سواك يحميني  الشيخ نصر الدين طوبار(MP3_320K).mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },

  // ==================== الشيخ سيد النقشبندي (18 ابتهالًا كاملًا) ====================
  {
    id: 'naq-mawlay',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'مولاي إني ببابك قد بسطت يدي',
    subtitle: 'الابتهال الأشهر كاملًا',
    durationSec: 377,
    sizeBytes: 6032332,
    url: archiveUrl(
      '20240309_20240309_1714',
      '008  مولاي إني ببابك قد بسطت يدي   للشيخ النقشبندى.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-lughat-al-kalam',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'لغة الكلام',
    subtitle: 'تسجيل إذاعي نادر كامل',
    durationSec: 756,
    sizeBytes: 12099846,
    url: archiveUrl(
      '20240309_20240309_1714',
      '006  النقشبندي  ابتهال نادر جدا  لغة الكلام  نسخة مرئية بجودة عالية.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-qabdat-allah',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'قبضة الله',
    subtitle: 'ابتهال كامل',
    durationSec: 251,
    sizeBytes: 4017769,
    url: archiveUrl('20240309_20240309_1714', '001  إبتهال قبضة الله الشيخ سيد النقشبندي.mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-in-azumat-dhunubi',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'يا رب إن عظمت ذنوبي كثرة',
    subtitle: 'ابتهال كامل',
    durationSec: 187,
    sizeBytes: 2999621,
    url: archiveUrl(
      '20240309_20240309_1714',
      '004  الشيخ سيد النقشبندى, يا رب ان عظمت ذنوبى كثرة.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-al-nafs-tashku',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'النفس تشكو',
    subtitle: 'كامل بجودة عالية',
    durationSec: 223,
    sizeBytes: 3570553,
    url: archiveUrl(
      '20240309_20240309_1714',
      '005  النقشبندي - ابتهال النفس تشكو - كامل - جودة عالية.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-ya-rab-karamaka',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'يا رب كرمك علينا',
    subtitle: 'ابتهال كامل',
    durationSec: 457,
    sizeBytes: 7313795,
    url: archiveUrl('20240309_20240309_1714', '012  يارب كرمك علينا.mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-satr-jamil',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'يا من له ستر علي جميل',
    subtitle: 'ابتهال كامل',
    durationSec: 180,
    sizeBytes: 2882592,
    url: archiveUrl(
      '20240309_20240309_1714',
      '013  يامن له ستر علي جميل  ابتهال الشيخ سيد النقشبندي_.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-ya-noor-yawm-wulida',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'يا نور يوم ولد (الكوكب الأرضي)',
    subtitle: 'ابتهال كامل في مدح النبي ﷺ',
    durationSec: 272,
    sizeBytes: 4357570,
    url: archiveUrl(
      '20240309_20240309_1714',
      '014  يانور يوم ولد - الكوكب الأرضي - الشيخ سيد النقشبندي - النسخه المرئيه لأول مره.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-sayyida-zaynab-1964',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'ابتهالات مسجد السيدة زينب 1964',
    subtitle: 'تسجيل خارجي نادر كامل',
    durationSec: 528,
    sizeBytes: 8441449,
    url: archiveUrl(
      '20240309_20240309_1714',
      '003  إبتهالات نادرة جداللشيخ سيد النقشبندي من ساحة مسجد السيدة زينب بالقاهرة عام 1964مبصوت رائع وجميل.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-hussein-1974',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'نوادر مسجد الإمام الحسين 1974',
    subtitle: 'تسجيل نادر كامل',
    durationSec: 759,
    sizeBytes: 12137044,
    url: archiveUrl(
      '20240309_20240309_1714',
      '009  نوادر الشيخ سيد النقشبندى - فيديو نادر من مسجد الامام الحسين عام 1974.mp3'
    ),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-ayyuha-al-sahir',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'أيها الساهر',
    subtitle: 'ابتهال إذاعي كامل',
    durationSec: 432,
    sizeBytes: 3038743,
    url: archiveUrl('Sama3almelouk_yahoo_20160525', 'أيها الساهر.mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-ilahi',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'إلهي',
    subtitle: 'ابتهال كامل',
    durationSec: 236,
    sizeBytes: 2228677,
    url: archiveUrl('Sama3almelouk_yahoo_20160525', 'إلهي.mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-agheeb',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'أغيب',
    subtitle: 'ابتهال كامل',
    durationSec: 195,
    sizeBytes: 1889005,
    url: archiveUrl('Sama3almelouk_yahoo_20160525', 'أغيب.mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-bibabik',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'ببابك',
    subtitle: 'ابتهال كامل',
    durationSec: 233,
    sizeBytes: 2281437,
    url: archiveUrl('Sama3almelouk_yahoo_20160525', 'ببابك.mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-ilayka-wajahtu',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'إليك وجهت وجهي',
    subtitle: 'ابتهال كامل',
    durationSec: 168,
    sizeBytes: 685946,
    url: archiveUrl('Sama3almelouk_yahoo_20160525', 'إليك وجهت وجهي.mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-ya-rab',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'يا رب',
    subtitle: 'ابتهال كامل',
    durationSec: 283,
    sizeBytes: 1990717,
    url: archiveUrl('Sama3almelouk_yahoo_20160525', 'يا رب.mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-salat-ala-al-habib',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'الصلاة على الحبيب',
    subtitle: 'ابتهال كامل',
    durationSec: 409,
    sizeBytes: 831319,
    url: archiveUrl('Sama3almelouk_yahoo_20160525', 'الصلاة على الحبيب.mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
  {
    id: 'naq-allah-ya-allah',
    artistId: 'naqshabandi',
    artistName: 'الشيخ سيد النقشبندي',
    title: 'الله يا الله',
    subtitle: 'توشيح كامل',
    durationSec: 505,
    sizeBytes: 1023171,
    url: archiveUrl('Sama3almelouk_yahoo_20160525', 'الله يا الله.mp3'),
    sourceLabel: 'أرشيف الإنترنت',
  },
];

export function formatTrackDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatBytesMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
