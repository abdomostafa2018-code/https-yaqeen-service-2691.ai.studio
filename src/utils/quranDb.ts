import type { QuranAyah, QuranSurah } from '../types';

const DB_NAME = 'yaqeen_mushaf_db';
const DB_VERSION = 2;
const STORE_SURAHS = 'surahs';
const STORE_META = 'meta';
const STORE_TAFSIR = 'tafsir';

export interface JuzMeta {
  number: number;
  name: string;
  surahNumber: number;
  startAyah: number;
  startPage: number;
}

export const JUZ_LIST: JuzMeta[] = [
  { number: 1, name: 'الجزء الأول (الم)', surahNumber: 1, startAyah: 1, startPage: 1 },
  { number: 2, name: 'الجزء الثاني (سيقول)', surahNumber: 2, startAyah: 142, startPage: 22 },
  { number: 3, name: 'الجزء الثالث (تلك الرسل)', surahNumber: 2, startAyah: 253, startPage: 42 },
  { number: 4, name: 'الجزء الرابع (لن تنالوا)', surahNumber: 3, startAyah: 93, startPage: 62 },
  { number: 5, name: 'الجزء الخامس (والمحصنات)', surahNumber: 4, startAyah: 24, startPage: 82 },
  { number: 6, name: 'الجزء السادس (لا يحب الله)', surahNumber: 4, startAyah: 148, startPage: 102 },
  { number: 7, name: 'الجزء السابع (وإذا سمعوا)', surahNumber: 5, startAyah: 82, startPage: 121 },
  { number: 8, name: 'الجزء الثامن (ولو أننا)', surahNumber: 6, startAyah: 111, startPage: 142 },
  { number: 9, name: 'الجزء التاسع (قال الملأ)', surahNumber: 7, startAyah: 88, startPage: 162 },
  { number: 10, name: 'الجزء العاشر (واعلموا)', surahNumber: 8, startAyah: 41, startPage: 182 },
  { number: 11, name: 'الجزء الحادي عشر (يعتذرون)', surahNumber: 9, startAyah: 93, startPage: 201 },
  { number: 12, name: 'الجزء الثاني عشر (وما من دابة)', surahNumber: 11, startAyah: 6, startPage: 222 },
  { number: 13, name: 'الجزء الثالث عشر (وما أبرئ)', surahNumber: 12, startAyah: 53, startPage: 242 },
  { number: 14, name: 'الجزء الرابع عشر (ربما)', surahNumber: 15, startAyah: 1, startPage: 262 },
  { number: 15, name: 'الجزء الخامس عشر (سبحان الذي)', surahNumber: 17, startAyah: 1, startPage: 282 },
  { number: 16, name: 'الجزء السادس عشر (قال ألم)', surahNumber: 18, startAyah: 75, startPage: 302 },
  { number: 17, name: 'الجزء السابع عشر (اقترب للناس)', surahNumber: 21, startAyah: 1, startPage: 322 },
  { number: 18, name: 'الجزء الثامن عشر (قد أفلح)', surahNumber: 23, startAyah: 1, startPage: 342 },
  { number: 19, name: 'الجزء التاسع عشر (وقال الذين)', surahNumber: 25, startAyah: 21, startPage: 362 },
  { number: 20, name: 'الجزء العشرون (أمن خلق)', surahNumber: 27, startAyah: 56, startPage: 382 },
  { number: 21, name: 'الجزء الحادي والعشرون (اتل ما أوحي)', surahNumber: 29, startAyah: 46, startPage: 402 },
  { number: 22, name: 'الجزء الثاني والعشرون (ومن يقنت)', surahNumber: 33, startAyah: 31, startPage: 422 },
  { number: 23, name: 'الجزء الثالث والعشرون (ومالي)', surahNumber: 36, startAyah: 28, startPage: 442 },
  { number: 24, name: 'الجزء الرابع والعشرون (فمن أظلم)', surahNumber: 39, startAyah: 32, startPage: 462 },
  { number: 25, name: 'الجزء الخامس والعشرون (إليه يرد)', surahNumber: 41, startAyah: 47, startPage: 482 },
  { number: 26, name: 'الجزء السادس والعشرون (حم)', surahNumber: 46, startAyah: 1, startPage: 502 },
  { number: 27, name: 'الجزء السابع والعشرون (قال فما خطبكم)', surahNumber: 51, startAyah: 31, startPage: 522 },
  { number: 28, name: 'الجزء الثامن والعشرون (قد سمع الله)', surahNumber: 58, startAyah: 1, startPage: 542 },
  { number: 29, name: 'الجزء التاسع والعشرون (تبارك الذي)', surahNumber: 67, startAyah: 1, startPage: 562 },
  { number: 30, name: 'الجزء الثلاثون (عمّ يتساءلون)', surahNumber: 78, startAyah: 1, startPage: 582 },
];

