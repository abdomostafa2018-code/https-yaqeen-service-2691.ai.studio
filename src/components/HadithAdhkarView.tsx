import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Shield,
  HandHeart,
  Search,
  Check,
  Bookmark,
  RotateCcw,
  Palette,
  Download,
  Star,
  X,
  Loader2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { HadithSubTab } from '../types';
import {
  ADHKAR_AFTER_PRAYER,
  ADHKAR_EVENING,
  ADHKAR_MORNING,
  ADHKAR_SLEEP,
  ADHKAR_WAKEUP,
  HISN_CHAPTERS,
  type DhikrItem,
} from '../data/adhkarData';
import { COMPREHENSIVE_DUAS, HADITH_LIST, type DuaEntry, type HadithItem } from '../data/hadithDuasData';
import { ASMA_UL_HUSNA } from '../data/asmaUlHusna';
import { RUQYAH_GUIDELINES, RUQYAH_ITEMS, type RuqyahItem } from '../data/ruqyahData';
import { normalizeArabic, toArabicIndic } from '../data/quranData';
import { fetchSingleSurahFull, getSurahFromDb } from '../utils/quranDb';
import { saveCardAsImage } from '../utils/saveCardImage';

interface HadithAdhkarViewProps {
  activeTab: HadithSubTab;
  onChangeTab: (tab: HadithSubTab) => void;
  onOpenCardMaker: (text: string, source: string) => void;
  onOpenSurah?: (surahNumber: number) => void;
}

type AdhkarGroupId = 'morning' | 'evening' | 'after-prayer' | 'sleep' | 'wakeup';

const ADHKAR_GROUPS: { id: AdhkarGroupId; label: string; items: DhikrItem[] }[] = [
  { id: 'morning', label: 'أذكار الصباح', items: ADHKAR_MORNING },
  { id: 'evening', label: 'أذكار المساء', items: ADHKAR_EVENING },
  { id: 'after-prayer', label: 'بعد الصلاة', items: ADHKAR_AFTER_PRAYER },
  { id: 'sleep', label: 'أذكار النوم', items: ADHKAR_SLEEP },
  { id: 'wakeup', label: 'الاستيقاظ', items: ADHKAR_WAKEUP },
];

const DUA_CATEGORIES: Array<'الكل' | 'المفضلة' | DuaEntry['category']> = [
  'الكل',
  'المفضلة',
  'قرآنية',
  'نبوية',
  'تفريج الكرب',
  'الهم والحزن',
  'الرزق والعلم',
  'الوالدان والأهل',
  'الشفاء والمغفرة',
];

const TASBIH_PHRASES = [
  'سُبْحَانَ اللَّهِ',
  'الْحَمْدُ لِلَّهِ',
  'اللَّهُ أَكْبَرُ',
  'لَا إِلَهَ إِلَّا اللَّهُ',
  'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
  'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
  'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
];

