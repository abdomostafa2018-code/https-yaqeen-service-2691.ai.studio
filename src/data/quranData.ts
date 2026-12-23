import type { QuranSurah, ReciterInfo } from '../types';

export interface SurahMeta {
  number: number;
  name: string;
  revelationType: 'مكية' | 'مدنية';
  ayahCount: number;
}

/**
 * Curated core reciters with BOTH full-surah streaming (mp3quran.net)
 * AND verified verse-by-verse streaming (everyayah.com).
 * Additional 200+ reciters are loaded dynamically from mp3quran.net API v3.
 */
export const RECITERS: ReciterInfo[] = [
  {
    id: 'alafasy',
    name: 'الشيخ مشاري راشد العفاسي',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'الكويت',
    serverBaseUrl: 'https://server8.mp3quran.net/afs/',
    everyAyahFolder: 'Alafasy_128kbps',
    everyAyahFallbackFolder: 'Alafasy_64kbps',
    source: 'curated',
  },
  {
    id: 'abdulbasit',
    name: 'الشيخ عبد الباسط عبد الصمد',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'مصر',
    serverBaseUrl: 'https://server7.mp3quran.net/basit/',
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
    everyAyahFallbackFolder: 'Abdul_Basit_Murattal_64kbps',
    source: 'curated',
  },
  {
    id: 'abdulbasit-mujawwad',
    name: 'الشيخ عبد الباسط عبد الصمد (مجوّد)',
    style: 'حفص عن عاصم · مجوّد',
    riwayah: 'حفص عن عاصم - مجود',
    country: 'مصر',
    serverBaseUrl: 'https://server7.mp3quran.net/basit/Almusshaf-Al-Mojawwad/',
    everyAyahFolder: 'Abdul_Basit_Mujawwad_128kbps',
    source: 'curated',
  },
  {
    id: 'husary',
    name: 'الشيخ محمود خليل الحصري',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'مصر',
    serverBaseUrl: 'https://server13.mp3quran.net/husr/',
    everyAyahFolder: 'Husary_128kbps',
    everyAyahFallbackFolder: 'Husary_64kbps',
    source: 'curated',
  },
  {
    id: 'husary-mujawwad',
    name: 'الشيخ محمود خليل الحصري (مجوّد)',
    style: 'حفص عن عاصم · مجوّد',
    riwayah: 'حفص عن عاصم - مجود',
    country: 'مصر',
    serverBaseUrl: 'https://server13.mp3quran.net/husr/Almusshaf-Al-Mojawwad/',
    everyAyahFolder: 'Husary_128kbps_Mujawwad',
    everyAyahFallbackFolder: 'Husary_Mujawwad_64kbps',
    source: 'curated',
  },
  {
    id: 'husary-muallim',
    name: 'الشيخ محمود خليل الحصري (معلّم)',
    style: 'المصحف المعلّم · للحفظ',
    riwayah: 'المصحف المعلم',
    country: 'مصر',
    serverBaseUrl: 'https://server13.mp3quran.net/husr/Almusshaf-Al-Mo-lim/',
    everyAyahFolder: 'Husary_Muallim_128kbps',
    source: 'curated',
  },
  {
    id: 'minshawi',
    name: 'الشيخ محمد صديق المنشاوي',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'مصر',
    serverBaseUrl: 'https://server10.mp3quran.net/minsh/',
    everyAyahFolder: 'Minshawy_Murattal_128kbps',
    source: 'curated',
  },
  {
    id: 'minshawi-mujawwad',
    name: 'الشيخ محمد صديق المنشاوي (مجوّد)',
    style: 'حفص عن عاصم · مجوّد',
    riwayah: 'حفص عن عاصم - مجود',
    country: 'مصر',
    serverBaseUrl: 'https://server10.mp3quran.net/minsh/Almusshaf-Al-Mojawwad/',
    everyAyahFolder: 'Minshawy_Mujawwad_192kbps',
    everyAyahFallbackFolder: 'Minshawy_Mujawwad_64kbps',
    source: 'curated',
  },
  {
    id: 'minshawi-teacher',
    name: 'الشيخ محمد صديق المنشاوي (معلّم)',
    style: 'المصحف المعلّم · ترديد للأطفال',
    riwayah: 'المصحف المعلم',
    country: 'مصر',
    serverBaseUrl: 'https://server10.mp3quran.net/minsh/Almusshaf-Al-Mo-lim/',
    everyAyahFolder: 'Minshawy_Teacher_128kbps',
    source: 'curated',
  },
  {
    id: 'maher',
    name: 'الشيخ ماهر المعيقلي',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server12.mp3quran.net/maher/',
    everyAyahFolder: 'MaherAlMuaiqly128kbps',
    everyAyahFallbackFolder: 'Maher_AlMuaiqly_64kbps',
    source: 'curated',
  },
  {
    id: 'yasser',
    name: 'الشيخ ياسر الدوسري',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server11.mp3quran.net/yasser/',
    everyAyahFolder: 'Yasser_Ad-Dussary_128kbps',
    everyAyahFallbackFolder: 'Dussary_128kbps',
    source: 'curated',
  },
  {
    id: 'ghamdi',
    name: 'الشيخ سعد الغامدي',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server7.mp3quran.net/s_gmd/',
    everyAyahFolder: 'Ghamadi_40kbps',
    source: 'curated',
  },
  {
    id: 'qatami',
    name: 'الشيخ ناصر القطامي',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server6.mp3quran.net/qtm/',
    everyAyahFolder: 'Nasser_Alqatami_128kbps',
    source: 'curated',
  },
  {
    id: 'sudais',
    name: 'الشيخ عبد الرحمن السديس',
    style: 'حفص عن عاصم · إمام الحرم المكي',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server11.mp3quran.net/sds/',
    everyAyahFolder: 'Abdurrahmaan_As-Sudais_192kbps',
    everyAyahFallbackFolder: 'Abdurrahmaan_As-Sudais_64kbps',
    source: 'curated',
  },
  {
    id: 'shuraim',
    name: 'الشيخ سعود الشريم',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server7.mp3quran.net/shur/',
    everyAyahFolder: 'Saood_ash-Shuraym_128kbps',
    everyAyahFallbackFolder: 'Shuraym_128kbps',
    source: 'curated',
  },
  {
    id: 'shatri',
    name: 'الشيخ أبو بكر الشاطري',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server11.mp3quran.net/shatri/',
    everyAyahFolder: 'Abu_Bakr_Ash-Shaatree_128kbps',
    everyAyahFallbackFolder: 'Abu_Bakr_Ash-Shaatree_64kbps',
    source: 'curated',
  },
  {
    id: 'ajamy',
    name: 'الشيخ أحمد بن علي العجمي',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server10.mp3quran.net/ajm/',
    everyAyahFolder: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net',
    everyAyahFallbackFolder: 'Ahmed_ibn_Ali_al-Ajamy_64kbps_QuranExplorer.Com',
    source: 'curated',
  },
  {
    id: 'jibreel',
    name: 'الشيخ محمد جبريل',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'مصر',
    serverBaseUrl: 'https://server8.mp3quran.net/jbrl/',
    everyAyahFolder: 'Muhammad_Jibreel_128kbps',
    everyAyahFallbackFolder: 'Muhammad_Jibreel_64kbps',
    source: 'curated',
  },
  {
    id: 'tablawi',
    name: 'الشيخ محمد محمود الطبلاوي',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'مصر',
    serverBaseUrl: 'https://server12.mp3quran.net/tblawi/',
    everyAyahFolder: 'Mohammad_al_Tablaway_128kbps',
    everyAyahFallbackFolder: 'Mohammad_al_Tablaway_64kbps',
    source: 'curated',
  },
  {
    id: 'banna',
    name: 'الشيخ محمود علي البنا',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'مصر',
    serverBaseUrl: 'https://server8.mp3quran.net/bna/',
    everyAyahFolder: 'mahmoud_ali_al_banna_32kbps',
    source: 'curated',
  },
  {
    id: 'mustafa-ismail',
    name: 'الشيخ مصطفى إسماعيل',
    style: 'حفص عن عاصم · مجوّد',
    riwayah: 'حفص عن عاصم - مجود',
    country: 'مصر',
    serverBaseUrl: 'https://server8.mp3quran.net/mustafa/',
    everyAyahFolder: 'Mustafa_Ismail_48kbps',
    source: 'curated',
  },
  {
    id: 'hudhaify',
    name: 'الشيخ علي بن عبد الرحمن الحذيفي',
    style: 'حفص عن عاصم · إمام المسجد النبوي',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server9.mp3quran.net/hthfi/',
    everyAyahFolder: 'Hudhaify_128kbps',
    everyAyahFallbackFolder: 'Hudhaify_64kbps',
    source: 'curated',
  },
  {
    id: 'ayyoub',
    name: 'الشيخ محمد أيوب',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server8.mp3quran.net/ayyub/',
    everyAyahFolder: 'Muhammad_Ayyoub_128kbps',
    everyAyahFallbackFolder: 'Muhammad_Ayyoub_64kbps',
    source: 'curated',
  },
  {
    id: 'hani-rifai',
    name: 'الشيخ هاني الرفاعي',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server8.mp3quran.net/hani/',
    everyAyahFolder: 'Hani_Rifai_192kbps',
    everyAyahFallbackFolder: 'Hani_Rifai_64kbps',
    source: 'curated',
  },
  {
    id: 'fares-abbad',
    name: 'الشيخ فارس عباد',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'اليمن',
    serverBaseUrl: 'https://server8.mp3quran.net/frs_a/',
    everyAyahFolder: 'Fares_Abbad_64kbps',
    source: 'curated',
  },
  {
    id: 'ali-jaber',
    name: 'الشيخ علي جابر',
    style: 'حفص عن عاصم · إمام الحرم المكي سابقاً',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server11.mp3quran.net/a_jbr/',
    everyAyahFolder: 'Ali_Jaber_64kbps',
    source: 'curated',
  },
  {
    id: 'basfar',
    name: 'الشيخ عبد الله بصفر',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server6.mp3quran.net/bsfr/',
    everyAyahFolder: 'Abdullah_Basfar_192kbps',
    everyAyahFallbackFolder: 'Abdullah_Basfar_64kbps',
    source: 'curated',
  },
  {
    id: 'juhany',
    name: 'الشيخ عبد الله عواد الجهني',
    style: 'حفص عن عاصم · إمام الحرم المكي',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server13.mp3quran.net/jhn/',
    everyAyahFolder: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps',
    source: 'curated',
  },
  {
    id: 'budair',
    name: 'الشيخ صلاح البدير',
    style: 'حفص عن عاصم · إمام المسجد النبوي',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server6.mp3quran.net/s_bud/',
    everyAyahFolder: 'Salah_Al_Budair_128kbps',
    source: 'curated',
  },
  {
    id: 'muhsin-qasim',
    name: 'الشيخ عبد المحسن القاسم',
    style: 'حفص عن عاصم · إمام المسجد النبوي',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server8.mp3quran.net/qasm/',
    everyAyahFolder: 'Muhsin_Al_Qasim_192kbps',
    source: 'curated',
  },
  {
    id: 'ibrahim-akhdar',
    name: 'الشيخ إبراهيم الأخضر',
    style: 'حفص عن عاصم · مرتّل',
    riwayah: 'حفص عن عاصم',
    country: 'السعودية',
    serverBaseUrl: 'https://server6.mp3quran.net/akdr/',
    everyAyahFolder: 'Ibrahim_Akhdar_64kbps',
    everyAyahFallbackFolder: 'Ibrahim_Akhdar_32kbps',
    source: 'curated',
  },
  {
    id: 'ayman-sowaid',
    name: 'الشيخ أيمن رشدي سويد',
    style: 'حفص عن عاصم · تجويد وتعليم',
    riwayah: 'حفص عن عاصم',
    country: 'سوريا',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/ayman-rushdi-swaid/r1/',
    everyAyahFolder: 'Ayman_Sowaid_64kbps',
    source: 'curated',
  },
];