export interface MushafPageGroup {
  surahNumber: number;
  surahName: string;
  revelationType: 'مكية' | 'مدنية';
  hasBismillah: boolean;
  ayahs: QuranAyah[];
}

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SURAHS)) {
          db.createObjectStore(STORE_SURAHS, { keyPath: 'number' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_TAFSIR)) {
          db.createObjectStore(STORE_TAFSIR, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function stripLeadingBismillah(text: string, surahNumber: number, ayahIndex: number): string {
  if (ayahIndex !== 0 || surahNumber === 1 || surahNumber === 9) return text;
  return text
    .replace(/^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, '')
    .replace(/^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, '')
    .replace(/^بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\s*/, '')
    .replace(/^بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\s*/, '')
    .replace(/^بِسْمِ اللهِ الرَّحْمنِ الرَّحِيمِ\s*/, '')
    .trim();
}

interface ApiAyah {
  numberInSurah: number;
  text: string;
  page?: number;
  juz?: number;
  hizbQuarter?: number;
}

interface ApiSurah {
  number: number;
  name: string;
  englishName: string;
  revelationType: string;
  numberOfAyahs?: number;
  ayahs: ApiAyah[];
}

function parseApiSurah(data: ApiSurah): QuranSurah {
  return {
    number: data.number,
    name: data.name,
    englishName: data.englishName,
    revelationType: data.revelationType === 'Meccan' ? 'مكية' : 'مدنية',
    ayahCount: data.numberOfAyahs ?? data.ayahs.length,
    hasBismillah: data.number !== 1 && data.number !== 9,
    ayahs: data.ayahs.map((a, idx) => ({
      numberInSurah: a.numberInSurah,
      text: stripLeadingBismillah(a.text, data.number, idx),
      page: a.page,
      juz: a.juz,
      hizbQuarter: a.hizbQuarter,
    })),
  };
}

export async function isFullQuranCached(): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get('fullQuranReady');
      req.onsuccess = () => resolve(Boolean(req.result?.value));
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function getSurahFromDb(surahNumber: number): Promise<QuranSurah | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SURAHS, 'readonly');
      const req = tx.objectStore(STORE_SURAHS).get(surahNumber);
      req.onsuccess = () => resolve((req.result as QuranSurah | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getAllSurahsFromDb(): Promise<QuranSurah[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SURAHS, 'readonly');
      const req = tx.objectStore(STORE_SURAHS).getAll();
      req.onsuccess = () => {
        const list = (req.result as QuranSurah[]) ?? [];
        list.sort((a, b) => a.number - b.number);
        resolve(list);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function saveSurahToDb(surah: QuranSurah): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SURAHS, 'readwrite');
      tx.objectStore(STORE_SURAHS).put(surah);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function fetchSingleSurahFull(surahNumber: number): Promise<QuranSurah> {
  const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`);
  if (!res.ok) throw new Error('network');
  const json = await res.json();
  const data = json?.data as ApiSurah | undefined;
  if (!data?.ayahs?.length) throw new Error('empty');
  const parsed = parseApiSurah(data);
  await saveSurahToDb(parsed);
  return parsed;
}

export async function fetchPageFull(pageNumber: number): Promise<MushafPageGroup[]> {
  // First try IndexedDB if full Quran is already stored
  const cachedReady = await isFullQuranCached();
  if (cachedReady) {
    const all = await getAllSurahsFromDb();
    if (all.length === 114) {
      return extractPageFromSurahs(all, pageNumber);
    }
  }

  // Otherwise fetch just this page from api.alquran.cloud
  const res = await fetch(`https://api.alquran.cloud/v1/page/${pageNumber}/quran-uthmani`);
  if (!res.ok) throw new Error('network');
  const json = await res.json();
  const ayahs = json?.data?.ayahs as Array<
    ApiAyah & {
      surah: { number: number; name: string; revelationType: string };
    }
  >;
  if (!Array.isArray(ayahs) || ayahs.length === 0) throw new Error('empty');

  const map = new Map<number, MushafPageGroup>();
  ayahs.forEach((a) => {
    const sn = a.surah.number;
    const isFirst = a.numberInSurah === 1;
    const cleanedText = isFirst ? stripLeadingBismillah(a.text, sn, 0) : a.text;

    if (!map.has(sn)) {
      map.set(sn, {
        surahNumber: sn,
        surahName: a.surah.name,
        revelationType: a.surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية',
        hasBismillah: isFirst && sn !== 1 && sn !== 9,
        ayahs: [],
      });
    }
    map.get(sn)!.ayahs.push({
      numberInSurah: a.numberInSurah,
      text: cleanedText,
      page: a.page,
      juz: a.juz,
      hizbQuarter: a.hizbQuarter,
    });
  });

  return Array.from(map.values());
}

export function extractPageFromSurahs(surahs: QuranSurah[], pageNumber: number): MushafPageGroup[] {
  const groups: MushafPageGroup[] = [];
  for (const s of surahs) {
    const matching = s.ayahs.filter((a) => a.page === pageNumber);
    if (matching.length > 0) {
      groups.push({
        surahNumber: s.number,
        surahName: s.name,
        revelationType: s.revelationType,
        hasBismillah: matching[0].numberInSurah === 1 && s.number !== 1 && s.number !== 9,
        ayahs: matching,
      });
    }
  }
  return groups;
}

/**
 * Downloads the ENTIRE Holy Quran (all 114 surahs, 6,236 verses, 604 pages, 30 juzs)
 * in a single request and saves it permanently in IndexedDB for offline reading.
 */
export async function fetchAndCacheFullQuran(): Promise<QuranSurah[]> {
  const res = await fetch('https://api.alquran.cloud/v1/quran/quran-uthmani');
  if (!res.ok) throw new Error('network');
  const json = await res.json();
  const rawSurahs = json?.data?.surahs as ApiSurah[] | undefined;
  if (!Array.isArray(rawSurahs) || rawSurahs.length < 114) throw new Error('incomplete');

  const parsed = rawSurahs.map(parseApiSurah);
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_SURAHS, STORE_META], 'readwrite');
        const sStore = tx.objectStore(STORE_SURAHS);
        parsed.forEach((s) => sStore.put(s));
        tx.objectStore(STORE_META).put({
          key: 'fullQuranReady',
          value: true,
          savedAt: Date.now(),
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  return parsed;
}

function tafsirKey(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`;
}

export async function isFullTafsirCached(): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get('fullTafsirReady');
      req.onsuccess = () => resolve(Boolean(req.result?.value));
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function getTafsirFromDb(
  surahNumber: number,
  ayahNumber: number
): Promise<string | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_TAFSIR, 'readonly');
      const req = tx.objectStore(STORE_TAFSIR).get(tafsirKey(surahNumber, ayahNumber));
      req.onsuccess = () => {
        const val = req.result?.text;
        resolve(typeof val === 'string' && val.length > 0 ? val : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveTafsirToDb(
  surahNumber: number,
  ayahNumber: number,
  text: string
): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_TAFSIR, 'readwrite');
      tx.objectStore(STORE_TAFSIR).put({
        key: tafsirKey(surahNumber, ayahNumber),
        text,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Downloads the ENTIRE Tafsir Al-Muyassar (all 114 surahs, 6,236 verses)
 * in a single request and saves it permanently in IndexedDB for offline access.
 */
export async function fetchAndCacheFullTafsir(): Promise<boolean> {
  const res = await fetch('https://api.alquran.cloud/v1/quran/ar.muyassar');
  if (!res.ok) throw new Error('network');
  const json = await res.json();
  const rawSurahs = json?.data?.surahs as ApiSurah[] | undefined;
  if (!Array.isArray(rawSurahs) || rawSurahs.length < 114) throw new Error('incomplete');

  const db = await openDb();
  if (!db) return false;

  await new Promise<void>((resolve, reject) => {
    try {
      const tx = db.transaction([STORE_TAFSIR, STORE_META], 'readwrite');
      const tStore = tx.objectStore(STORE_TAFSIR);
      for (const s of rawSurahs) {
        if (!Array.isArray(s.ayahs)) continue;
        for (const a of s.ayahs) {
          if (typeof a.text === 'string' && a.text.length > 0) {
            tStore.put({
              key: tafsirKey(s.number, a.numberInSurah),
              text: a.text,
            });
          }
        }
      }
      tx.objectStore(STORE_META).put({
        key: 'fullTafsirReady',
        value: true,
        savedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('idb'));
    } catch (err) {
      reject(err);
    }
  });

  return true;
}

