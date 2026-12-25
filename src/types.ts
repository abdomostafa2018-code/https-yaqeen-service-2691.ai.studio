export type AppRoute =
  | 'home'
  | 'prayer-guide'
  | 'mushaf'
  | 'hadith-adhkar'
  | 'stories'
  | 'habits'
  | 'calendar'
  | 'cards'
  | 'ask-ai'
  | 'mosques'
  | 'radio'
  | 'tasbih'
  | 'ramadan-quiz'
  | 'khatmah'
  | 'learn'
  | 'nawawi'
  | 'tools'
  | 'quran-quiz'
  | 'deceased'
  | 'widget'
  | 'sitemap'
  | 'privacy'
  | 'terms'
  | 'settings'
  | 'listen'
  | 'tawasheeh'
  | 'occasions'
  | 'sunnah'
  | 'contact';

export type HabitsSubTab = 'prayers' | 'habits' | 'friday' | 'journal' | 'zakat';
export type CalendarSubTab = 'calendar' | 'occasions' | 'imams' | 'ten-promised';
export type HadithSubTab = 'hadith' | 'hisn' | 'adhkar' | 'duas' | 'asma' | 'ruqyah';
export type PrayerGuideSubTab =
  | 'steps'
  | 'schedule'
  | 'pillars'
  | 'purification'
  | 'adhan'
  | 'sujud'
  | 'special'
  | 'umrah'
  | 'qibla'
  | 'missed';
export type PrayerLogStatus = 'none' | 'on_time' | 'jamaah' | 'qada';

export interface CardMakerPreset {
  text: string;
  source: string;
  surahNumber?: number;
  ayahNumbers?: number[];
}

export interface RadioStation {
  id: string;
  country: string;
  name: string;
  subtitle: string;
  streams: string[];
  accentBg: string;
}

export type CalculationMethodId =
  | 'egypt'
  | 'umm_al_qura'
  | 'mwl'
  | 'isna'
  | 'dubai'
  | 'kuwait'
  | 'karachi'
  | 'morocco';

export interface CityInfo {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  timezoneOffset: number; // hours from UTC (fallback if IANA timezone unavailable)
  timezone?: string; // IANA timezone ID (e.g. 'Africa/Cairo') for automatic DST
  method: CalculationMethodId;
}

export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface DailyPrayerTimes {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  midnight: Date;
  lastThird: Date;
}

export interface HijriDate {
  day: number;
  month: number; // 1-12
  year: number;
  monthName: string;
  weekdayName: string;
}

export interface IslamicOccasion {
  id: string;
  title: string;
  type: 'eid' | 'fasting' | 'virtue' | 'season';
  hijriLabel: string;
  gregorianDate: Date;
  daysUntil: number;
  description: string;
  sunnahAction: string;
}

export interface SadaqahEntry {
  id: string;
  date: string; // YYYY-MM-DD
  amount: string;
  note: string;
  type: 'مال' | 'إطعام' | 'سقيا' | 'كلمة طيبة' | 'مساعدة';
  createdAt: number;
}

export interface MedicationItem {
  id: string;
  name: string;
  dosage: string;
  notes: string;
  times: string[]; // ['08:00', '20:00']
  enabled: boolean;
  takenByDate: Record<string, string[]>; // { '2026-12-20': ['08:00'] }
}

export interface CustomHabit {
  id: string;
  title: string;
  category: 'عبادة' | 'صحة' | 'علم' | 'أخرى';
  reminderTime: string; // '' or 'HH:MM'
  reminderEnabled: boolean;
  completedDates: string[];
}

export interface NotificationSettings {
  masterEnabled: boolean;
  soundEnabled: boolean;
  // Adhan audio & prayer alerts
  adhanAutoPlay: boolean;
  adhanVoiceId:
    | 'makkah'
    | 'madinah'
    | 'egypt'
    | 'fajr-alafasy'
    | 'qatami'
    | 'hamathani'
    | 'imadi'
    | 'slimane';
  adhanUseSpecialFajr: boolean;
  adhanVolume: number; // 0..1
  postAdhanDuaEnabled: boolean;
  prayersEnabled: Record<Exclude<PrayerKey, 'sunrise'>, boolean>;
  prayerLeadMinutes: number; // 0, 5, 10, 15
  tenMinReminderEnabled?: boolean; // extra "اقتربت الصلاة — متبقي ١٠ دقائق" alert
  // Salawat 'ala Muhammad & Dhikr reminders
  salawatEnabled: boolean;
  salawatIntervalMinutes: number; // 15, 30, 60, 120
  salawatStartHour: number; // e.g., 7
  salawatEndHour: number; // e.g., 23
  istighfarEnabled: boolean;
  istighfarIntervalMinutes: number; // 30, 60, 120
  nafahatEnabled: boolean;
  nafahatIntervalHours: number; // default 5 hours
  morningAdhkarEnabled: boolean;
  morningAdhkarTime: string; // '07:00'
  eveningAdhkarEnabled: boolean;
  eveningAdhkarTime: string; // '17:30'
  wirdReminderEnabled: boolean;
  wirdReminderTime: string; // '21:00'
  qiyamEnabled: boolean;
  qiyamTime: string; // '03:00'
  // General habits & occasions
  sadaqahEnabled: boolean;
  sadaqahTime: string; // 'HH:MM'
  waterEnabled: boolean;
  waterIntervalHours: number; // 1, 2, 3
  waterStartHour: number; // e.g., 8
  waterEndHour: number; // e.g., 22
  fridayEnabled: boolean;
  fridayKahfTime: string; // '09:30'
  fridaySalawatTime: string; // '14:00'
  fastingEnabled: boolean;
  fastingReminderTime: string; // '20:30' night before
  medicationsEnabled: boolean;
  customHabitsEnabled: boolean;
  // General app preferences
  dailyWelcomeEnabled: boolean;
  fontScale: 'small' | 'normal' | 'large';
}

export interface ActiveToast {
  id: string;
  title: string;
  body: string;
  timestamp: number;
  kind?: 'adhan' | 'salawat' | 'istighfar' | 'nafaha' | 'adhkar' | 'wird' | 'general';
  voiceId?: NotificationSettings['adhanVoiceId'];
  label?: string;
  isFajr?: boolean;
}

export interface ReciterInfo {
  id: string;
  name: string;
  style: string;
  country: string;
  serverBaseUrl: string; // mp3quran format: 001.mp3
  everyAyahFolder?: string; // everyayah.com folder for verse-by-verse playback
  everyAyahFallbackFolder?: string;
  riwayah?: string;
  surahList?: number[]; // available surah numbers (1..114)
  source?: 'curated' | 'api';
}

export interface AudioTrackState {
  reciterId: string;
  reciterName?: string;
  surahNumber: number; // display surah number (or real surah number)
  realSurahNumber?: number; // 1..114 for audio matching (maps 1001/1002 -> 2)
  surahName: string;
  url: string;
  mode?: 'surah' | 'ayah';
  ayahNumber?: number;
  ayahText?: string;
}

export interface QuranAyah {
  numberInSurah: number;
  text: string;
  page?: number;
  juz?: number;
  hizbQuarter?: number;
}

export interface QuranSurah {
  number: number;
  name: string;
  englishName: string;
  revelationType: 'مكية' | 'مدنية';
  ayahCount: number;
  hasBismillah: boolean;
  ayahs: QuranAyah[];
  isPartial?: boolean;
  note?: string;
}
