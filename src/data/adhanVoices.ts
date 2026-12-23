export interface AdhanVoiceOption {
  id:
    | 'makkah'
    | 'madinah'
    | 'egypt'
    | 'fajr-alafasy'
    | 'qatami'
    | 'hamathani'
    | 'imadi'
    | 'slimane';
  title: string;
  subtitle: string;
  url: string;
  fallbackUrls: string[];
  isFajr?: boolean;
}

export const POST_ADHAN_DUA_AUDIO_URL =
  'https://archive.org/download/adhan.notifications/Dua_after_Adhan.mp3';

export const IQAMAH_AUDIO_URL =
  'https://archive.org/download/iqamah_20140523/iqamah.mp3';

export const ADHAN_VOICES: AdhanVoiceOption[] = [
  {
    id: 'makkah',
    title: 'أذان الحرم المكي — الشيخ علي ملا',
    subtitle: 'التسجيل الأصلي الشهير للشيخ علي أحمد ملا من المسجد الحرام بمكة',
    url: 'https://archive.org/download/AzanAlharamAlmaki/AzanAlharamAlmaki_ali_mulla_01.mp3',
    fallbackUrls: [
      'https://archive.org/download/adan-madeenah-nu3man/adan-mullah-al7aram-1414.mp3',
    ],
  },
  {
    id: 'madinah',
    title: 'أذان المسجد النبوي — الشيخ عبدالملك نعمان',
    subtitle: 'تسجيل أصيل من المسجد النبوي الشريف بالمدينة المنورة',
    url: 'https://archive.org/download/adan-madeenah-nu3man/adan-madeenah-nu3man.mp3',
    fallbackUrls: [
      'https://archive.org/download/adan-madeenah-nu3man/athan7.mp3',
      'https://archive.org/download/adan-madeenah-nu3man/athan6.mp3',
    ],
  },
  {
    id: 'egypt',
    title: 'أذان القاهرة — الشيخ محمود خليل الحصري',
    subtitle: 'الأذان المصري الأصيل بصوت الشيخ محمود خليل الحصري',
    url: 'https://archive.org/download/adan-madeenah-nu3man/adan-al7usary.mp3',
    fallbackUrls: [],
  },
  {
    id: 'fajr-alafasy',
    title: 'أذان الفجر — الشيخ مشاري راشد العفاسي',
    subtitle: 'التسجيل الأصلي بصوت الشيخ مشاري العفاسي (مقام حجاز)',
    url: 'https://archive.org/download/adhan-call-to-prayer-mishary-rashid-alafasy-fajr-maqam-hijaz-hd-320-kbps-1/Adhan%20(Call%20to%20prayer)%20_%20Mishary%20Rashid%20Alafasy%20_%20Fajr%20_%20Maqam%20Hijaz%20%E1%B4%B4%E1%B4%B0%20(320%20kbps)%20(1).mp3',
    fallbackUrls: [
      'https://archive.org/download/adhan.notifications/Mishary_Rashid_al_Afasy_Fajr_Adhan.mp3',
      'https://archive.org/download/Afasy_Adhan_uP_bY_mUSLEm/adhan-1.mp3',
    ],
    isFajr: true,
  },
  {
    id: 'qatami',
    title: 'أذان الشيخ ناصر القطامي',
    subtitle: 'التسجيل الأصلي بصوت الشيخ ناصر القطامي',
    url: 'https://archive.org/download/AdhanSheikhNasserQathami/AdzanNaserAlqathami.mp3',
    fallbackUrls: [
      'https://archive.org/download/adhan.notifications/Nasser_al_Qatami_Adhan.mp3',
    ],
  },
  {
    id: 'hamathani',
    title: 'أذان الشيخ ماجد الهمثاني',
    subtitle: 'صوت ندي وهادئ للشيخ ماجد الهمثاني',
    url: 'https://archive.org/download/adhan.notifications/Majed_al_Hamathani_Adhan.mp3',
    fallbackUrls: [
      'https://archive.org/download/adhan.notifications/Majed_al_Hamathani_Adhan_with_Dua.mp3',
    ],
  },
  {
    id: 'imadi',
    title: 'أذان الشيخ أحمد العمادي',
    subtitle: 'صوت عذب للشيخ أحمد العمادي يبعث الطمأنينة والسكينة',
    url: 'https://archive.org/download/adhan.notifications/Ahmed_al_Imadi_Adhan.mp3',
    fallbackUrls: [
      'https://archive.org/download/adhan.notifications/Ahmed_al_Imadi_Adhan_with_Dua.mp3',
    ],
  },
  {
    id: 'slimane',
    title: 'أذان الشيخ مختار حاج سليمان',
    subtitle: 'أداء هادئ وخاشع للشيخ مختار حاج سليمان',
    url: 'https://archive.org/download/adhan.notifications/Mokhtar_Hadj_Slimane_Adhan.mp3',
    fallbackUrls: [
      'https://archive.org/download/adhan.notifications/Mokhtar_Hadj_Slimane_Adhan_with_Dua.mp3',
    ],
  },
];

