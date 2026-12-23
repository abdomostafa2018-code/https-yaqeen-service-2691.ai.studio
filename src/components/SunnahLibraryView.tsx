import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  Download,
  Library,
  Loader2,
  Search,
} from 'lucide-react';
import { saveCardAsImage } from '../utils/saveCardImage';
import {
  AHMAD_DARIMI_SAMPLES,
  SUNNAH_COLLECTIONS,
  SUNNAH_TOTALS,
  type SunnahCollectionMeta,
} from '../data/sunnahBooksData';
import { toArabicIndic } from '../data/quranData';
import { translateSunnahSectionToArabic } from '../data/sunnahSectionAr';

interface LoadedHadithEntry {
  hadithnumber: number;
  text: string;
  reference?: { book?: number; hadith?: number };
}

interface LoadedSectionMeta {
  number: string;
  title: string;
}

const API_BASE = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1';
const INFO_CACHE_KEY = 'yaqeen_sunnah_info_v1';

export function SunnahLibraryView() {
  const [selectedCollection, setSelectedCollection] = useState<SunnahCollectionMeta | null>(null);
  const [selectedBook, setSelectedBook] = useState<LoadedSectionMeta | null>(null);
  const [sectionsMap, setSectionsMap] = useState<Record<string, LoadedSectionMeta[]>>({});
  const [sectionsLoading, setSectionsLoading] = useState(false);

  const [hadiths, setHadiths] = useState<LoadedHadithEntry[]>([]);
  const [hadithsLoading, setHadithsLoading] = useState(false);
  const [hadithsError, setHadithsError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(40);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedBook) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selectedBook]);

  // Load full chapter index from verified open Hadith API (with local cache fallback)
  useEffect(() => {
    if (!selectedCollection?.apiEdition) return;
    const colId = selectedCollection.id;
    if (sectionsMap[colId]?.length) return;

    let cancelled = false;
    setSectionsLoading(true);

    const loadSections = async () => {
      try {
        let infoData: Record<string, { metadata?: { sections?: Record<string, string> } }> | null = null;
        try {
          const cached = localStorage.getItem(INFO_CACHE_KEY);
          if (cached) infoData = JSON.parse(cached);
        } catch {
          // ignore
        }

        if (!infoData) {
          const res = await fetch(`${API_BASE}/info.json`);
          if (!res.ok) throw new Error('info_failed');
          infoData = (await res.json()) as Record<string, { metadata?: { sections?: Record<string, string> } }>;
          try {
            localStorage.setItem(INFO_CACHE_KEY, JSON.stringify(infoData));
          } catch {
            // ignore quota
          }
        }

        const apiSec = infoData?.[colId]?.metadata?.sections ?? {};
        const curatedMap = new Map(
          selectedCollection.curatedChapters.map((c) => [c.number, c.title])
        );
        const parsed: LoadedSectionMeta[] = Object.entries(apiSec)
          .filter(([num, title]) => Number(num) > 0 && typeof title === 'string' && title.trim().length > 0)
          .sort((a, b) => Number(a[0]) - Number(b[0]))
          .map(([number, title]) => ({
            number,
            title: curatedMap.get(number) ?? translateSunnahSectionToArabic(title.trim(), Number(number)),
          }));

        if (!cancelled && parsed.length > 0) {
          setSectionsMap((prev) => ({ ...prev, [colId]: parsed }));
        }
      } catch {
        // Fallback silently to curatedChapters inside metadata
      } finally {
        if (!cancelled) setSectionsLoading(false);
      }
    };

    void loadSections();
    return () => {
      cancelled = true;
    };
  }, [selectedCollection, sectionsMap]);

  // Fetch hadiths for the chosen book/chapter
  const openBook = async (col: SunnahCollectionMeta, book: LoadedSectionMeta) => {
    setSelectedBook(book);
    setSearchQuery('');
    setVisibleLimit(40);
    setHadithsError(null);

    if (col.id === 'ahmad' || col.id === 'darimi') {
      const sampleList = AHMAD_DARIMI_SAMPLES[col.id][book.number] ?? [];
      setHadiths(
        sampleList.map((s) => ({
          hadithnumber: Number(s.number),
          text: `${s.narrator}: ${s.text}`,
        }))
      );
      setHadithsLoading(false);
      return;
    }

    if (!col.apiEdition) return;

    const cacheKey = `yaqeen_sunnah_sec_${col.id}_${book.number}`;
    setHadiths([]);
    setHadithsLoading(true);
    try {
      const cached = localStorage.getItem(cacheKey) ?? sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as LoadedHadithEntry[];
        setHadiths(parsed);
        setHadithsLoading(false);
        return;
      }
      const res = await fetch(`${API_BASE}/editions/${col.apiEdition}/sections/${book.number}.json`);
      if (!res.ok) throw new Error('fetch_failed');
      const data = (await res.json()) as { hadiths?: LoadedHadithEntry[] };
      const list = (data.hadiths ?? []).filter((h) => h.text && h.text.trim().length > 0);
      setHadiths(list);
      try {
        localStorage.setItem(cacheKey, JSON.stringify(list));
      } catch {
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify(list));
        } catch {
          // ignore quota
        }
      }
    } catch {
      setHadithsError('تعذّر تحميل أحاديث هذا الكتاب الآن — تحقق من اتصال الإنترنت وأعد المحاولة.');
    } finally {
      setHadithsLoading(false);
    }
  };

  const activeSections: LoadedSectionMeta[] = useMemo(() => {
    if (!selectedCollection) return [];
    const fetched = sectionsMap[selectedCollection.id];
    if (fetched && fetched.length > 0) return fetched;
    return selectedCollection.curatedChapters.map((c) => ({ number: c.number, title: c.title }));
  }, [selectedCollection, sectionsMap]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return activeSections;
    return activeSections.filter(
      (s) => s.title.includes(q) || s.number === q || toArabicIndic(Number(s.number)) === q
    );
  }, [activeSections, searchQuery]);

  const filteredHadiths = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return hadiths;
    return hadiths.filter((h) => h.text.includes(q) || String(h.hadithnumber) === q);
  }, [hadiths, searchQuery]);

  const handleCopy = async (text: string, key: string) => {
    const ok = await saveCardAsImage({
      title: 'كتب السنن النبوية',
      text,
      filename: `sunnah-${key}`,
    });
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    }
  };

  // Level 3: Fullscreen Portal Reader for a specific Book / Chapter (shows immediately with zero scrolling!)
  if (selectedCollection && selectedBook) {
    const isPartialCollection = selectedCollection.id === 'ahmad' || selectedCollection.id === 'darimi';
    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label={selectedBook.title}
        className="fixed inset-0 z-[100] bg-[#FAF9F6] dark:bg-[#0D1412] overflow-y-auto"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
        <div className="sticky top-0 z-10 bg-[#FAF9F6]/95 dark:bg-[#0D1412]/95 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 py-3 border-b border-[#181A18]/10 dark:border-white/10">
          <div>
            <button
              type="button"
              onClick={() => {
                setSelectedBook(null);
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-xs font-semibold text-[#14533C] dark:text-[#66C7A3] hover:bg-[#14533C]/20 mb-2 transition-colors"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>رجوع إلى فهرس {selectedCollection.name}</span>
            </button>
            <h1 className="text-xl sm:text-2xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              {selectedBook.title}
            </h1>
            <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
              {selectedCollection.name} · {selectedCollection.imamName}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث داخل أحاديث الكتاب..."
              className="w-full pr-9 pl-3 py-2 rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 text-xs sm:text-sm"
            />
          </div>
        </div>

        {isPartialCollection && (
          <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#1A160E] border border-[#C9B382]/45 px-4 py-3 text-xs text-[#5A503C] dark:text-[#E2CFA3] leading-relaxed">
            يُعرض هنا مختارات صحيحة موثّقة من هذا الباب في {selectedCollection.name} لعدم توفر النص الرقمي الكامل للكتابين في الخادم المفتوح حالياً، ويمكنك تصفح النص الكامل لجميع الكتب السبعة الأخرى (البخاري، مسلم، أبي داوود، الترمذي، النسائي، ابن ماجه، موطأ مالك).
          </div>
        )}

        {hadithsLoading ? (
          <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-10 text-center flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3] animate-spin" />
            <p className="text-sm text-[#5E625D] dark:text-[#A5AEA8]">جارٍ تحميل أحاديث الكتاب...</p>
          </div>
        ) : hadithsError ? (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-300/60 p-6 text-center space-y-3">
            <p className="text-sm text-amber-800 dark:text-amber-200">{hadithsError}</p>
            <button
              type="button"
              onClick={() => void openBook(selectedCollection, selectedBook)}
              className="px-4 py-2 rounded-xl bg-[#14533C] text-white text-xs font-semibold"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : filteredHadiths.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#181A18]/15 dark:border-white/15 p-8 text-center text-sm text-[#6B6E68]">
            لا توجد أحاديث مطابقة للبحث في هذا الكتاب.
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredHadiths.slice(0, visibleLimit).map((h, idx) => {
              const key = `${selectedCollection.id}-${h.hadithnumber}-${idx}`;
              return (
                <article
                  key={key}
                  className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 sm:p-6 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#181A18]/6 dark:border-white/6 text-xs">
                    <span className="font-semibold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
                      حديث رقم {toArabicIndic(h.hadithnumber)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          `${h.text}\n(${selectedCollection.name} · ${selectedBook.title} · حديث ${h.hadithnumber})`,
                          key
                        )
                      }
                      className="inline-flex items-center gap-1 text-[#5E625D] dark:text-[#B4B9B3] hover:text-[#14533C]"
                    >
                      {copiedKey === key ? <Check className="w-3.5 h-3.5 text-[#14533C]" /> : <Download className="w-3.5 h-3.5" />}
                      <span>{copiedKey === key ? 'تم الحفظ' : 'حفظ كصورة'}</span>
                    </button>
                  </div>
                  <p className="font-editorial text-xl sm:text-[22px] leading-[2.05] text-[#181A18] dark:text-[#F2EFE9]">
                    {h.text}
                  </p>
                </article>
              );
            })}

            {filteredHadiths.length > visibleLimit && (
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((n) => n + 40)}
                  className="px-6 py-2.5 rounded-xl bg-[#14533C] text-white text-xs sm:text-sm font-semibold hover:bg-[#0f422f]"
                >
                  عرض المزيد من الأحاديث ({toArabicIndic(filteredHadiths.length - visibleLimit)} متبقٍ)
                </button>
              </div>
            )}
          </div>
        )}
        </div>
      </div>,
      document.body
    );
  }

  // Level 2: Chapter / Book Index of Selected Imam Collection
  if (selectedCollection) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10 space-y-3">
          <button
            type="button"
            onClick={() => {
              setSelectedCollection(null);
              setSearchQuery('');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14533C] dark:text-[#66C7A3] hover:underline"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>رجوع إلى مكتبة كتب السنن التسعة</span>
          </button>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">
                {selectedCollection.imamName} · {selectedCollection.deathHijri}
              </p>
              <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] mt-1">
                {selectedCollection.name}
              </h1>
              <p className="text-sm text-[#5E625D] dark:text-[#A5AEA8] mt-1 max-w-2xl leading-relaxed">
                {selectedCollection.description}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0 text-xs">
              <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/10 dark:border-white/10 px-4 py-2.5 text-center">
                <p className="text-[#6B6E68] dark:text-[#9CA5A0]">عدد الكتب</p>
                <p className="text-lg font-bold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
                  {toArabicIndic(selectedCollection.booksCount)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/10 dark:border-white/10 px-4 py-2.5 text-center">
                <p className="text-[#6B6E68] dark:text-[#9CA5A0]">عدد الأحاديث</p>
                <p className="text-lg font-bold text-[#9A7B3E] dark:text-[#E2C27A] tabular-nums">
                  {toArabicIndic(selectedCollection.hadithsCount)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            فهرس الكتب والأبواب ({toArabicIndic(activeSections.length)})
            {sectionsLoading && <Loader2 className="inline w-4 h-4 mr-2 animate-spin text-[#14533C]" />}
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم الكتاب أو رقمه..."
              className="w-full pr-9 pl-3 py-2 rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 text-xs sm:text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSections.map((sec) => {
            const curatedNote = selectedCollection.curatedChapters.find((c) => c.number === sec.number)?.summary;
            return (
              <button
                key={sec.number}
                type="button"
                onClick={() => void openBook(selectedCollection, sec)}
                className="text-right rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/45 p-4 flex items-start justify-between gap-3 transition-colors group"
              >
                <div className="space-y-1 min-w-0">
                  <span className="inline-block text-[11px] font-semibold text-[#9A7B3E] dark:text-[#E2C27A] tabular-nums">
                    كتاب {toArabicIndic(Number(sec.number))}
                  </span>
                  <h3 className="text-sm sm:text-base font-semibold text-[#181A18] dark:text-[#F2EFE9] group-hover:text-[#14533C] dark:group-hover:text-[#66C7A3] transition-colors">
                    {sec.title}
                  </h3>
                  {curatedNote && (
                    <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] line-clamp-2">{curatedNote}</p>
                  )}
                </div>
                <ChevronLeft className="w-4 h-4 text-[#8E928C] shrink-0 mt-1 group-hover:-translate-x-0.5 transition-transform" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Level 1: Overview Summary Table + All 9 Sunnah Collections Grid
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[#D4B46E] text-[#111A16] mb-2">
          NEW جديد
        </span>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] flex items-center gap-2.5">
          <Library className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
          <span>كتب السنن النبوية (الأمهات التسع)</span>
        </h1>
        <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
          اختر أي إمام لتصفّح فهرس كتبه وأبوابه وقراءة الأحاديث النبوية الشريفة مباشرةً.
        </p>
      </div>

      {/* Top Summary Table (أصول الكتب · عدد الكتب والأبواب · عدد الأحاديث) */}
      <section className="rounded-2xl bg-gradient-to-l from-[#0E3B2B] via-[#14533C] to-[#1A4E3C] text-white border border-[#E2C27A]/35 overflow-hidden">
        <div className="px-5 py-3 border-b border-white/15 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#E2C27A]">ملخّص دواوين السنة النبوية التسعة</h2>
          <span className="text-[11px] text-white/75">إحصائيات الأمهات المعتمدة</span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-white/15 text-center">
          <div className="p-4 sm:p-5">
            <p className="text-[11px] sm:text-xs text-white/80">عدد أصول الكتب</p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold tabular-nums text-[#E2C27A]">
              {toArabicIndic(SUNNAH_TOTALS.collectionsCount)}
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-[11px] sm:text-xs text-white/80">إجمالي الكتب والأبواب</p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold tabular-nums text-white">
              {toArabicIndic(SUNNAH_TOTALS.totalBooksCount)}
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-[11px] sm:text-xs text-white/80">إجمالي الأحاديث</p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold tabular-nums text-[#9DE4C7]">
              {toArabicIndic(SUNNAH_TOTALS.totalHadithsCount)}
            </p>
          </div>
        </div>
      </section>

      {/* Responsive Table View of All 9 Imams & Their Books */}
      <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 overflow-x-auto">
        <table className="w-full text-right text-xs sm:text-sm min-w-[600px]">
          <thead className="bg-[#F8F6F1] dark:bg-[#0D1412] text-[#575A55] dark:text-[#B4B9B3] border-b border-[#181A18]/10 dark:border-white/10">
            <tr>
              <th className="py-3 px-4 font-semibold">الكتاب</th>
              <th className="py-3 px-4 font-semibold">الإمام المصنّف</th>
              <th className="py-3 px-4 font-semibold text-center">عدد الكتب والأبواب</th>
              <th className="py-3 px-4 font-semibold text-center">عدد الأحاديث</th>
              <th className="py-3 px-4 font-semibold text-center">فتح الفهرس</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#181A18]/8 dark:divide-white/8">
            {SUNNAH_COLLECTIONS.map((col) => (
              <tr
                key={col.id}
                onClick={() => {
                  setSelectedCollection(col);
                  setSearchQuery('');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                className="hover:bg-[#F8F6F1]/80 dark:hover:bg-white/5 cursor-pointer transition-colors"
              >
                <td className="py-3.5 px-4 font-semibold text-[#14533C] dark:text-[#66C7A3]">
                  {col.name}
                </td>
                <td className="py-3.5 px-4 text-[#4F534E] dark:text-[#C5CBC6]">
                  {col.imamName}
                </td>
                <td className="py-3.5 px-4 text-center tabular-nums font-medium text-[#181A18] dark:text-[#F2EFE9]">
                  {toArabicIndic(col.booksCount)}
                </td>
                <td className="py-3.5 px-4 text-center tabular-nums font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">
                  {toArabicIndic(col.hadithsCount)}
                </td>
                <td className="py-3.5 px-4 text-center">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#14533C] dark:text-[#66C7A3]">
                    <span>قراءة</span>
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Cards Grid for Easy Mobile Browsing */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SUNNAH_COLLECTIONS.map((col) => (
          <button
            key={col.id}
            type="button"
            onClick={() => {
              setSelectedCollection(col);
              setSearchQuery('');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            className="text-right rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/45 p-5 flex flex-col justify-between gap-4 transition-colors group"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="w-10 h-10 rounded-xl bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium text-[#9A7B3E] dark:text-[#E2C27A]">
                  {col.deathHijri}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9] group-hover:text-[#14533C] dark:group-hover:text-[#66C7A3] transition-colors">
                {col.name}
              </h3>
              <p className="text-xs font-medium text-[#575A55] dark:text-[#B4B9B3]">{col.imamName}</p>
              <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] leading-relaxed line-clamp-2">
                {col.description}
              </p>
            </div>

            <div className="pt-3 border-t border-[#181A18]/8 dark:border-white/8 flex items-center justify-between text-xs">
              <span className="text-[#4F534E] dark:text-[#C5CBC6] tabular-nums">
                {toArabicIndic(col.booksCount)} كتاباً · {toArabicIndic(col.hadithsCount)} حديثاً
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#14533C] dark:text-[#66C7A3]">
                <span>فهرس الكتب</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