export function HadithAdhkarView({
  activeTab,
  onChangeTab,
  onOpenCardMaker,
  onOpenSurah,
}: HadithAdhkarViewProps) {
  const effectiveTab: HadithSubTab = activeTab === 'adhkar' ? 'hisn' : activeTab;

  // Hadith state
  const [hadithFilter, setHadithFilter] = useState<'all' | 'bukhari' | 'muslim' | 'muttafaq' | 'saved'>('all');
  const [hadithSearch, setHadithSearch] = useState('');
  const [savedHadiths, setSavedHadiths] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('yaqeen_saved_hadiths') || '[]');
    } catch {
      return [];
    }
  });
  const [extraHadiths, setExtraHadiths] = useState<HadithItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('yaqeen_fetched_hadiths') || '[]');
    } catch {
      return [];
    }
  });
  const [lookupCol, setLookupCol] = useState<'bukhari' | 'muslim'>('bukhari');
  const [lookupNum, setLookupNum] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupMsg, setLookupMsg] = useState<string | null>(null);

  // Hisn state (index-first for all 132 chapters)
  const [hisnSearch, setHisnSearch] = useState('');
  const [hisnCat, setHisnCat] = useState('الكل');
  const [selectedHisnId, setSelectedHisnId] = useState<string | null>(null);

  // Adhkar interactive repeat counts (index-first view)
  const [adhkarGroup, setAdhkarGroup] = useState<AdhkarGroupId | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [tasbihIdx, setTasbihIdx] = useState(0);
  const [tasbihCount, setTasbihCount] = useState(0);

  // Duas state (index-first view)
  const [duaCat, setDuaCat] = useState<'الكل' | 'المفضلة' | DuaEntry['category'] | null>(null);
  const [duaSearch, setDuaSearch] = useState('');
  const [savedDuas, setSavedDuas] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('yaqeen_saved_duas') || '[]');
    } catch {
      return [];
    }
  });

  // Asma ul Husna search & selected state
  const [asmaSearch, setAsmaSearch] = useState('');
  const [activeAsmaNum, setActiveAsmaNum] = useState<number | null>(null);

  // Focused Ruqyah Ayah modal state (opens ONLY the intended ayah range, NOT the whole surah)
  const [ruqyahModalItem, setRuqyahModalItem] = useState<RuqyahItem | null>(null);
  const [ruqyahModalAyahs, setRuqyahModalAyahs] = useState<{ numberInSurah: number; text: string }[]>([]);
  const [ruqyahModalLoading, setRuqyahModalLoading] = useState(false);
  const [ruqyahModalError, setRuqyahModalError] = useState<string | null>(null);

  useEffect(() => {
    if (!ruqyahModalItem) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [ruqyahModalItem]);

  const openRuqyahAyahModal = async (item: RuqyahItem) => {
    if (!item.surahNumber) return;
    setRuqyahModalItem(item);
    setRuqyahModalError(null);

    // Display bundled verified Arabic verses immediately (works offline with zero delay)
    if (item.ayahs && item.ayahs.length > 0) {
      setRuqyahModalAyahs(item.ayahs);
      setRuqyahModalLoading(false);
      return;
    }

    setRuqyahModalAyahs([]);
    setRuqyahModalLoading(true);
    const from = item.ayahFrom ?? 1;
    const to = item.ayahTo ?? from;
    try {
      let surah = await getSurahFromDb(item.surahNumber);
      if (!surah || surah.isPartial || surah.ayahs.length < to) {
        surah = await fetchSingleSurahFull(item.surahNumber);
      }
      const selected = surah.ayahs
        .filter((a) => a.numberInSurah >= from && a.numberInSurah <= to)
        .map((a) => ({ numberInSurah: a.numberInSurah, text: a.text }));
      if (selected.length === 0) {
        setRuqyahModalError('تعذّر تحميل هذه الآيات الآن.');
      } else {
        setRuqyahModalAyahs(selected);
      }
    } catch {
      setRuqyahModalError('تعذّر تحميل الآيات حالياً (تحقق من الاتصال بالإنترنت أو افتح السورة).');
    } finally {
      setRuqyahModalLoading(false);
    }
  };

  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('yaqeen_saved_hadiths', JSON.stringify(savedHadiths));
      localStorage.setItem('yaqeen_saved_duas', JSON.stringify(savedDuas));
      localStorage.setItem('yaqeen_fetched_hadiths', JSON.stringify(extraHadiths));
    } catch {
      // ignore
    }
  }, [savedHadiths, savedDuas, extraHadiths]);

  const handleSaveImage = async (
    text: string,
    id: string,
    source?: string,
    title = 'يقين'
  ) => {
    const ok = await saveCardAsImage({
      title,
      text,
      source,
      filename: id,
    });
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const toggleSaveHadith = (id: string) => {
    setSavedHadiths((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSaveDua = (id: string) => {
    setSavedDuas((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // Optional online lookup for ANY Hadith number from Sahih Bukhari or Sahih Muslim
  const handleLookupHadith = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(lookupNum.trim());
    if (!num || num < 1 || num > 7600) {
      setLookupMsg('أدخل رقم حديث صحيح (مثال: 1 إلى 7563).');
      return;
    }

    const exists = [...extraHadiths, ...HADITH_LIST].some(
      (h) => h.collection === lookupCol && h.number === String(num)
    );
    if (exists) {
      setLookupMsg('هذا الحديث موجود بالفعل في القائمة أدناه.');
      return;
    }

    setLookupLoading(true);
    setLookupMsg(null);
    try {
      const edition = lookupCol === 'bukhari' ? 'ara-bukhari' : 'ara-muslim';
      const res = await fetch(
        `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${edition}/${num}.json`
      );
      if (!res.ok) throw new Error('notfound');
      const data = await res.json();
      const entry = data?.hadiths?.[0];
      if (!entry?.text) throw new Error('empty');

      const newItem: HadithItem = {
        id: `${lookupCol}-api-${num}`,
        collection: lookupCol,
        collectionLabel: lookupCol === 'bukhari' ? 'صحيح البخاري' : 'صحيح مسلم',
        number: String(num),
        book: data?.metadata?.section?.[String(entry?.reference?.book ?? '')] || 'كتاب من الصحيح',
        narrator: 'مُسند في الصحيح',
        text: entry.text.trim(),
        benefit: 'تم حفظ الحديث محلياً في جهازك للرجوع إليه دون إنترنت.',
      };
      setExtraHadiths((prev) => [newItem, ...prev]);
      setHadithFilter(lookupCol);
      setLookupNum('');
      setLookupMsg(`تم جلب وحفظ الحديث رقم ${num} بنجاح.`);
    } catch {
      setLookupMsg('تعذّر جلب الحديث الآن (تأكد من الاتصال بالإنترنت أو صحة رقم الحديث).');
    } finally {
      setLookupLoading(false);
    }
  };

  // Filtered lists
  const allHadiths = [...extraHadiths, ...HADITH_LIST];
  const filteredHadiths = allHadiths.filter((h) => {
    if (hadithFilter === 'saved' && !savedHadiths.includes(h.id)) return false;
    if (hadithFilter === 'bukhari' && h.collection !== 'bukhari' && h.collection !== 'muttafaq') return false;
    if (hadithFilter === 'muslim' && h.collection !== 'muslim' && h.collection !== 'muttafaq') return false;
    if (hadithFilter === 'muttafaq' && h.collection !== 'muttafaq') return false;
    if (hadithSearch.trim()) {
      const q = hadithSearch.trim();
      return h.text.includes(q) || h.book.includes(q) || h.narrator.includes(q) || h.number.includes(q);
    }
    return true;
  });

  const hisnCategories = ['الكل', ...Array.from(new Set(HISN_CHAPTERS.map((c) => c.category)))];
  const filteredHisn = HISN_CHAPTERS.filter((ch) => {
    if (hisnCat !== 'الكل' && ch.category !== hisnCat) return false;
    if (hisnSearch.trim()) {
      const q = hisnSearch.trim();
      return ch.title.includes(q) || ch.items.some((i) => i.text.includes(q));
    }
    return true;
  });

  const currentAdhkarGroup =
    ADHKAR_GROUPS.find((g) => g.id === adhkarGroup) ?? ADHKAR_GROUPS[0];
  const completedAdhkarCount = currentAdhkarGroup.items.filter(
    (item) => (counts[item.id] ?? 0) >= item.repeat
  ).length;

  const filteredDuas = COMPREHENSIVE_DUAS.filter((d) => {
    if (duaCat === 'المفضلة' && !savedDuas.includes(d.id)) return false;
    if (duaCat && duaCat !== 'الكل' && duaCat !== 'المفضلة' && d.category !== duaCat) return false;
    if (duaSearch.trim()) {
      const q = duaSearch.trim();
      return d.title.includes(q) || d.text.includes(q) || d.source.includes(q);
    }
    return true;
  });

  const normalizedAsmaQuery = normalizeArabic(asmaSearch.trim());
  const filteredAsma = ASMA_UL_HUSNA.filter((item) => {
    if (!normalizedAsmaQuery) return true;
    return (
      normalizeArabic(item.name).includes(normalizedAsmaQuery) ||
      normalizeArabic(item.meaning).includes(normalizedAsmaQuery) ||
      String(item.number) === asmaSearch.trim()
    );
  });

  const handleIncrementDhikr = (item: DhikrItem) => {
    setCounts((prev) => {
      const current = prev[item.id] ?? 0;
      if (current >= item.repeat) return prev;
      return { ...prev, [item.id]: current + 1 };
    });
  };

  const resetCurrentAdhkar = () => {
    setCounts((prev) => {
      const next = { ...prev };
      currentAdhkarGroup.items.forEach((item) => {
        delete next[item.id];
      });
      return next;
    });
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            الأحاديث وحصن المسلم والأدعية
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            مختارات صحيحة من البخاري ومسلم مع بحث برقم الحديث، حصن المسلم شاملاً الأذكار الكاملة بعدّاد، والأدعية الجامعة.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-[#EDE9E0] dark:bg-white/10 self-start sm:self-auto flex-wrap gap-0.5">
          {([
            { id: 'hadith', label: 'البخاري ومسلم', icon: BookOpen },
            { id: 'hisn', label: 'حصن المسلم', icon: Shield },
            { id: 'duas', label: 'الأدعية الكاملة', icon: HandHeart },
            { id: 'asma', label: 'أسماء الله الحسنى', icon: Star },
            { id: 'ruqyah', label: 'الرقية الشرعية', icon: Shield },
          ] as { id: HadithSubTab; label: string; icon: typeof BookOpen }[]).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (t.id === 'hisn') {
                    setSelectedHisnId(null);
                    setAdhkarGroup(null);
                  }
                  onChangeTab(t.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  effectiveTab === t.id
                    ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                    : 'text-[#575A55] dark:text-[#B4B9B3] hover:text-[#181A18] dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Sahih al-Bukhari & Sahih Muslim */}
      {effectiveTab === 'hadith' && (
        <div className="space-y-6">
          {/* Filters + Search + Online Exact Number Lookup */}
          <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  { id: 'all', label: 'الكل' },
                  { id: 'bukhari', label: 'صحيح البخاري' },
                  { id: 'muslim', label: 'صحيح مسلم' },
                  { id: 'muttafaq', label: 'متفق عليه' },
                  { id: 'saved', label: `المفضلة (${savedHadiths.length})` },
                ] as const).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setHadithFilter(f.id)}
                    className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap ${
                      hadithFilter === f.id
                        ? 'bg-[#14533C] text-white border-[#14533C]'
                        : 'border-[#181A18]/12 dark:border-white/12 text-[#4F534E] dark:text-[#B9BFBA] hover:bg-[#F4F1EA] dark:hover:bg-white/5'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-64">
                <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={hadithSearch}
                  onChange={(e) => setHadithSearch(e.target.value)}
                  placeholder="ابحث في الأحاديث..."
                  className="w-full pr-9 pl-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
                />
              </div>
            </div>

            {/* Online Exact Hadith Lookup */}
            <form
              onSubmit={handleLookupHadith}
              className="pt-4 border-t border-[#181A18]/8 dark:border-white/8 flex flex-wrap items-center gap-2.5 text-xs"
            >
              <span className="text-[#575A55] dark:text-[#B4B9B3] font-medium">
                جلب أي حديث برقمِه (يُحفظ دون إنترنت بعد التحميل):
              </span>
              <select
                value={lookupCol}
                onChange={(e) => setLookupCol(e.target.value as 'bukhari' | 'muslim')}
                className="px-2.5 py-1.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12"
              >
                <option value="bukhari">صحيح البخاري</option>
                <option value="muslim">صحيح مسلم</option>
              </select>
              <input
                type="number"
                min={1}
                max={7600}
                value={lookupNum}
                onChange={(e) => setLookupNum(e.target.value)}
                placeholder="رقم الحديث (مثلاً 255)"
                className="w-40 px-3 py-1.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 tabular-nums"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#14533C] text-white font-medium hover:bg-[#0f422f] disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lookupLoading ? 'جارٍ الجلب...' : 'تحميل الحديث'}</span>
              </button>
              {lookupMsg && (
                <span className="text-[#14533C] dark:text-[#66C7A3] font-medium">{lookupMsg}</span>
              )}
            </form>
          </div>

          {/* Hadith Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredHadiths.length === 0 ? (
              <div className="lg:col-span-2 text-center py-10 rounded-2xl border border-dashed border-[#181A18]/15 dark:border-white/15 text-sm text-[#6B6E68]">
                لا توجد أحاديث مطابقة لبحثك أو الفلتر المختار.
              </div>
            ) : (
              filteredHadiths.map((h) => {
                const isSaved = savedHadiths.includes(h.id);
                return (
                  <article
                    key={h.id}
                    className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-3 border-b border-[#181A18]/6 dark:border-white/6">
                        <span className="font-semibold text-[#14533C] dark:text-[#66C7A3]">
                          {h.collectionLabel} · حديث {h.number}
                        </span>
                        <span className="text-[#6B6E68] dark:text-[#9CA5A0]">{h.book}</span>
                      </div>

                      <p className="mt-3 text-xs text-[#9A7B3E] dark:text-[#E2C27A] font-medium">
                        عن {h.narrator}:
                      </p>

                      <p className="mt-2 font-editorial text-xl leading-[2] text-[#181A18] dark:text-[#F2EFE9]">
                        « {h.text} »
                      </p>

                      <p className="mt-3 text-xs text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
                        {h.benefit}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-[#181A18]/6 dark:border-white/6 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            void handleSaveImage(
                              `« ${h.text} »`,
                              h.id,
                              `${h.collectionLabel} · حديث ${h.number}`,
                              'حديث نبوي شريف'
                            )
                          }
                          className="inline-flex items-center gap-1 text-[#5E625D] dark:text-[#B4B9B3] hover:text-[#14533C] dark:hover:text-[#66C7A3]"
                        >
                          {copiedId === h.id ? <Check className="w-3.5 h-3.5 text-[#14533C]" /> : <Download className="w-3.5 h-3.5" />}
                          <span>{copiedId === h.id ? 'تم الحفظ' : 'حفظ كصورة'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenCardMaker(h.text, `${h.collectionLabel} · حديث ${h.number}`)}
                          className="inline-flex items-center gap-1 text-[#9A7B3E] dark:text-[#E2C27A] hover:underline"
                        >
                          <Palette className="w-3.5 h-3.5" />
                          <span>بطاقة</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleSaveHadith(h.id)}
                        className={`inline-flex items-center gap-1 ${
                          isSaved ? 'text-[#14533C] dark:text-[#66C7A3] font-semibold' : 'text-[#8E928C]'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                        <span>{isSaved ? 'محفوظ' : 'حفظ'}</span>
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 2. Hisn al-Muslim Complete 132 Chapters + Daily Adhkar Counters & Electronic Tasbih */}
      {effectiveTab === 'hisn' && (() => {
        if (adhkarGroup) {
          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fade-in">
              <div className="lg:col-span-8 space-y-5">
                {/* Back + Sub-tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAdhkarGroup(null);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-[#EDE9E0] dark:bg-white/10 text-[#14533C] dark:text-[#66C7A3] hover:opacity-90"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>رجوع إلى حصن المسلم</span>
                    </button>
                    <span className="text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      {currentAdhkarGroup.label} ({toArabicIndic(currentAdhkarGroup.items.length)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={resetCurrentAdhkar}
                    className="inline-flex items-center gap-1.5 text-xs text-[#5E625D] dark:text-[#A5AEA8] hover:text-[#14533C]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>إعادة تعيين ({completedAdhkarCount}/{currentAdhkarGroup.items.length})</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ADHKAR_GROUPS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setAdhkarGroup(g.id)}
                      className={`text-xs sm:text-sm font-medium px-3.5 py-2 rounded-lg border transition-colors whitespace-nowrap ${
                        adhkarGroup === g.id
                          ? 'bg-[#14533C] text-white border-[#14533C]'
                          : 'bg-white dark:bg-[#121A17] border-[#181A18]/12 dark:border-white/12 text-[#4F534E] dark:text-[#B9BFBA]'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>

                {/* Progress Bar */}
                <div className="h-1.5 rounded-full bg-[#EDE9E0] dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#14533C] dark:bg-[#66C7A3] transition-all duration-300"
                    style={{
                      width: `${Math.round((completedAdhkarCount / Math.max(1, currentAdhkarGroup.items.length)) * 100)}%`,
                    }}
                  />
                </div>

                {/* Interactive Dhikr Cards */}
                <div className="space-y-3.5">
                  {currentAdhkarGroup.items.map((item) => {
                    const current = counts[item.id] ?? 0;
                    const done = current >= item.repeat;
                    const pct = Math.min(100, Math.round((current / item.repeat) * 100));
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
                          done
                            ? 'bg-[#14533C]/8 border-[#14533C]/35 dark:bg-[#5DC69F]/10 dark:border-[#5DC69F]/35'
                            : 'bg-white dark:bg-[#121A17] border-[#181A18]/10 dark:border-white/10'
                        }`}
                      >
                        <p className="font-editorial text-xl sm:text-2xl leading-[2] text-[#181A18] dark:text-[#F2EFE9]">
                          {item.text}
                        </p>
                        {item.virtue && (
                          <p className="mt-2.5 text-xs text-[#14533C] dark:text-[#66C7A3]">
                            الفضل: {item.virtue}
                          </p>
                        )}

                        <div className="mt-4 pt-3 border-t border-[#181A18]/6 dark:border-white/6 flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">{item.source}</span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void handleSaveImage(
                                  item.text,
                                  item.id,
                                  `${currentAdhkarGroup.label} · ${item.source}`,
                                  'حصن المسلم · الأذكار اليومية'
                                )
                              }
                              className="p-2 rounded-lg border border-[#181A18]/10 dark:border-white/10 text-[#5E625D] dark:text-[#B4B9B3] hover:text-[#14533C]"
                              aria-label="حفظ الذكر كصورة"
                              title="حفظ كصورة بشعار يقين"
                            >
                              {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-[#14533C]" /> : <Download className="w-3.5 h-3.5" />}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleIncrementDhikr(item)}
                              disabled={done}
                              className={`relative overflow-hidden min-w-[112px] px-4 py-2 rounded-xl text-sm font-semibold tabular-nums transition-all ${
                                done
                                  ? 'bg-[#14533C] text-white cursor-default'
                                  : 'bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#14533C]/35 text-[#14533C] dark:text-[#66C7A3] hover:bg-[#14533C] hover:text-white active:scale-[0.98]'
                              }`}
                            >
                              {!done && pct > 0 && (
                                <span
                                  className="absolute inset-y-0 right-0 bg-[#14533C]/15 pointer-events-none"
                                  style={{ width: `${pct}%` }}
                                />
                              )}
                              <span className="relative">
                                {done ? 'اكتمل ✓' : `${current} / ${item.repeat}`}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sticky Electronic Tasbih Counter */}
              <aside className="lg:col-span-4 rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-6 text-center lg:sticky lg:top-24">
                <p className="text-xs font-medium text-[#8C6C2F] dark:text-[#E2C27A]">
                  المسبحة الإلكترونية
                </p>
                <select
                  value={tasbihIdx}
                  onChange={(e) => {
                    setTasbihIdx(Number(e.target.value));
                    setTasbihCount(0);
                  }}
                  className="mt-3 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#12100B] border border-[#C9B382]/40 text-sm text-center"
                >
                  {TASBIH_PHRASES.map((p, i) => (
                    <option key={p} value={i}>
                      {p}
                    </option>
                  ))}
                </select>

                <p className="mt-5 font-editorial text-2xl text-[#1E1A12] dark:text-[#F2EAD8]">
                  {TASBIH_PHRASES[tasbihIdx]}
                </p>

                <button
                  type="button"
                  onClick={() => setTasbihCount((c) => c + 1)}
                  className="my-6 mx-auto w-36 h-36 rounded-full bg-[#14533C] text-white shadow-md hover:bg-[#0f422f] active:scale-[0.97] transition-all flex flex-col items-center justify-center"
                >
                  <span className="text-4xl font-semibold tabular-nums">{tasbihCount}</span>
                  <span className="text-[11px] text-white/80 mt-1">اضغط للتسبيح</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTasbihCount(0)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#6B6E68] dark:text-[#B4B9B3] hover:text-[#14533C]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>تصفير العدّاد</span>
                </button>
              </aside>
            </div>
          );
        }

        const activeHisnIdx = selectedHisnId
          ? HISN_CHAPTERS.findIndex((c) => c.id === selectedHisnId)
          : -1;
        const activeChapter = activeHisnIdx >= 0 ? HISN_CHAPTERS[activeHisnIdx] : null;

        if (activeChapter) {
          const prevCh = activeHisnIdx > 0 ? HISN_CHAPTERS[activeHisnIdx - 1] : null;
          const nextCh =
            activeHisnIdx < HISN_CHAPTERS.length - 1 ? HISN_CHAPTERS[activeHisnIdx + 1] : null;

          return (
            <div className="space-y-5 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedHisnId(null);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 text-xs sm:text-sm font-medium text-[#14533C] dark:text-[#66C7A3] hover:bg-[#14533C]/10"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>رجوع لفهرس حصن المسلم</span>
                </button>
                <span className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] tabular-nums">
                  الباب {toArabicIndic(activeHisnIdx + 1)} من {toArabicIndic(HISN_CHAPTERS.length)}
                </span>
              </div>

              <section className="rounded-3xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8 space-y-5">
                <div className="pb-4 border-b border-[#181A18]/8 dark:border-white/8">
                  <span className="text-xs text-[#9A7B3E] dark:text-[#E2C27A] font-semibold">
                    {activeChapter.category} · باب رقم {toArabicIndic(activeHisnIdx + 1)}
                  </span>
                  <h2 className="mt-1 text-xl sm:text-2xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    {activeChapter.title}
                  </h2>
                </div>

                <div className="space-y-4">
                  {activeChapter.items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#FBF6EA] dark:bg-[#17150F] border border-[#C9B382]/35 p-5 sm:p-6"
                    >
                      <p className="font-editorial text-xl sm:text-2xl leading-[2.1] text-[#14533C] dark:text-[#9BE2C6]">
                        {item.text}
                      </p>
                      <div className="mt-4 pt-3 border-t border-[#C9B382]/25 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                        <span>
                          {item.source}
                          {item.repeat > 1 ? ` · يُكرر ${toArabicIndic(item.repeat)} مرات` : ''}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              void handleSaveImage(
                                item.text,
                                item.id,
                                `${activeChapter.title} · ${item.source}`,
                                'حصن المسلم'
                              )
                            }
                            className="inline-flex items-center gap-1 hover:text-[#14533C] dark:hover:text-[#66C7A3]"
                          >
                            {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-[#14533C]" /> : <Download className="w-3.5 h-3.5" />}
                            <span>{copiedId === item.id ? 'تم الحفظ' : 'حفظ كصورة'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenCardMaker(item.text, `${activeChapter.title} · ${item.source}`)}
                            className="inline-flex items-center gap-1 text-[#9A7B3E] dark:text-[#E2C27A] hover:underline"
                          >
                            <Palette className="w-3.5 h-3.5" />
                            <span>بطاقة</span>
                          </button>
                        </div>
                      </div>
                      {item.virtue && (
                        <p className="mt-2.5 text-xs text-[#14533C] dark:text-[#66C7A3]">
                          الفضل: {item.virtue}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              <div className="flex items-center justify-between gap-3">
                {prevCh ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedHisnId(prevCh.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 text-xs sm:text-sm font-medium hover:border-[#14533C]/45"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span className="truncate max-w-[160px]">{prevCh.title}</span>
                  </button>
                ) : (
                  <div />
                )}
                {nextCh ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedHisnId(nextCh.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14533C] text-white text-xs sm:text-sm font-medium hover:bg-[#0f422f]"
                  >
                    <span className="truncate max-w-[160px]">{nextCh.title}</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <div />
                )}
              </div>
            </div>
          );
        }

        return (
          <div className="space-y-8">
            {/* Embedded Complete Daily Adhkar with Interactive Counters + Tasbih */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      الأذكار اليومية الكاملة (الصباح والمساء والنوم وبعد الصلاة)
                    </h2>
                    <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                      اختر قسماً لفتح الأذكار بالعدّاد التفاعلي وشريط التقدم.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ADHKAR_GROUPS.map((g) => {
                    const doneInGroup = g.items.filter((it) => (counts[it.id] ?? 0) >= it.repeat).length;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setAdhkarGroup(g.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-right rounded-2xl bg-[#FBF6EA] dark:bg-[#17150F] border border-[#C9B382]/40 hover:border-[#14533C]/60 p-4 flex items-center justify-between gap-3 transition-all group"
                      >
                        <div className="space-y-1">
                          <h3 className="text-base font-semibold text-[#181A18] dark:text-[#F2EFE9] group-hover:text-[#14533C] dark:group-hover:text-[#66C7A3]">
                            {g.label}
                          </h3>
                          <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] tabular-nums">
                            {toArabicIndic(g.items.length)} ذكراً بعدّاد
                            {doneInGroup > 0 ? ` · أتممت ${toArabicIndic(doneInGroup)}` : ''}
                          </p>
                        </div>
                        <ChevronLeft className="w-5 h-5 text-[#8C6C2F] dark:text-[#E2C27A] shrink-0 group-hover:-translate-x-0.5 transition-transform" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <aside className="lg:col-span-4 rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-5 text-center">
                <p className="text-xs font-medium text-[#8C6C2F] dark:text-[#E2C27A]">
                  المسبحة الإلكترونية
                </p>
                <select
                  value={tasbihIdx}
                  onChange={(e) => {
                    setTasbihIdx(Number(e.target.value));
                    setTasbihCount(0);
                  }}
                  className="mt-2.5 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#12100B] border border-[#C9B382]/40 text-sm text-center"
                >
                  {TASBIH_PHRASES.map((p, i) => (
                    <option key={p} value={i}>
                      {p}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setTasbihCount((c) => c + 1)}
                  className="my-4 mx-auto w-28 h-28 rounded-full bg-[#14533C] text-white shadow-md hover:bg-[#0f422f] active:scale-[0.97] transition-all flex flex-col items-center justify-center"
                >
                  <span className="text-3xl font-semibold tabular-nums">{tasbihCount}</span>
                  <span className="text-[11px] text-white/80 mt-0.5">اضغط للتسبيح</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTasbihCount(0)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#6B6E68] dark:text-[#B4B9B3] hover:text-[#14533C]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>تصفير العدّاد</span>
                </button>
              </aside>
            </section>

            {/* Full 132 Chapters Index */}
            <section className="space-y-5 pt-6 border-t border-[#181A18]/10 dark:border-white/10">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    فهرس حصن المسلم الكامل ({toArabicIndic(HISN_CHAPTERS.length)} باباً)
                  </h2>
                  <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                    اضغط على أي باب لفتح أذكاره وأدعيته مباشرة في صفحة قراءة مريحة.
                  </p>
                </div>
                <div className="relative w-full md:w-64">
                  <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={hisnSearch}
                    onChange={(e) => setHisnSearch(e.target.value)}
                    placeholder="ابحث في أبواب حصن المسلم..."
                    className="w-full pr-9 pl-3 py-2 rounded-lg bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {hisnCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setHisnCat(cat)}
                    className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                      hisnCat === cat
                        ? 'bg-[#14533C] text-white border-[#14533C]'
                        : 'bg-white dark:bg-[#121A17] border-[#181A18]/12 dark:border-white/12 text-[#4F534E] dark:text-[#B9BFBA]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredHisn.map((chapter) => {
                  const realIdx = HISN_CHAPTERS.findIndex((c) => c.id === chapter.id);
                  return (
                    <button
                      key={chapter.id}
                      type="button"
                      onClick={() => {
                        setSelectedHisnId(chapter.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="group text-right rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/50 hover:shadow-md p-4 flex items-center justify-between gap-3 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums group-hover:bg-[#14533C] group-hover:text-white transition-colors">
                          {toArabicIndic(realIdx + 1)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9] line-clamp-1">
                            {chapter.title}
                          </p>
                          <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5 line-clamp-1">
                            {chapter.category} · {toArabicIndic(chapter.items.length)} ذكر
                          </p>
                        </div>
                      </div>
                      <ChevronLeft className="w-4 h-4 text-[#8E928C] group-hover:text-[#14533C] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        );
      })()}

      {/* 3. Complete Duas (Index-first cards -> Open chosen category) */}
      {effectiveTab === 'duas' && (
        <div className="space-y-6">
          {!duaCat && !duaSearch.trim() ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    فهرس الأدعية الجامعة ({toArabicIndic(COMPREHENSIVE_DUAS.length)} دعاءً)
                  </h2>
                  <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                    اختر الباب الذي تريده لقراءة أدعيته مباشرةً دون عناء التصفح الطويل.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={duaSearch}
                    onChange={(e) => setDuaSearch(e.target.value)}
                    placeholder="ابحث في جميع الأدعية..."
                    className="w-full pr-9 pl-3 py-2 rounded-lg bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {DUA_CATEGORIES.filter((c) => c !== 'الكل').map((cat) => {
                  const count =
                    cat === 'المفضلة'
                      ? savedDuas.length
                      : COMPREHENSIVE_DUAS.filter((d) => d.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDuaCat(cat)}
                      className="text-right rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/45 p-5 flex items-center justify-between gap-3 transition-colors group"
                    >
                      <div className="space-y-1">
                        <h3 className="text-base font-semibold text-[#181A18] dark:text-[#F2EFE9] group-hover:text-[#14533C] dark:group-hover:text-[#66C7A3]">
                          {cat}
                        </h3>
                        <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] tabular-nums">
                          {toArabicIndic(count)} دعاءً
                        </p>
                      </div>
                      <ChevronLeft className="w-5 h-5 text-[#8E928C] shrink-0 group-hover:-translate-x-0.5 transition-transform" />
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setDuaCat('الكل')}
                  className="text-right rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 hover:border-[#14533C]/45 p-5 flex items-center justify-between gap-3 transition-colors group"
                >
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-[#1E1A12] dark:text-[#F2EAD8]">
                      عرض كل الأدعية
                    </h3>
                    <p className="text-xs text-[#8C6C2F] dark:text-[#E2C27A] tabular-nums">
                      {toArabicIndic(COMPREHENSIVE_DUAS.length)} دعاءً كاملاً
                    </p>
                  </div>
                  <ChevronLeft className="w-5 h-5 text-[#9A7B3E] shrink-0 group-hover:-translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          ) : (
          <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDuaCat(null);
                  setDuaSearch('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-[#EDE9E0] dark:bg-white/10 text-[#14533C] dark:text-[#66C7A3]"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>فهرس الأدعية</span>
              </button>
              <span className="text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                {duaCat ?? 'نتائج البحث'} ({toArabicIndic(filteredDuas.length)})
              </span>
            </div>
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={duaSearch}
                onChange={(e) => setDuaSearch(e.target.value)}
                placeholder="ابحث في الأدعية..."
                className="w-full pr-9 pl-3 py-2 rounded-lg bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDuas.length === 0 ? (
              <div className="md:col-span-2 text-center py-10 rounded-2xl border border-dashed border-[#181A18]/15 dark:border-white/15 text-sm text-[#6B6E68]">
                لا توجد أدعية مطابقة لاختيارك.
              </div>
            ) : (
              filteredDuas.map((dua) => {
                const isSaved = savedDuas.includes(dua.id);
                return (
                  <article
                    key={dua.id}
                    className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#9A7B3E] dark:text-[#E2C27A]">
                          {dua.category}
                        </span>
                        <span className="text-[#6B6E68] dark:text-[#9CA5A0]">{dua.source}</span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                        {dua.title}
                      </h3>
                      <p className="mt-3 font-editorial text-xl sm:text-2xl leading-[2] text-[#14533C] dark:text-[#84D4B5]">
                        « {dua.text} »
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-[#181A18]/6 dark:border-white/6 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            void handleSaveImage(
                              `« ${dua.text} »`,
                              dua.id,
                              `${dua.title} · ${dua.source}`,
                              'دعاء مأثور'
                            )
                          }
                          className="inline-flex items-center gap-1 text-[#5E625D] dark:text-[#B4B9B3] hover:text-[#14533C]"
                        >
                          {copiedId === dua.id ? <Check className="w-3.5 h-3.5 text-[#14533C]" /> : <Download className="w-3.5 h-3.5" />}
                          <span>{copiedId === dua.id ? 'تم الحفظ' : 'حفظ كصورة'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenCardMaker(dua.text, `${dua.title} · ${dua.source}`)}
                          className="inline-flex items-center gap-1 text-[#9A7B3E] dark:text-[#E2C27A] hover:underline"
                        >
                          <Palette className="w-3.5 h-3.5" />
                          <span>بطاقة</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSaveDua(dua.id)}
                        className={`inline-flex items-center gap-1 ${
                          isSaved ? 'text-[#14533C] dark:text-[#66C7A3] font-semibold' : 'text-[#8E928C]'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                        <span>{isSaved ? 'محفوظ' : 'حفظ'}</span>
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
          </>
          )}
        </div>
      )}

      {/* 5. 99 Names of Allah (أسماء الله الحسنى): ALL names grouped together at top, ALL meanings organized separately at bottom */}
      {effectiveTab === 'asma' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#1E1A12] dark:text-[#F2EAD8]">
                أسماء الله الحسنى ({ASMA_UL_HUSNA.length} اسماً)
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5A503C] dark:text-[#DED3BA]">
                «وَلِلَّهِ الْأَسْمَاءُ الْحُسْنَىٰ فَادْعُوهُ بِهَا» — جُمعت الأسماء كلها معاً بالأعلى، ومعانيها مرتّبة ومنفصلة بالأسفل.
              </p>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={asmaSearch}
                onChange={(e) => setAsmaSearch(e.target.value)}
                placeholder="ابحث بالاسم أو المعنى أو الرقم..."
                className="w-full pr-9 pl-3 py-2 rounded-lg bg-white dark:bg-[#12100B] border border-[#C9B382]/40 text-sm text-[#181A18] dark:text-[#F2EFE9]"
              />
            </div>
          </div>

          {filteredAsma.length === 0 ? (
            <div className="text-center py-10 rounded-2xl border border-dashed border-[#181A18]/15 dark:border-white/15 text-sm text-[#6B6E68]">
              لا توجد نتائج مطابقة لبحثك.
            </div>
          ) : (
            <>
              {/* Top Section: ALL 99 Names Grouped Together */}
              <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#181A18]/8 dark:border-white/8">
                  <h3 className="text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    الأسماء التسعة والتسعون مجتمعةً
                  </h3>
                  <span className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                    اضغط على أي اسم للانتقال لمعناه بالأسفل
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5">
                  {filteredAsma.map((item) => {
                    const isActive = activeAsmaNum === item.number;
                    return (
                      <button
                        key={item.number}
                        type="button"
                        onClick={() => {
                          setActiveAsmaNum(item.number);
                          document
                            .getElementById(`asma-meaning-${item.number}`)
                            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        className={`rounded-xl border px-3 py-3 text-center transition-all flex flex-col items-center justify-center gap-1 ${
                          isActive
                            ? 'bg-[#14533C] text-white border-[#14533C] shadow-sm'
                            : 'bg-[#F8F6F1] dark:bg-[#0D1412] border-[#181A18]/8 dark:border-white/10 hover:border-[#14533C]/45'
                        }`}
                      >
                        <span
                          className={`text-[10px] font-semibold tabular-nums ${
                            isActive ? 'text-[#E2C27A]' : 'text-[#9A7B3E] dark:text-[#E2C27A]'
                          }`}
                        >
                          {toArabicIndic(item.number)}
                        </span>
                        <span
                          className={`font-editorial text-2xl font-bold leading-snug ${
                            isActive ? 'text-white' : 'text-[#14533C] dark:text-[#84D4B5]'
                          }`}
                        >
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Bottom Section: ALL Meanings Organized Separately in Aligned Bottom Rows */}
              <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 overflow-hidden">
                <div className="px-5 sm:px-6 py-4 bg-[#FBF6EA] dark:bg-[#181611] border-b border-[#C9B382]/35">
                  <h3 className="text-base font-semibold text-[#1E1A12] dark:text-[#F2EAD8]">
                    معاني أسماء الله الحسنى مرتّبةً
                  </h3>
                  <p className="text-xs text-[#5A503C] dark:text-[#CFC5B0] mt-0.5">
                    مرجع منظّم لأسماء الله ومعانيها بترتيب موحّد في صفوف متناسقة أسفل الصفحة.
                  </p>
                </div>

                <div className="divide-y divide-[#181A18]/8 dark:divide-white/8">
                  {filteredAsma.map((item) => {
                    const copyKey = `asma-${item.number}`;
                    const isActive = activeAsmaNum === item.number;
                    return (
                      <div
                        key={item.number}
                        id={`asma-meaning-${item.number}`}
                        className={`px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors ${
                          isActive ? 'bg-[#14533C]/8 dark:bg-[#1E5C46]/25' : ''
                        }`}
                      >
                        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                          <span className="w-7 h-7 rounded-lg bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                            {toArabicIndic(item.number)}
                          </span>
                          <span className="font-editorial text-xl font-bold text-[#14533C] dark:text-[#84D4B5] shrink-0 sm:w-28">
                            {item.name}
                          </span>
                          <p className="text-sm text-[#4F534E] dark:text-[#C5CBC6] leading-relaxed">
                            {item.meaning}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 text-xs self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() =>
                              void handleSaveImage(
                                `${item.name}\n\n${item.meaning}`,
                                copyKey,
                                `أسماء الله الحسنى · ${toArabicIndic(item.number)}`,
                                'أسماء الله الحسنى'
                              )
                            }
                            className="inline-flex items-center gap-1 text-[#5E625D] dark:text-[#B4B9B3] hover:text-[#14533C] dark:hover:text-[#66C7A3]"
                          >
                            {copiedId === copyKey ? <Check className="w-3.5 h-3.5 text-[#14533C]" /> : <Download className="w-3.5 h-3.5" />}
                            <span>{copiedId === copyKey ? 'تم الحفظ' : 'حفظ كصورة'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenCardMaker(`${item.name}\n${item.meaning}`, `أسماء الله الحسنى · ${item.number}`)}
                            className="inline-flex items-center gap-1 text-[#9A7B3E] dark:text-[#E2C27A] hover:underline"
                          >
                            <Palette className="w-3.5 h-3.5" />
                            <span>بطاقة</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* 6. Authentic Ruqyah (الرقية الشرعية) */}
      {effectiveTab === 'ruqyah' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-5 sm:p-6 space-y-3">
            <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F5EFE0]">
              آداب وضوابط الرقية الشرعية
            </h2>
            <ul className="space-y-1.5 text-sm text-[#4F4736] dark:text-[#DED4BE] list-disc pr-5 leading-relaxed">
              {RUQYAH_GUIDELINES.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {RUQYAH_ITEMS.map((item) => {
              const cur = counts[item.id] ?? 0;
              const done = cur >= item.repeat;
              const copyKey = `rq-${item.id}`;
              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between transition-colors ${
                    done
                      ? 'bg-[#14533C]/6 dark:bg-[#162720] border-[#14533C]/35 dark:border-[#5DC69F]/40'
                      : 'bg-white dark:bg-[#121A17] border-[#181A18]/10 dark:border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          item.category === 'قرآنية'
                            ? 'text-[#14533C] dark:text-[#66C7A3]'
                            : 'text-[#9A7B3E] dark:text-[#E2C27A]'
                        }`}
                      >
                        رقية {item.category} · {item.source}
                      </span>
                      <span className="text-[#6B6E68] dark:text-[#9CA5A0] tabular-nums">
                        {toArabicIndic(item.repeat)} {item.repeat === 1 ? 'مرة' : 'مرات'}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      {item.title}
                    </h3>
                    <p
                      className={`mt-2.5 leading-relaxed ${
                        item.category === 'نبوية'
                          ? 'font-editorial text-xl text-[#181A18] dark:text-[#F5EFE0]'
                          : 'text-sm text-[#3F433E] dark:text-[#D1D6D0]'
                      }`}
                    >
                      {item.text}
                    </p>
                    <p className="mt-2 text-xs text-[#6B6E68] dark:text-[#9CA5A0] leading-relaxed">
                      {item.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#181A18]/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setCounts((prev) => ({
                            ...prev,
                            [item.id]: Math.min(item.repeat, (prev[item.id] ?? 0) + 1),
                          }))
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors tabular-nums ${
                          done
                            ? 'bg-[#14533C] text-white'
                            : 'bg-[#F4F1EA] dark:bg-white/10 hover:bg-[#14533C]/15 hover:text-[#14533C]'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                        <span>
                          {done ? 'اكتملت' : `قراءة (${toArabicIndic(cur)} / ${toArabicIndic(item.repeat)})`}
                        </span>
                      </button>

                      {cur > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCounts((prev) => {
                              const next = { ...prev };
                              delete next[item.id];
                              return next;
                            })
                          }
                          className="text-[#6B6E68] hover:text-[#14533C]"
                          aria-label="إعادة العداد"
                          title="إعادة العداد"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {item.surahNumber && (
                        <button
                          type="button"
                          onClick={() => void openRuqyahAyahModal(item)}
                          className="inline-flex items-center gap-1 font-semibold text-[#14533C] dark:text-[#66C7A3] hover:underline"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>عرض {item.ayahRangeLabel ?? 'الآية المقصودة'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void handleSaveImage(
                            item.text,
                            copyKey,
                            `الرقية الشرعية · ${item.source}`,
                            item.title
                          )
                        }
                        className="inline-flex items-center gap-1 text-[#5E625D] dark:text-[#B4B9B3] hover:text-[#14533C]"
                      >
                        {copiedId === copyKey ? <Check className="w-3.5 h-3.5 text-[#14533C]" /> : <Download className="w-3.5 h-3.5" />}
                        <span>{copiedId === copyKey ? 'تم الحفظ' : 'حفظ كصورة'}</span>
                      </button>
                      {item.category === 'نبوية' && (
                        <button
                          type="button"
                          onClick={() => onOpenCardMaker(item.text, `الرقية الشرعية · ${item.source}`)}
                          className="inline-flex items-center gap-1 text-[#9A7B3E] dark:text-[#E2C27A] hover:underline"
                        >
                          <Palette className="w-3.5 h-3.5" />
                          <span>بطاقة</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Focused Ruqyah Ayah Modal — opens immediately fullscreen via Portal right in front of the user */}
          {ruqyahModalItem &&
            createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-label={ruqyahModalItem.title}
                className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
              >
                <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 p-6 sm:p-7 space-y-5 shadow-2xl">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#181A18]/8 dark:border-white/8">
                  <div>
                    <p className="text-xs font-medium text-[#9A7B3E] dark:text-[#E2C27A]">
                      الآيات المقصودة فقط · {ruqyahModalItem.source}
                    </p>
                    <h3 className="mt-1 text-lg sm:text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      {ruqyahModalItem.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRuqyahModalItem(null)}
                    className="w-9 h-9 rounded-lg hover:bg-[#F3F0EA] dark:hover:bg-white/10 flex items-center justify-center shrink-0"
                    aria-label="إغلاق"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {ruqyahModalLoading ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-3 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
                    <Loader2 className="w-6 h-6 animate-spin text-[#14533C] dark:text-[#66C7A3]" />
                    <span>جاري تحميل الآيات المقصودة...</span>
                  </div>
                ) : ruqyahModalError ? (
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300/60 p-4 text-sm text-amber-900 dark:text-amber-200">
                    {ruqyahModalError}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#17150F] border border-[#C9B382]/40 p-5 sm:p-6">
                    <p className="font-quran text-2xl sm:text-[26px] leading-[2.3] text-[#14533C] dark:text-[#9BE2C6] text-justify">
                      {ruqyahModalAyahs.map((a) => (
                        <span key={a.numberInSurah}>
                          {a.text}{' '}
                          <span className="text-lg text-[#9A7B3E] dark:text-[#E2C27A]">
                            ﴿{toArabicIndic(a.numberInSurah)}﴾{' '}
                          </span>
                        </span>
                      ))}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-2">
                    {ruqyahModalAyahs.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleSaveImage(
                            ruqyahModalAyahs
                              .map((a) => `${a.text} ﴿${toArabicIndic(a.numberInSurah)}﴾`)
                              .join(' '),
                            'rq-modal-copy',
                            ruqyahModalItem.source,
                            ruqyahModalItem.title
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f]"
                      >
                        {copiedId === 'rq-modal-copy' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === 'rq-modal-copy' ? 'تم حفظ الصورة' : 'حفظ كصورة'}</span>
                      </button>
                    )}
                    {ruqyahModalItem.surahNumber && onOpenSurah && (
                      <button
                        type="button"
                        onClick={() => {
                          const s = ruqyahModalItem.surahNumber!;
                          setRuqyahModalItem(null);
                          onOpenSurah(s);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#181A18]/15 dark:border-white/15 text-xs font-medium hover:bg-[#F3F0EA] dark:hover:bg-white/10"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>فتح السورة كاملة</span>
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setRuqyahModalItem(null)}
                    className="px-4 py-2 rounded-xl border border-[#181A18]/15 dark:border-white/15 text-xs font-medium"
                  >
                    إغلاق
                  </button>
                </div>
                </div>
              </div>,
              document.body
            )}
        </div>
      )}
    </div>
  );
}