// Real human male MP3 recordings for spoken notification reminders (never female / robotic)
export const SALAWAT_AUDIO_URLS: string[] = [
  'https://archive.org/download/20260404_20260404_1901/%D9%85%D8%B4%D8%A7%D8%B1%D9%8A%20%D8%A7%D9%84%D8%B9%D9%81%D8%A7%D8%B3%D9%8A%20%D8%A7%D9%84%D9%84%D9%87%D9%85%20%D8%B5%D9%84%20.mp3',
  'https://archive.org/download/20260404_20260404_1901/%D8%A7%D9%84%D9%84%D9%87%D9%85%20%D8%B5%D9%84%20%D9%88%D8%B3%D9%84%D9%85%20%D8%B9%D9%84%D9%89%20%D9%86%D8%A8%D9%8A%D9%86%D8%A7%20%D9%85%D8%AD%D9%85%D8%AF%20%D8%A8%D8%B5%D9%88%D8%AA%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20.mp3',
  'https://archive.org/download/20260404_20260404_1901/%D8%A7%D9%84%D9%84%D9%87%D9%85%20%D8%B5%D9%84%20%D9%88%D8%B3%D9%84%D9%85%20%D9%88%D8%A8%D8%A7%D8%B1%D9%83%20%D8%B9%D9%84%D9%89%20%D9%86%D8%A8%D9%8A%D9%86%D8%A7%20.mp3',
];

export const ISTIGHFAR_AUDIO_URLS: string[] = [
  'https://archive.org/download/20260403_20260403_2052/%D8%A7%D8%B3%D8%AA%D8%BA%D9%81%D8%B1%D8%A7%D9%84%D9%84%D9%87%20%D8%B4%D9%8A%D8%AE%20%D9%85%D8%B4%D8%A7%D8%B1%D9%8A%20%D8%A7%D9%84%D8%B9%D9%81%D8%A7%D8%B3%D9%8A.mp3',
  'https://archive.org/download/20260403_20260403_2052/%D8%A7%D8%B3%D8%AA%D8%BA%D9%81%D8%B1%D8%A7%D9%84%D9%84%D9%87%20%D9%88%D8%A3%D8%AA%D9%88%D8%A8%20%D8%A5%D9%84%D9%8A%D9%87%20%D8%B4%D9%8A%D8%AE%20%D9%85%D8%B4%D8%A7%D8%B1%D9%8A%20%D8%A7%D9%84%D8%B9%D9%81%D8%A7%D8%B3%D9%8A.mp3',
  'https://archive.org/download/20260403_20260403_2052/%D8%A7%D8%B3%D8%AA%D8%BA%D9%81%D8%B1%20%D8%A7%D9%84%D9%84%D9%87%20%D8%A7%D9%84%D8%B9%D8%B8%D9%8A%D9%85%20%D8%A7%D9%84%D8%B0%D9%8A%20%D9%84%D8%A7%D8%A5%D9%84%D9%87%20%D8%A5%D9%84%D8%A7%20%D9%87%D9%88%20%D8%A7%D9%84%D8%AD%D9%8A%20%D8%A7%D9%84%D9%82%D9%8A%D9%88%D9%85%20%D9%88%D8%A3%D8%AA%D9%88%D8%A8%20%D8%A5%D9%84%D9%8A%D9%87.mp3',
];