export function resolveRealSurahNumber(surahNumber: number): number {
  if (surahNumber === 1001 || surahNumber === 1002) return 2; // Al-Baqarah excerpts
  return surahNumber;
}

export function buildSurahAudioUrl(reciter: ReciterInfo, surahNumber: number): string {
  const realNum = resolveRealSurahNumber(surahNumber);
  const padded = String(realNum).padStart(3, '0');
  const rawBase = reciter.serverBaseUrl.trim().replace(/^http:\/\//i, 'https://');
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${base}${padded}.mp3`;
}

export function buildAyahAudioUrl(
  reciter: ReciterInfo,
  surahNumber: number,
  ayahNumber: number,
  useFallback = false
): string | null {
  const folder = useFallback ? reciter.everyAyahFallbackFolder : reciter.everyAyahFolder;
  if (!folder) return null;
  const realNum = resolveRealSurahNumber(surahNumber);
  const sss = String(realNum).padStart(3, '0');
  const aaa = String(ayahNumber).padStart(3, '0');
  return `https://everyayah.com/data/${folder}/${sss}${aaa}.mp3`;
}

// Normalize Arabic text for smart matching / search
export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, '') // remove diacritics
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

interface Mp3QuranMoshaf {
  id: number;
  name: string;
  server: string;
  surah_list?: string;
  surah_total?: number;
}

