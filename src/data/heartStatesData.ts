export interface HeartStateItem {
  id: string;
  label: string;
  verseText: string;
  verseSource: string;
  surahNumber: number;
  ayahNumbers: number[];
  duaText: string;
  duaSource: string;
  stepTitle: string;
  stepAction: 'serenity' | 'prayer' | 'adhkar' | 'mushaf' | 'journal';
  stepCta: string;
}

export const HEART_STATES: HeartStateItem[] = [
  {
    id: 'anxious',
    label: 'قلِق ومهموم',
    verseText: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    verseSource: 'سورة الرعد · الآية ٢٨',
    surahNumber: 13,
    ayahNumbers: [28],
    duaText: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ.',
    duaSource: 'رواه البخاري',
    stepTitle: 'خذ ٣ دقائق هادئة للتنفس مع الذكر لإعادة سكون قلبك.',
    stepAction: 'serenity',
    stepCta: 'بدء جلسة السكينة',
  },
  {
    id: 'sad',
    label: 'حزين ومتعب',
    verseText: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    verseSource: 'سورة البقرة · الآية ٢٨٦',
    surahNumber: 2,
    ayahNumbers: [286],
    duaText: 'اللَّهُمَّ رَحْمَتَكَ أَرْجُو، فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لَا إِلَهَ إِلَّا أَنْتَ.',
    duaSource: 'رواه أبو داود',
    stepTitle: 'اكتب ما في قلبك في دفتر الدعاء والمحاسبة وارفعه إلى الله.',
    stepAction: 'journal',
    stepCta: 'افتح دفتر الدعاء',
  },
  {
    id: 'confused',
    label: 'محتار وضائع',
    verseText: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ',
    verseSource: 'سورة البقرة · الآية ١٨٦',
    surahNumber: 2,
    ayahNumbers: [186],
    duaText: 'اللَّهُمَّ اهْدِنِي وَسَدِّدْنِي، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالسَّدَادَ.',
    duaSource: 'رواه مسلم',
    stepTitle: 'صلِّ ركعتي استخارة بتأنٍّ وفوّض أمرك إلى العليم الخبير.',
    stepAction: 'prayer',
    stepCta: 'دليل الاستخارة والصلاة',
  },
  {
    id: 'guilty',
    label: 'مُثقل بالذنب',
    verseText: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا',
    verseSource: 'سورة الزمر · الآية ٥٣',
    surahNumber: 39,
    ayahNumbers: [53],
    duaText: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ… فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',
    duaSource: 'سيد الاستغفار · رواه البخاري',
    stepTitle: 'أحسن الوضوء وصلِّ ركعتي توبة بصدق، فالتائب من الذنب كمن لا ذنب له.',
    stepAction: 'prayer',
    stepCta: 'صفة صلاة التوبة',
  },
  {
    id: 'fearful',
    label: 'خائف من الغد',
    verseText: 'وَمَنْ يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    verseSource: 'سورة الطلاق · الآية ٣',
    surahNumber: 65,
    ayahNumbers: [3],
    duaText: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ.',
    duaSource: 'سورة آل عمران · ١٧٣',
    stepTitle: 'حصّن نفسك الآن بأذكار الصباح والمساء واطمئن لحفظ الله.',
    stepAction: 'adhkar',
    stepCta: 'فتح الأذكار',
  },
  {
    id: 'grateful',
    label: 'شاكر ومطمئن',
    verseText: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    verseSource: 'سورة إبراهيم · الآية ٧',
    surahNumber: 14,
    ayahNumbers: [7],
    duaText: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ.',
    duaSource: 'رواه أبو داود والنسائي',
    stepTitle: 'قيّد ٣ نعم منّ الله بها عليك اليوم في دفتر الامتنان والشكر.',
    stepAction: 'journal',
    stepCta: 'تسجيل نعم اليوم',
  },
];