export const SALAWAT_PHRASES = [
  'اللهم صلِّ وسلِّم على نبينا محمد ﷺ',
  'صلِّ على محمد — من صلى عليَّ صلاةً صلى الله عليه بها عشراً',
  'اللهم صلِّ على محمد وعلى آل محمد كما صليت على إبراهيم وعلى آل إبراهيم',
  'عطّر لسانك بالصلاة على الحبيب المصطفى ﷺ',
  'إن الله وملائكته يصلون على النبي — يا أيها الذين آمنوا صلوا عليه وسلموا تسليماً',
];

export const ISTIGHFAR_PHRASES = [
  'أستغفر الله العظيم وأتوب إليه',
  'سبحان الله وبحمده، سبحان الله العظيم',
  'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير',
  'لا حول ولا قوة إلا بالله العلي العظيم',
  'سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر',
  'اللهم اغفر لي ولوالديّ وللمؤمنين والمؤمنات',
];

export interface NafahaVerse {
  text: string;
  source: string;
  reflection: string;
  surah: number;
  ayah: number;
}

export const QURANIC_NAFAHAT: NafahaVerse[] = [
  {
    text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    source: 'سورة الرعد · ٢٨',
    reflection: 'كلما ضاق صدرك، ارجع إلى الذكر الهادئ تجد السكينة حاضرة.',
    surah: 13,
    ayah: 28,
  },
  {
    text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    source: 'سورة الشرح · ٥–٦',
    reflection: 'اليسر لا يأتي فقط بعد العسر، بل يصاحبه ويهيئه الله بلطفه.',
    surah: 94,
    ayah: 5,
  },
  {
    text: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ',
    source: 'سورة الضحى · ٥',
    reflection: 'وعد رباني يجبر الخاطر: عطاء الله لا يقتصر على الإعطاء، بل حتى الرضا التام.',
    surah: 93,
    ayah: 5,
  },
  {
    text: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    source: 'سورة الطلاق · ٣',
    reflection: 'من فوض أمره إلى الله كفاه ما أهمه ودبر له الخير من حيث لا يحتسب.',
    surah: 65,
    ayah: 3,
  },
  {
    text: 'ادْعُونِي أَسْتَجِبْ لَكُمْ',
    source: 'سورة غافر · ٦٠',
    reflection: 'ارفع يديك بيقين؛ فالدعاء عبادة يفتح الله بها أبواب الرحمة والفرج.',
    surah: 40,
    ayah: 60,
  },
  {
    text: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    source: 'سورة البقرة · ١٥٣',
    reflection: 'أعظم مواساة في الشدائد أن تكون في معية الله الخاصة ونصره ولطفه.',
    surah: 2,
    ayah: 153,
  },
  {
    text: 'وَقُل رَّبِّ زِدْنِي عِلْمًا',
    source: 'سورة طه · ١١٤',
    reflection: 'الشيء الوحيد الذي أمر الله نبيه بطلب الزيادة منه هو العلم النافع.',
    surah: 20,
    ayah: 114,
  },
  {
    text: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    source: 'سورة البقرة · ٢٨٦',
    reflection: 'رحمة الله بك أعظم من توقعاتك؛ لم يضعك في طريق إلا وجعل فيك القدرة على عبوره.',
    surah: 2,
    ayah: 286,
  },
  {
    text: 'وَنَحْنُ أَقْرَبُ إِلَيْهِ مِنْ حَبْلِ الْوَرِيدِ',
    source: 'سورة ق · ١٦',
    reflection: 'استشعر قرب الله منك في كل همسة ودعاء ونية طيبة.',
    surah: 50,
    ayah: 16,
  },
  {
    text: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    source: 'سورة البقرة · ٢٠١',
    reflection: 'من أجمع الأدعية التي كان يكثر منها النبي ﷺ.',
    surah: 2,
    ayah: 201,
  },
];