interface Mp3QuranReciter {
  id: number;
  name: string;
  moshaf?: Mp3QuranMoshaf[];
}

const API_CACHE_KEY = 'yaqeen_mp3quran_reciters_v1';
const API_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Fetches ALL Arabic reciters (200+ reciters and narrations) from mp3quran.net API v3.
 * Merges with curated list so curated reciters stay pinned at the top with EveryAyah support
 * AND get refreshed server URLs from the live API when matched.
 */
export async function fetchAllReciters(forceRefresh = false): Promise<{
  reciters: ReciterInfo[];
  fromCache: boolean;
  apiCount: number;
}> {
  const mergeWithCurated = (apiItems: ReciterInfo[]): ReciterInfo[] => {
    const curatedByServer = new Map<string, ReciterInfo>();
    const curatedByNormName = new Map<string, ReciterInfo>();

    const mergedCurated = RECITERS.map((r) => ({ ...r }));
    mergedCurated.forEach((r) => {
      curatedByServer.set(r.serverBaseUrl.replace(/\/$/, '').toLowerCase(), r);
      const cleanName = normalizeArabic(
        r.name.replace(/^الشيخ\s+/, '').replace(/\(.*?\)/g, '')
      );
      if (!curatedByNormName.has(cleanName)) {
        curatedByNormName.set(cleanName, r);
      }
    });

    const extra: ReciterInfo[] = [];
    const seenServers = new Set<string>(
      mergedCurated.map((r) => r.serverBaseUrl.replace(/\/$/, '').toLowerCase())
    );

    apiItems.forEach((item) => {
      const serverKey = item.serverBaseUrl.replace(/\/$/, '').toLowerCase();
      if (seenServers.has(serverKey)) {
        const existing = curatedByServer.get(serverKey);
        if (existing && item.surahList?.length) {
          existing.surahList = item.surahList;
        }
        return;
      }

      // Skip if exact same name + Hafs default already in curated list
      seenServers.add(serverKey);
      extra.push(item);
    });

    return [...mergedCurated, ...extra];
  };

  if (!forceRefresh) {
    try {
      const cachedRaw = localStorage.getItem(API_CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as { timestamp: number; items: ReciterInfo[] };
        if (
          Array.isArray(cached.items) &&
          cached.items.length > 20 &&
          Date.now() - cached.timestamp < API_CACHE_TTL_MS
        ) {
          return {
            reciters: mergeWithCurated(cached.items),
            fromCache: true,
            apiCount: cached.items.length,
          };
        }
      }
    } catch {
      // ignore cache errors
    }
  }

  const res = await fetch('https://www.mp3quran.net/api/v3/reciters?language=ar');
  if (!res.ok) throw new Error('network');
  const data = (await res.json()) as { reciters?: Mp3QuranReciter[] };
  if (!Array.isArray(data?.reciters)) throw new Error('invalid');

  const parsed: ReciterInfo[] = [];
  data.reciters.forEach((rec) => {
    const moshafs = rec.moshaf ?? [];
    moshafs.forEach((m, idx) => {
      if (!m.server) return;
      const surahNums = (m.surah_list ?? '')
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= 114);

      if (surahNums.length === 0) return;

      const baseName = rec.name.trim();
      const riwayahLabel = m.name?.trim() || 'حفص عن عاصم';
      const displayName = moshafs.length > 1 && idx > 0 ? `${baseName} (${riwayahLabel})` : baseName;
      const normalizedServer = m.server.trim().replace(/^http:\/\//i, 'https://');
      const serverUrl = normalizedServer.endsWith('/') ? normalizedServer : `${normalizedServer}/`;

      parsed.push({
        id: `mp3q-${rec.id}-${m.id}`,
        name: displayName.startsWith('الشيخ') ? displayName : `الشيخ ${displayName}`,
        style: `${riwayahLabel} · ${toArabicIndic(surahNums.length)} سورة`,
        riwayah: riwayahLabel,
        country: 'قارئ معتمد',
        serverBaseUrl: serverUrl,
        surahList: surahNums,
        source: 'api',
      });
    });
  });

  // Sort alphabetically by Arabic name for clean browsing
  parsed.sort((a, b) => a.name.localeCompare(b.name, 'ar'));

  try {
    localStorage.setItem(
      API_CACHE_KEY,
      JSON.stringify({ timestamp: Date.now(), items: parsed })
    );
  } catch {
    // ignore storage quota
  }

  return {
    reciters: mergeWithCurated(parsed),
    fromCache: false,
    apiCount: parsed.length,
  };
}

export const OFFLINE_SURAHS: QuranSurah[] = [
  {
    number: 1,
    name: 'سورة الفاتحة',
    englishName: 'Al-Fatihah',
    revelationType: 'مكية',
    ayahCount: 7,
    hasBismillah: false, // Bismillah is verse 1 in Al-Fatihah
    ayahs: [
      { numberInSurah: 1, text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' },
      { numberInSurah: 2, text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' },
      { numberInSurah: 3, text: 'الرَّحْمَٰنِ الرَّحِيمِ' },
      { numberInSurah: 4, text: 'مَالِكِ يَوْمِ الدِّينِ' },
      { numberInSurah: 5, text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
      { numberInSurah: 6, text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ' },
      { numberInSurah: 7, text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ' },
    ],
  },
  {
    number: 1001,
    name: 'آية الكرسي (البقرة: ٢٥٥)',
    englishName: 'Ayat al-Kursi',
    revelationType: 'مدنية',
    ayahCount: 1,
    hasBismillah: false,
    note: 'أعظم آية في كتاب الله تعالى',
    ayahs: [
      {
        numberInSurah: 255,
        text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
      },
    ],
  },
  {
    number: 1002,
    name: 'خواتيم سورة البقرة',
    englishName: 'Al-Baqarah 285-286',
    revelationType: 'مدنية',
    ayahCount: 2,
    hasBismillah: false,
    note: 'من قرأهما في ليلة كفتاه',
    ayahs: [
      {
        numberInSurah: 285,
        text: 'آمَنَ الرَّسُولُ بِمَا أُنْزِلَ إِلَيْهِ مِنْ رَبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِنْ رُسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ',
      },
      {
        numberInSurah: 286,
        text: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِنْ قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنْتَ مَوْلَانَا فَانْصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
      },
    ],
  },
  {
    number: 18,
    name: 'سورة الكهف (العشر الأوائل)',
    englishName: 'Al-Kahf',
    revelationType: 'مكية',
    ayahCount: 10,
    hasBismillah: true,
    isPartial: true,
    note: 'أول عشر آيات من سورة الكهف للعصمة من فتنة الدجال — يمكنك تحميل السورة كاملة عند توفر الإنترنت.',
    ayahs: [
      { numberInSurah: 1, text: 'الْحَمْدُ لِلَّهِ الَّذِي أَنْزَلَ عَلَىٰ عَبْدِهِ الْكِتَابَ وَلَمْ يَجْعَلْ لَهُ عِوَجَا' },
      { numberInSurah: 2, text: 'قَيِّمًا لِيُنْذِرَ بَأْسًا شَدِيدًا مِنْ لَدُنْهُ وَيُبَشِّرَ الْمُؤْمِنِينَ الَّذِينَ يَعْمَلُونَ الصَّالِحَاتِ أَنَّ لَهُمْ أَجْرًا حَسَنًا' },
      { numberInSurah: 3, text: 'مَاكِثِينَ فِيهِ أَبَدًا' },
      { numberInSurah: 4, text: 'وَيُنْذِرَ الَّذِينَ قَالُوا اتَّخَذَ اللَّهُ وَلَدًا' },
      { numberInSurah: 5, text: 'مَا لَهُمْ بِهِ مِنْ عِلْمٍ وَلَا لِآبَائِهِمْ ۚ كَبُرَتْ كَلِمَةً تَخْرُجُ مِنْ أَفْوَاهِهِمْ ۚ إِنْ يَقُولُونَ إِلَّا كَذِبًا' },
      { numberInSurah: 6, text: 'فَلَعَلَّكَ بَاخِعٌ نَفْسَكَ عَلَىٰ آثَارِهِمْ إِنْ لَمْ يُؤْمِنُوا بِهَٰذَا الْحَدِيثِ أَسَفًا' },
      { numberInSurah: 7, text: 'إِنَّا جَعَلْنَا مَا عَلَى الْأَرْضِ زِينَةً لَهَا لِنَبْلُوَهُمْ أَيُّهُمْ أَحْسَنُ عَمَلًا' },
      { numberInSurah: 8, text: 'وَإِنَّا لَجَاعِلُونَ مَا عَلَيْهَا صَعِيدًا جُرُزًا' },
      { numberInSurah: 9, text: 'أَمْ حَسِبْتَ أَنَّ أَصْحَابَ الْكَهْفِ وَالرَّقِيمِ كَانُوا مِنْ آيَاتِنَا عَجَبًا' },
      { numberInSurah: 10, text: 'إِذْ أَوَى الْفِتْيَةُ إِلَى الْكَهْفِ فَقَالُوا رَبَّنَا آتِنَا مِنْ لَدُنْكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا' },
    ],
  },
  {
    number: 93,
    name: 'سورة الضحى',
    englishName: 'Ad-Duha',
    revelationType: 'مكية',
    ayahCount: 11,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'وَالضُّحَىٰ' },
      { numberInSurah: 2, text: 'وَاللَّيْلِ إِذَا سَجَىٰ' },
      { numberInSurah: 3, text: 'مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ' },
      { numberInSurah: 4, text: 'وَلَلْآخِرَةُ خَيْرٌ لَكَ مِنَ الْأُولَىٰ' },
      { numberInSurah: 5, text: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ' },
      { numberInSurah: 6, text: 'أَلَمْ يَجِدْكَ يَتِيمًا فَآوَىٰ' },
      { numberInSurah: 7, text: 'وَوَجَدَكَ ضَالًّا فَهَدَىٰ' },
      { numberInSurah: 8, text: 'وَوَجَدَكَ عَائِلًا فَأَغْنَىٰ' },
      { numberInSurah: 9, text: 'فَأَمَّا الْيَتِيمَ فَلَا تَقْهَرْ' },
      { numberInSurah: 10, text: 'وَأَمَّا السَّائِلَ فَلَا تَنْهَرْ' },
      { numberInSurah: 11, text: 'وَأَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ' },
    ],
  },
  {
    number: 94,
    name: 'سورة الشرح',
    englishName: 'Ash-Sharh',
    revelationType: 'مكية',
    ayahCount: 8,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ' },
      { numberInSurah: 2, text: 'وَوَضَعْنَا عَنْكَ وِزْرَكَ' },
      { numberInSurah: 3, text: 'الَّذِي أَنْقَضَ ظَهْرَكَ' },
      { numberInSurah: 4, text: 'وَرَفَعْنَا لَكَ ذِكْرَكَ' },
      { numberInSurah: 5, text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا' },
      { numberInSurah: 6, text: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا' },
      { numberInSurah: 7, text: 'فَإِذَا فَرَغْتَ فَانْصَبْ' },
      { numberInSurah: 8, text: 'وَإِلَىٰ رَبِّكَ فَارْغَبْ' },
    ],
  },
  {
    number: 95,
    name: 'سورة التين',
    englishName: 'At-Tin',
    revelationType: 'مكية',
    ayahCount: 8,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'وَالتِّينِ وَالزَّيْتُونِ' },
      { numberInSurah: 2, text: 'وَطُورِ سِينِينَ' },
      { numberInSurah: 3, text: 'وَهَٰذَا الْبَلَدِ الْأَمِينِ' },
      { numberInSurah: 4, text: 'لَقَدْ خَلَقْنَا الْإِنْسَانَ فِي أَحْسَنِ تَقْوِيمٍ' },
      { numberInSurah: 5, text: 'ثُمَّ رَدَدْنَاهُ أَسْفَلَ سَافِلِينَ' },
      { numberInSurah: 6, text: 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ فَلَهُمْ أَجْرٌ غَيْرُ مَمْنُونٍ' },
      { numberInSurah: 7, text: 'فَمَا يُكَذِّبُكَ بَعْدُ بِالدِّينِ' },
      { numberInSurah: 8, text: 'أَلَيْسَ اللَّهُ بِأَحْكَمِ الْحَاكِمِينَ' },
    ],
  },
  {
    number: 97,
    name: 'سورة القدر',
    englishName: 'Al-Qadr',
    revelationType: 'مكية',
    ayahCount: 5,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'إِنَّا أَنْزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ' },
      { numberInSurah: 2, text: 'وَمَا أَدْرَاكَ مَا لَيْلَةُ الْقَدْرِ' },
      { numberInSurah: 3, text: 'لَيْلَةُ الْقَدْرِ خَيْرٌ مِنْ أَلْفِ شَهْرٍ' },
      { numberInSurah: 4, text: 'تَنَزَّلُ الْمَلَائِكَةُ وَالرُّوحُ فِيهَا بِإِذْنِ رَبِّهِمْ مِنْ كُلِّ أَمْرٍ' },
      { numberInSurah: 5, text: 'سَلَامٌ هِيَ حَتَّىٰ مَطْلَعِ الْفَجْرِ' },
    ],
  },
  {
    number: 103,
    name: 'سورة العصر',
    englishName: 'Al-Asr',
    revelationType: 'مكية',
    ayahCount: 3,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'وَالْعَصْرِ' },
      { numberInSurah: 2, text: 'إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ' },
      { numberInSurah: 3, text: 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ' },
    ],
  },
  {
    number: 105,
    name: 'سورة الفيل',
    englishName: 'Al-Fil',
    revelationType: 'مكية',
    ayahCount: 5,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَابِ الْفِيلِ' },
      { numberInSurah: 2, text: 'أَلَمْ يَجْعَلْ كَيْدَهُمْ فِي تَضْلِيلٍ' },
      { numberInSurah: 3, text: 'وَأَرْسَلَ عَلَيْهِمْ طَيْرًا أَبَابِيلَ' },
      { numberInSurah: 4, text: 'تَرْمِيهِمْ بِحِجَارَةٍ مِنْ سِجِّيلٍ' },
      { numberInSurah: 5, text: 'فَجَعَلَهُمْ كَعَصْفٍ مَأْكُولٍ' },
    ],
  },
  {
    number: 106,
    name: 'سورة قريش',
    englishName: 'Quraysh',
    revelationType: 'مكية',
    ayahCount: 4,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'لِإِيلَافِ قُرَيْشٍ' },
      { numberInSurah: 2, text: 'إِيلَافِهِمْ رِحْلَةَ الشِّتَاءِ وَالصَّيْفِ' },
      { numberInSurah: 3, text: 'فَلْيَعْبُدُوا رَبَّ هَٰذَا الْبَيْتِ' },
      { numberInSurah: 4, text: 'الَّذِي أَطْعَمَهُمْ مِنْ جُوعٍ وَآمَنَهُمْ مِنْ خَوْفٍ' },
    ],
  },
  {
    number: 107,
    name: 'سورة الماعون',
    englishName: 'Al-Maun',
    revelationType: 'مكية',
    ayahCount: 7,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'أَرَأَيْتَ الَّذِي يُكَذِّبُ بِالدِّينِ' },
      { numberInSurah: 2, text: 'فَذَٰلِكَ الَّذِي يَدُعُّ الْيَتِيمَ' },
      { numberInSurah: 3, text: 'وَلَا يَحُضُّ عَلَىٰ طَعَامِ الْمِسْكِينِ' },
      { numberInSurah: 4, text: 'فَوَيْلٌ لِلْمُصَلِّينَ' },
      { numberInSurah: 5, text: 'الَّذِينَ هُمْ عَنْ صَلَاتِهِمْ سَاهُونَ' },
      { numberInSurah: 6, text: 'الَّذِينَ هُمْ يُرَاءُونَ' },
      { numberInSurah: 7, text: 'وَيَمْنَعُونَ الْمَاعُونَ' },
    ],
  },
  {
    number: 108,
    name: 'سورة الكوثر',
    englishName: 'Al-Kawthar',
    revelationType: 'مكية',
    ayahCount: 3,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ' },
      { numberInSurah: 2, text: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ' },
      { numberInSurah: 3, text: 'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ' },
    ],
  },
  {
    number: 109,
    name: 'سورة الكافرون',
    englishName: 'Al-Kafirun',
    revelationType: 'مكية',
    ayahCount: 6,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'قُلْ يَا أَيُّهَا الْكَافِرُونَ' },
      { numberInSurah: 2, text: 'لَا أَعْبُدُ مَا تَعْبُدُونَ' },
      { numberInSurah: 3, text: 'وَلَا أَنْتُمْ عَابِدُونَ مَا أَعْبُدُ' },
      { numberInSurah: 4, text: 'وَلَا أَنَا عَابِدٌ مَا عَبَدْتُمْ' },
      { numberInSurah: 5, text: 'وَلَا أَنْتُمْ عَابِدُونَ مَا أَعْبُدُ' },
      { numberInSurah: 6, text: 'لَكُمْ دِينُكُمْ وَلِيَ دِينِ' },
    ],
  },
  {
    number: 110,
    name: 'سورة النصر',
    englishName: 'An-Nasr',
    revelationType: 'مدنية',
    ayahCount: 3,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ' },
      { numberInSurah: 2, text: 'وَرَأَيْتَ النَّاسَ يَدْخُلُونَ فِي دِينِ اللَّهِ أَفْوَاجًا' },
      { numberInSurah: 3, text: 'فَسَبِّحْ بِحَمْدِ رَبِّكَ وَاسْتَغْفِرْهُ ۚ إِنَّهُ كَانَ تَوَّابًا' },
    ],
  },
  {
    number: 111,
    name: 'سورة المسد',
    englishName: 'Al-Masad',
    revelationType: 'مكية',
    ayahCount: 5,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'تَبَّتْ يَدَا أَبِي لَهَبٍ وَتَبَّ' },
      { numberInSurah: 2, text: 'مَا أَغْنَىٰ عَنْهُ مَالُهُ وَمَا كَسَبَ' },
      { numberInSurah: 3, text: 'سَيَصْلَىٰ نَارًا ذَاتَ لَهَبٍ' },
      { numberInSurah: 4, text: 'وَامْرَأَتُهُ حَمَّالَةَ الْحَطَبِ' },
      { numberInSurah: 5, text: 'فِي جِيدِهَا حَبْلٌ مِنْ مَسَدٍ' },
    ],
  },
  {
    number: 112,
    name: 'سورة الإخلاص',
    englishName: 'Al-Ikhlas',
    revelationType: 'مكية',
    ayahCount: 4,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'قُلْ هُوَ اللَّهُ أَحَدٌ' },
      { numberInSurah: 2, text: 'اللَّهُ الصَّمَدُ' },
      { numberInSurah: 3, text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ' },
      { numberInSurah: 4, text: 'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ' },
    ],
  },
  {
    number: 113,
    name: 'سورة الفلق',
    englishName: 'Al-Falaq',
    revelationType: 'مكية',
    ayahCount: 5,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ' },
      { numberInSurah: 2, text: 'مِنْ شَرِّ مَا خَلَقَ' },
      { numberInSurah: 3, text: 'وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ' },
      { numberInSurah: 4, text: 'وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ' },
      { numberInSurah: 5, text: 'وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ' },
    ],
  },
  {
    number: 114,
    name: 'سورة الناس',
    englishName: 'An-Nas',
    revelationType: 'مكية',
    ayahCount: 6,
    hasBismillah: true,
    ayahs: [
      { numberInSurah: 1, text: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ' },
      { numberInSurah: 2, text: 'مَلِكِ النَّاسِ' },
      { numberInSurah: 3, text: 'إِلَٰهِ النَّاسِ' },
      { numberInSurah: 4, text: 'مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ' },
      { numberInSurah: 5, text: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ' },
      { numberInSurah: 6, text: 'مِنَ الْجِنَّةِ وَالنَّاسِ' },
    ],
  },
];

// Complete list of all 114 Surahs of the Holy Quran
export const SURAH_AUDIO_LIST: SurahMeta[] = [
  { number: 1, name: 'الفاتحة', revelationType: 'مكية', ayahCount: 7 },
  { number: 2, name: 'البقرة', revelationType: 'مدنية', ayahCount: 286 },
  { number: 3, name: 'آل عمران', revelationType: 'مدنية', ayahCount: 200 },
  { number: 4, name: 'النساء', revelationType: 'مدنية', ayahCount: 176 },
  { number: 5, name: 'المائدة', revelationType: 'مدنية', ayahCount: 120 },
  { number: 6, name: 'الأنعام', revelationType: 'مكية', ayahCount: 165 },
  { number: 7, name: 'الأعراف', revelationType: 'مكية', ayahCount: 206 },
  { number: 8, name: 'الأنفال', revelationType: 'مدنية', ayahCount: 75 },
  { number: 9, name: 'التوبة', revelationType: 'مدنية', ayahCount: 129 },
  { number: 10, name: 'يونس', revelationType: 'مكية', ayahCount: 109 },
  { number: 11, name: 'هود', revelationType: 'مكية', ayahCount: 123 },
  { number: 12, name: 'يوسف', revelationType: 'مكية', ayahCount: 111 },
  { number: 13, name: 'الرعد', revelationType: 'مدنية', ayahCount: 43 },
  { number: 14, name: 'إبراهيم', revelationType: 'مكية', ayahCount: 52 },
  { number: 15, name: 'الحجر', revelationType: 'مكية', ayahCount: 99 },
  { number: 16, name: 'النحل', revelationType: 'مكية', ayahCount: 128 },
  { number: 17, name: 'الإسراء', revelationType: 'مكية', ayahCount: 111 },
  { number: 18, name: 'الكهف', revelationType: 'مكية', ayahCount: 110 },
  { number: 19, name: 'مريم', revelationType: 'مكية', ayahCount: 98 },
  { number: 20, name: 'طه', revelationType: 'مكية', ayahCount: 135 },
  { number: 21, name: 'الأنبياء', revelationType: 'مكية', ayahCount: 112 },
  { number: 22, name: 'الحج', revelationType: 'مدنية', ayahCount: 78 },
  { number: 23, name: 'المؤمنون', revelationType: 'مكية', ayahCount: 118 },
  { number: 24, name: 'النور', revelationType: 'مدنية', ayahCount: 64 },
  { number: 25, name: 'الفرقان', revelationType: 'مكية', ayahCount: 77 },
  { number: 26, name: 'الشعراء', revelationType: 'مكية', ayahCount: 227 },
  { number: 27, name: 'النمل', revelationType: 'مكية', ayahCount: 93 },
  { number: 28, name: 'القصص', revelationType: 'مكية', ayahCount: 88 },
  { number: 29, name: 'العنكبوت', revelationType: 'مكية', ayahCount: 69 },
  { number: 30, name: 'الروم', revelationType: 'مكية', ayahCount: 60 },
  { number: 31, name: 'لقمان', revelationType: 'مكية', ayahCount: 34 },
  { number: 32, name: 'السجدة', revelationType: 'مكية', ayahCount: 30 },
  { number: 33, name: 'الأحزاب', revelationType: 'مدنية', ayahCount: 73 },
  { number: 34, name: 'سبأ', revelationType: 'مكية', ayahCount: 54 },
  { number: 35, name: 'فاطر', revelationType: 'مكية', ayahCount: 45 },
  { number: 36, name: 'يس', revelationType: 'مكية', ayahCount: 83 },
  { number: 37, name: 'الصافات', revelationType: 'مكية', ayahCount: 182 },
  { number: 38, name: 'ص', revelationType: 'مكية', ayahCount: 88 },
  { number: 39, name: 'الزمر', revelationType: 'مكية', ayahCount: 75 },
  { number: 40, name: 'غافر', revelationType: 'مكية', ayahCount: 85 },
  { number: 41, name: 'فصلت', revelationType: 'مكية', ayahCount: 54 },
  { number: 42, name: 'الشورى', revelationType: 'مكية', ayahCount: 53 },
  { number: 43, name: 'الزخرف', revelationType: 'مكية', ayahCount: 89 },
  { number: 44, name: 'الدخان', revelationType: 'مكية', ayahCount: 59 },
  { number: 45, name: 'الجاثية', revelationType: 'مكية', ayahCount: 37 },
  { number: 46, name: 'الأحقاف', revelationType: 'مكية', ayahCount: 35 },
  { number: 47, name: 'محمد', revelationType: 'مدنية', ayahCount: 38 },
  { number: 48, name: 'الفتح', revelationType: 'مدنية', ayahCount: 29 },
  { number: 49, name: 'الحجرات', revelationType: 'مدنية', ayahCount: 18 },
  { number: 50, name: 'ق', revelationType: 'مكية', ayahCount: 45 },
  { number: 51, name: 'الذاريات', revelationType: 'مكية', ayahCount: 60 },
  { number: 52, name: 'الطور', revelationType: 'مكية', ayahCount: 49 },
  { number: 53, name: 'النجم', revelationType: 'مكية', ayahCount: 62 },
  { number: 54, name: 'القمر', revelationType: 'مكية', ayahCount: 55 },
  { number: 55, name: 'الرحمن', revelationType: 'مدنية', ayahCount: 78 },
  { number: 56, name: 'الواقعة', revelationType: 'مكية', ayahCount: 96 },
  { number: 57, name: 'الحديد', revelationType: 'مدنية', ayahCount: 29 },
  { number: 58, name: 'المجادلة', revelationType: 'مدنية', ayahCount: 22 },
  { number: 59, name: 'الحشر', revelationType: 'مدنية', ayahCount: 24 },
  { number: 60, name: 'الممتحنة', revelationType: 'مدنية', ayahCount: 13 },
  { number: 61, name: 'الصف', revelationType: 'مدنية', ayahCount: 14 },
  { number: 62, name: 'الجمعة', revelationType: 'مدنية', ayahCount: 11 },
  { number: 63, name: 'المنافقون', revelationType: 'مدنية', ayahCount: 11 },
  { number: 64, name: 'التغابن', revelationType: 'مدنية', ayahCount: 18 },
  { number: 65, name: 'الطلاق', revelationType: 'مدنية', ayahCount: 12 },
  { number: 66, name: 'التحريم', revelationType: 'مدنية', ayahCount: 12 },
  { number: 67, name: 'الملك', revelationType: 'مكية', ayahCount: 30 },
  { number: 68, name: 'القلم', revelationType: 'مكية', ayahCount: 52 },
  { number: 69, name: 'الحاقة', revelationType: 'مكية', ayahCount: 52 },
  { number: 70, name: 'المعارج', revelationType: 'مكية', ayahCount: 44 },
  { number: 71, name: 'نوح', revelationType: 'مكية', ayahCount: 28 },
  { number: 72, name: 'الجن', revelationType: 'مكية', ayahCount: 28 },
  { number: 73, name: 'المزمل', revelationType: 'مكية', ayahCount: 20 },
  { number: 74, name: 'المدثر', revelationType: 'مكية', ayahCount: 56 },
  { number: 75, name: 'القيامة', revelationType: 'مكية', ayahCount: 40 },
  { number: 76, name: 'الإنسان', revelationType: 'مدنية', ayahCount: 31 },
  { number: 77, name: 'المرسلات', revelationType: 'مكية', ayahCount: 50 },
  { number: 78, name: 'النبأ', revelationType: 'مكية', ayahCount: 40 },
  { number: 79, name: 'النازعات', revelationType: 'مكية', ayahCount: 46 },
  { number: 80, name: 'عبس', revelationType: 'مكية', ayahCount: 42 },
  { number: 81, name: 'التكوير', revelationType: 'مكية', ayahCount: 29 },
  { number: 82, name: 'الانفطار', revelationType: 'مكية', ayahCount: 19 },
  { number: 83, name: 'المطففين', revelationType: 'مكية', ayahCount: 36 },
  { number: 84, name: 'الانشقاق', revelationType: 'مكية', ayahCount: 25 },
  { number: 85, name: 'البروج', revelationType: 'مكية', ayahCount: 22 },
  { number: 86, name: 'الطارق', revelationType: 'مكية', ayahCount: 17 },
  { number: 87, name: 'الأعلى', revelationType: 'مكية', ayahCount: 19 },
  { number: 88, name: 'الغاشية', revelationType: 'مكية', ayahCount: 26 },
  { number: 89, name: 'الفجر', revelationType: 'مكية', ayahCount: 30 },
  { number: 90, name: 'البلد', revelationType: 'مكية', ayahCount: 20 },
  { number: 91, name: 'الشمس', revelationType: 'مكية', ayahCount: 15 },
  { number: 92, name: 'الليل', revelationType: 'مكية', ayahCount: 21 },
  { number: 93, name: 'الضحى', revelationType: 'مكية', ayahCount: 11 },
  { number: 94, name: 'الشرح', revelationType: 'مكية', ayahCount: 8 },
  { number: 95, name: 'التين', revelationType: 'مكية', ayahCount: 8 },
  { number: 96, name: 'العلق', revelationType: 'مكية', ayahCount: 19 },
  { number: 97, name: 'القدر', revelationType: 'مكية', ayahCount: 5 },
  { number: 98, name: 'البينة', revelationType: 'مدنية', ayahCount: 8 },
  { number: 99, name: 'الزلزلة', revelationType: 'مدنية', ayahCount: 8 },
  { number: 100, name: 'العاديات', revelationType: 'مكية', ayahCount: 11 },
  { number: 101, name: 'القارعة', revelationType: 'مكية', ayahCount: 11 },
  { number: 102, name: 'التكاثر', revelationType: 'مكية', ayahCount: 8 },
  { number: 103, name: 'العصر', revelationType: 'مكية', ayahCount: 3 },
  { number: 104, name: 'الهمزة', revelationType: 'مكية', ayahCount: 9 },
  { number: 105, name: 'الفيل', revelationType: 'مكية', ayahCount: 5 },
  { number: 106, name: 'قريش', revelationType: 'مكية', ayahCount: 4 },
  { number: 107, name: 'الماعون', revelationType: 'مكية', ayahCount: 7 },
  { number: 108, name: 'الكوثر', revelationType: 'مكية', ayahCount: 3 },
  { number: 109, name: 'الكافرون', revelationType: 'مكية', ayahCount: 6 },
  { number: 110, name: 'النصر', revelationType: 'مدنية', ayahCount: 3 },
  { number: 111, name: 'المسد', revelationType: 'مكية', ayahCount: 5 },
  { number: 112, name: 'الإخلاص', revelationType: 'مكية', ayahCount: 4 },
  { number: 113, name: 'الفلق', revelationType: 'مكية', ayahCount: 5 },
  { number: 114, name: 'الناس', revelationType: 'مكية', ayahCount: 6 },
];

export interface FeaturedVerseItem {
  id: string;
  text: string;
  source: string;
  theme: string;
  bgType: 'dawn' | 'rain' | 'emerald' | 'desert';
  surahNumber: number;
  ayahNumbers: number[];
}

export const FEATURED_VERSES: FeaturedVerseItem[] = [
  {
    id: 'v1',
    text: 'الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُمْ بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    source: 'سورة الرعد · الآية ٢٨',
    theme: 'الطمأنينة',
    bgType: 'dawn',
    surahNumber: 13,
    ayahNumbers: [28],
  },
  {
    id: 'v2',
    text: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ',
    source: 'سورة الضحى · الآية ٥',
    theme: 'الرجاء',
    bgType: 'emerald',
    surahNumber: 93,
    ayahNumbers: [5],
  },
  {
    id: 'v3',
    text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    source: 'سورة الشرح · الآيتان ٥-٦',
    theme: 'الفرج',
    bgType: 'desert',
    surahNumber: 94,
    ayahNumbers: [5, 6],
  },
  {
    id: 'v4',
    text: 'وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَنْ يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ ۚ إِنَّ اللَّهَ بَالِغُ أَمْرِهِ ۚ قَدْ جَعَلَ اللَّهُ لِكُلِّ شَيْءٍ قَدْرًا',
    source: 'سورة الطلاق · الآية ٣',
    theme: 'التوكل',
    bgType: 'rain',
    surahNumber: 65,
    ayahNumbers: [3],
  },
  {
    id: 'v5',
    text: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ ۖ فَلْيَسْتَجِيبُوا لِي وَلْيُؤْمِنُوا بِي لَعَلَّهُمْ يَرْشُدُونَ',
    source: 'سورة البقرة · الآية ١٨٦',
    theme: 'الدعاء',
    bgType: 'dawn',
    surahNumber: 2,
    ayahNumbers: [186],
  },
  {
    id: 'v6',
    text: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً ۚ إِنَّكَ أَنْتَ الْوَهَّابُ',
    source: 'سورة آل عمران · الآية ٨',
    theme: 'الثبات والرحمة',
    bgType: 'emerald',
    surahNumber: 3,
    ayahNumbers: [8],
  },
];

export const RAIN_DUAS = [
  {
    title: 'دعاء نزول المطر',
    arabic: 'اللَّهُمَّ صَيِّبًا نَافِعًا',
    source: 'رواه البخاري',
    context: 'يُقال عند رؤية المطر ونزوله طلباً للخير والبركة.',
  },
  {
    title: 'بعد نزول المطر',
    arabic: 'مُطِرْنَا بِفَضْلِ اللَّهِ وَرَحْمَتِهِ',
    source: 'متفق عليه',
    context: 'شكر لله تعالى على نعمة الغيث والرحمة.',
  },
  {
    title: 'إذا اشتد المطر وخيف الضرر',
    arabic: 'اللَّهُمَّ حَوَالَيْنَا وَلَا عَلَيْنَا، اللَّهُمَّ عَلَى الْآكَامِ وَالظِّرَابِ، وَبُطُونِ الْأَوْدِيَةِ، وَمَنَابِتِ الشَّجَرِ',
    source: 'متفق عليه',
    context: 'يُقال إذا خُشي من شدة المطر أو السيول.',
  },
  {
    title: 'دعاء الرعد',
    arabic: 'سُبْحَانَ الَّذِي يُسَبِّحُ الرَّعْدُ بِحَمْدِهِ وَالْمَلَائِكَةُ مِنْ خِيفَتِهِ',
    source: 'موطأ مالك',
    context: 'مما كان يقوله الصحابة عند سماع صوت الرعد.',
  },
  {
    title: 'دعاء هبوب الريح',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَهَا، وَخَيْرَ مَا فِيهَا، وَخَيْرَ مَا أُرْسِلَتْ بِهِ، وَأَعُوذُ بِكَ مِنْ شَرِّهَا، وَشَرِّ مَا فِيهَا، وَشَرِّ مَا أُرْسِلَتْ بِهِ',
    source: 'رواه مسلم',
    context: 'يُقال عند هبوب الرياح الشديدة.',
  },
];

export function toArabicIndic(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? digits[Number(ch)] : ch))
    .join('');
}
