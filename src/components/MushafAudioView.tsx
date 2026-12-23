import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Play,
  Pause,
  Minus,
  Plus,
  Headphones,
  BookOpen,
  Check,
  Download,
  Palette,
  Volume2,
  Repeat,
  Search,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
  Bookmark,
  EyeOff,
  Eye,
  BookText,
  X,
  CalendarCheck,
  ArrowRight,
} from 'lucide-react';
import type { AudioTrackState, QuranAyah, QuranSurah, ReciterInfo } from '../types';
import {
  OFFLINE_SURAHS,
  SURAH_AUDIO_LIST,
  buildSurahAudioUrl,
  normalizeArabic,
  resolveRealSurahNumber,
  toArabicIndic,
} from '../data/quranData';
import { saveCardAsImage } from '../utils/saveCardImage';
import {
  JUZ_LIST,
  fetchAndCacheFullQuran,
  fetchAndCacheFullTafsir,
  fetchPageFull,
  fetchSingleSurahFull,
  getSurahFromDb,
  getTafsirFromDb,
  isFullQuranCached,
  isFullTafsirCached,
  saveTafsirToDb,
  type MushafPageGroup,
} from '../utils/quranDb';
import { KhatmahPlannerPanel } from './KhatmahPlannerPanel';

interface MushafAudioViewProps {
  reciters: ReciterInfo[];
  selectedReciter: ReciterInfo;
  onSelectReciter: (reciter: ReciterInfo) => void;
  recitersLoading: boolean;
  recitersError: string | null;
  onRefreshReciters: () => void;
  currentTrack: AudioTrackState | null;
  isAudioPlaying: boolean;
  repeatAyah: boolean;
  onToggleRepeatAyah: () => void;
  onPlayTrack: (reciter: ReciterInfo, surahNumber: number, surahName: string) => void;
  onPlayAyahQueue: (
    reciter: ReciterInfo,
    surahNumber: number,
    surahName: string,
    ayahs: QuranAyah[],
    startIndex: number
  ) => void;
  onTogglePlay: () => void;
  onOpenCardMaker: (
    text: string,
    source: string,
    meta?: { surahNumber: number; ayahNumbers: number[] }
  ) => void;
  initialSurahNumber?: number;
}

type PaperTheme = 'parchment' | 'ivory' | 'night';
type ReciterFilter = 'all' | 'ayah' | 'mujawwad' | 'murattal';
type SidebarMode = 'surahs' | 'juz' | 'pages' | 'shortcuts';
type ReadingMode = 'surah' | 'page';

export function MushafAudioView({
  reciters,
  selectedReciter,
  onSelectReciter,
  recitersLoading,
  recitersError,
  onRefreshReciters,
  currentTrack,
  isAudioPlaying,
  repeatAyah,
  onToggleRepeatAyah,
  onPlayTrack,
  onPlayAyahQueue,
  onTogglePlay,
  onOpenCardMaker,
  initialSurahNumber,
}: MushafAudioViewProps) {
  const [subTab, setSubTab] = useState<'mushaf' | 'khatmah' | 'audio'>('mushaf');
  // Dedicated index view vs full-page reader view
  const [mushafView, setMushafView] = useState<'index' | 'reader'>(
    initialSurahNumber ? 'reader' : 'index'
  );
  const [readingMode, setReadingMode] = useState<ReadingMode>('surah');
  const [selectedSurahNum, setSelectedSurahNum] = useState<number>(initialSurahNumber ?? 1);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('surahs');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [fontSize, setFontSize] = useState<number>(30);
  const [paperTheme, setPaperTheme] = useState<PaperTheme>('parchment');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingScrollAyah, setPendingScrollAyah] = useState<number | null>(null);
  const [selectedAyahInfo, setSelectedAyahInfo] = useState<{
    surahNumber: number;
    surahName: string;
    ayahNumber: number;
    ayahText: string;
  } | null>(null);

  // Standout features: Auto-saved Bookmark (Surah + exact Ayah), Hifz Blur Mode, and Tafsir on click
  const [bookmark, setBookmark] = useState<{
    mode: ReadingMode;
    surahNumber: number;
    surahName?: string;
    ayahNumber?: number;
    page: number;
    label: string;
    savedAt?: number;
  } | null>(() => {
    try {
      const raw = localStorage.getItem('yaqeen_mushaf_bookmark');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [hifzMode, setHifzMode] = useState(false);
  const [revealedAyahKeys, setRevealedAyahKeys] = useState<Record<string, boolean>>({});
  const [tafsirOpen, setTafsirOpen] = useState(false);
  const [tafsirTarget, setTafsirTarget] = useState<{
    surahNumber: number;
    surahName: string;
    ayahNumber: number;
    ayahText: string;
  } | null>(null);
  const [tafsirText, setTafsirText] = useState<string | null>(null);
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [tafsirError, setTafsirError] = useState<string | null>(null);

  // Full Quran & Tafsir data state (IndexedDB-backed)
  const [fullQuranReady, setFullQuranReady] = useState<boolean>(false);
  const [downloadingFullQuran, setDownloadingFullQuran] = useState<boolean>(false);
  const [fullTafsirReady, setFullTafsirReady] = useState<boolean>(false);
  const [downloadingFullTafsir, setDownloadingFullTafsir] = useState<boolean>(false);
  const [fullQuranError, setFullQuranError] = useState<string | null>(null);

  const [loadedSurah, setLoadedSurah] = useState<QuranSurah | null>(null);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [pageGroups, setPageGroups] = useState<MushafPageGroup[]>([]);
  const [loadingPage, setLoadingPage] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Audio tab filters
  const [surahSearch, setSurahSearch] = useState('');
  const [reciterSearch, setReciterSearch] = useState('');
  const [reciterFilter, setReciterFilter] = useState<ReciterFilter>('all');
  const [visibleRecitersCount, setVisibleRecitersCount] = useState(24);

  const activeAyahRef = useRef<HTMLSpanElement | null>(null);
  const readerContainerRef = useRef<HTMLDivElement | null>(null);
  const userScrolledRef = useRef(false);
  const lastSavedKeyRef = useRef<string>('');

  useEffect(() => {
    if (initialSurahNumber) {
      setSelectedSurahNum(initialSurahNumber);
      setReadingMode('surah');
      setSubTab('mushaf');
      setMushafView('reader');
    }
  }, [initialSurahNumber]);

  const persistAutoBookmark = (next: {
    mode: ReadingMode;
    surahNumber: number;
    surahName?: string;
    ayahNumber?: number;
    page: number;
    label: string;
  }) => {
    const payload = { ...next, savedAt: Date.now() };
    setBookmark(payload);
    try {
      localStorage.setItem('yaqeen_mushaf_bookmark', JSON.stringify(payload));
    } catch {
      // ignore
    }
  };

  // Check if full 114-surah Mushaf & Tafsir are already stored locally in IndexedDB; if not, auto-download silently
  const handleDownloadFullTafsir = async () => {
    if (downloadingFullTafsir) return;
    setDownloadingFullTafsir(true);
    try {
      const ok = await fetchAndCacheFullTafsir();
      if (ok) setFullTafsirReady(true);
    } catch {
      // ignore background error; individual ayahs still cache on demand
    } finally {
      setDownloadingFullTafsir(false);
    }
  };

  const handleDownloadFullQuran = async () => {
    if (downloadingFullQuran) return;
    setDownloadingFullQuran(true);
    setFullQuranError(null);
    try {
      const all = await fetchAndCacheFullQuran();
      setFullQuranReady(true);
      // If currently viewing a surah <= 114, refresh it with full text & page metadata immediately
      const match = all.find((s) => s.number === selectedSurahNum);
      if (match) setLoadedSurah(match);
    } catch {
      setFullQuranError('تعذّر حفظ المصحف كاملاً الآن (تأكد من الاتصال بالإنترنت ثم حاول مرة أخرى).');
    } finally {
      setDownloadingFullQuran(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([isFullQuranCached(), isFullTafsirCached()]).then(([quranReady, tafsirReady]) => {
      if (!active) return;
      if (quranReady) {
        setFullQuranReady(true);
      } else {
        void handleDownloadFullQuran();
      }
      if (tafsirReady) {
        setFullTafsirReady(true);
      } else {
        void handleDownloadFullTafsir();
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ayahSupportedReciters = useMemo(
    () => reciters.filter((r) => Boolean(r.everyAyahFolder)),
    [reciters]
  );

  const effectiveAyahReciter = useMemo(() => {
    if (selectedReciter.everyAyahFolder) return selectedReciter;
    return ayahSupportedReciters[0] ?? selectedReciter;
  }, [selectedReciter, ayahSupportedReciters]);

  const offlineMatch = OFFLINE_SURAHS.find((s) => s.number === selectedSurahNum) ?? null;

  // Load FULL surah (always prefers complete IndexedDB / API version over partial offline excerpt!)
  useEffect(() => {
    if (readingMode !== 'surah') return;
    let cancelled = false;
    setFetchError(null);

    if (selectedSurahNum > 1000) {
      setLoadedSurah(offlineMatch);
      setLoadingSurah(false);
      return;
    }

    const load = async () => {
      setLoadingSurah(true);
      // 1. Check IndexedDB first
      const cached = await getSurahFromDb(selectedSurahNum);
      if (cancelled) return;
      if (cached && cached.ayahs.length > 0) {
        setLoadedSurah(cached);
        setLoadingSurah(false);
        return;
      }

      // 2. Check legacy localStorage cache if any
      try {
        const legacy = localStorage.getItem(`yaqeen_surah_full_${selectedSurahNum}`);
        if (legacy) {
          const parsed = JSON.parse(legacy) as QuranSurah;
          if (parsed?.ayahs?.length) {
            setLoadedSurah(parsed);
            setLoadingSurah(false);
            return;
          }
        }
      } catch {
        // ignore
      }

      // 3. Show offline non-partial match instantly, OR fetch full surah from API
      if (offlineMatch && !offlineMatch.isPartial) {
        setLoadedSurah(offlineMatch);
        setLoadingSurah(false);
        // Still try fetching in background to get page/juz numbers
        fetchSingleSurahFull(selectedSurahNum)
          .then((full) => {
            if (!cancelled) setLoadedSurah(full);
          })
          .catch(() => undefined);
        return;
      }

      // For partial surahs (like Al-Kahf) or uncached surahs, fetch the COMPLETE surah!
      setLoadedSurah(null);
      try {
        const full = await fetchSingleSurahFull(selectedSurahNum);
        if (!cancelled) {
          setLoadedSurah(full);
          setFetchError(null);
        }
      } catch {
        if (!cancelled) {
          if (offlineMatch) {
            setLoadedSurah(offlineMatch);
            setFetchError('تعذّر تحميل السورة كاملة الآن — يتم عرض النسخة المحفوظة محلياً مؤقتاً.');
          } else {
            setFetchError(
              'تعذّر تحميل آيات السورة الآن (يحتاج اتصالاً بالإنترنت أول مرة ثم تُحفظ دائماً).'
            );
          }
        }
      } finally {
        if (!cancelled) setLoadingSurah(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSurahNum, readingMode]);

  // Load Madinah Mushaf page (1..604)
  useEffect(() => {
    if (readingMode !== 'page') return;
    let cancelled = false;
    setFetchError(null);
    setLoadingPage(true);

    fetchPageFull(currentPage)
      .then((groups) => {
        if (!cancelled) {
          setPageGroups(groups);
          setPageInput(String(currentPage));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchError('تعذّر تحميل هذه الصفحة الآن (تأكد من الاتصال بالإنترنت أو احفظ المصحف كاملاً).');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPage(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentPage, readingMode, fullQuranReady]);

  const activeSurahMeta = SURAH_AUDIO_LIST.find((s) => s.number === selectedSurahNum);
  const activeSurah: QuranSurah = loadedSurah ?? {
    number: selectedSurahNum,
    name: offlineMatch?.name ?? `سورة ${activeSurahMeta?.name ?? ''}`,
    englishName: '',
    revelationType: activeSurahMeta?.revelationType ?? 'مكية',
    ayahCount: activeSurahMeta?.ayahCount ?? 0,
    hasBismillah: selectedSurahNum !== 1 && selectedSurahNum !== 9,
    ayahs: [],
  };

  // Gently scroll active verse into view when auto-advancing or resuming saved ayah
  useEffect(() => {
    if (currentTrack?.mode === 'ayah' && activeAyahRef.current) {
      activeAyahRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentTrack?.ayahNumber, currentTrack?.surahNumber, currentTrack?.mode]);

  useEffect(() => {
    if (mushafView !== 'reader' || !pendingScrollAyah) return;
    if (readingMode === 'surah' && activeSurah.number !== selectedSurahNum) return;
    const ready = readingMode === 'surah' ? activeSurah.ayahs.length > 0 : pageGroups.length > 0;
    if (!ready) return;

    let attempts = 0;
    let cancelled = false;
    const tryJump = () => {
      if (cancelled) return;
      const el = document.getElementById(`mushaf-ayah-${selectedSurahNum}-${pendingScrollAyah}`);
      if (el) {
        // Jump straight to the exact saved ayah immediately (no starting from top of surah!)
        el.scrollIntoView({ behavior: 'auto', block: 'center' });
        setPendingScrollAyah(null);
        return;
      }
      attempts += 1;
      if (attempts < 24) {
        window.setTimeout(tryJump, 120);
      } else {
        setPendingScrollAyah(null);
      }
    };

    const timer = window.setTimeout(tryJump, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mushafView, pendingScrollAyah, activeSurah.number, activeSurah.ayahs.length, pageGroups.length, readingMode, selectedSurahNum]);

  // Auto-save reading page when switching pages inside the reader
  useEffect(() => {
    if (mushafView !== 'reader' || subTab !== 'mushaf') return;
    if (readingMode === 'page' && pageGroups[0]) {
      const firstGroup = pageGroups[0];
      persistAutoBookmark({
        mode: 'page',
        surahNumber: firstGroup.surahNumber,
        surahName: firstGroup.surahName,
        ayahNumber: firstGroup.ayahs[0]?.numberInSurah ?? 1,
        page: currentPage,
        label: `صفحة ${toArabicIndic(currentPage)} · ${firstGroup.surahName}`,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, readingMode, mushafView, subTab]);

  // Reset scroll-tracking guard whenever user changes surah/page or starts an auto-jump
  useEffect(() => {
    userScrolledRef.current = false;
  }, [selectedSurahNum, currentPage, readingMode, mushafView, pendingScrollAyah]);

  // Zero-click automatic bookmark: tracks whichever ayah the reader stops at while scrolling
  useEffect(() => {
    if (mushafView !== 'reader' || subTab !== 'mushaf' || pendingScrollAyah !== null) return;
    let debounceTimer: number | null = null;

    const saveVisibleAyah = () => {
      if (!userScrolledRef.current) return;
      const container = readerContainerRef.current;
      if (!container) return;
      const nodes = container.querySelectorAll<HTMLElement>('[data-ayah-num]');
      if (!nodes.length) return;

      const targetLine = Math.min(window.innerHeight * 0.38, 320);
      let bestEl: HTMLElement | null = null;
      let bestDist = Number.POSITIVE_INFINITY;

      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 70 || rect.top > window.innerHeight - 60) continue;
        const center = (rect.top + rect.bottom) / 2;
        const dist = Math.abs(center - targetLine);
        if (dist < bestDist) {
          bestDist = dist;
          bestEl = el;
        }
      }

      if (!bestEl) return;
      const sNum = Number(bestEl.dataset.surahNum || 0);
      const aNum = Number(bestEl.dataset.ayahNum || 0);
      const aPage = Number(bestEl.dataset.ayahPage || currentPage);
      const sName = bestEl.dataset.surahName || `سورة ${toArabicIndic(sNum)}`;
      if (!sNum || !aNum) return;

      const dedupeKey = `${readingMode}-${sNum}-${aNum}-${aPage}`;
      if (lastSavedKeyRef.current === dedupeKey) return;
      lastSavedKeyRef.current = dedupeKey;

      persistAutoBookmark({
        mode: readingMode,
        surahNumber: sNum,
        surahName: sName,
        ayahNumber: aNum,
        page: aPage,
        label:
          readingMode === 'page'
            ? `صفحة ${toArabicIndic(aPage)} · ${sName} · الآية ${toArabicIndic(aNum)}`
            : `${sName} · الآية ${toArabicIndic(aNum)}`,
      });
    };

    const onScroll = () => {
      userScrolledRef.current = true;
      if (debounceTimer) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(saveVisibleAyah, 350);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchmove', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchmove', onScroll);
      if (debounceTimer) window.clearTimeout(debounceTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mushafView, subTab, readingMode, selectedSurahNum, currentPage, pendingScrollAyah, activeSurah.ayahs.length, pageGroups.length]);

  const handleCopyCurrent = async () => {
    const firstAyahs =
      readingMode === 'page'
        ? pageGroups.flatMap((g) => g.ayahs).slice(0, 6)
        : activeSurah.ayahs.slice(0, 6);
    const text =
      firstAyahs.map((a) => `${a.text} ﴿${toArabicIndic(a.numberInSurah)}﴾`).join(' ') ||
      activeSurah.name;
    const title =
      readingMode === 'page'
        ? `المصحف الشريف · صفحة ${toArabicIndic(currentPage)}`
        : `سورة ${activeSurah.name}`;
    const source =
      readingMode === 'page'
        ? pageGroups.map((g) => g.surahName).join(' · ')
        : `القرآن الكريم · سورة ${activeSurah.name}`;
    const ok = await saveCardAsImage({
      text,
      source,
      title,
      filename: `yaqeen-mushaf-${readingMode === 'page' ? `p${currentPage}` : `s${activeSurah.number}`}.png`,
    });
    if (ok) {
      setCopiedId('copy');
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const handleAyahClick = (
    surahNum: number,
    surahName: string,
    ayahsList: QuranAyah[],
    ayahIndex: number
  ) => {
    const ayah = ayahsList[ayahIndex];
    if (!ayah) return;

    const ayahKey = `${surahNum}-${ayah.numberInSurah}`;
    if (hifzMode) {
      setRevealedAyahKeys((prev) => ({ ...prev, [ayahKey]: !prev[ayahKey] }));
    }

    const info = {
      surahNumber: resolveRealSurahNumber(surahNum),
      surahName,
      ayahNumber: ayah.numberInSurah,
      ayahText: ayah.text,
    };
    setSelectedAyahInfo(info);
    setTafsirTarget(info);
    setTafsirOpen(true);

    // Auto-save exact Surah + Ayah so user always resumes from here
    persistAutoBookmark({
      mode: readingMode,
      surahNumber: surahNum,
      surahName,
      ayahNumber: ayah.numberInSurah,
      page: ayah.page ?? currentPage,
      label: `${surahName} · الآية ${toArabicIndic(ayah.numberInSurah)}`,
    });

    const isSameAyah =
      currentTrack?.mode === 'ayah' &&
      currentTrack.surahNumber === surahNum &&
      currentTrack.ayahNumber === ayah.numberInSurah &&
      currentTrack.reciterId === effectiveAyahReciter.id;

    if (isSameAyah) {
      onTogglePlay();
      return;
    }

    onPlayAyahQueue(effectiveAyahReciter, surahNum, surahName, ayahsList, ayahIndex);
  };

  // Save current reading bookmark locally
  const handleSaveBookmark = () => {
    const ayahNumber = selectedAyahInfo?.ayahNumber ?? bookmark?.ayahNumber ?? 1;
    const label =
      readingMode === 'page'
        ? `صفحة ${toArabicIndic(currentPage)}${pageGroups[0]?.surahName ? ` · ${pageGroups[0].surahName}` : ''}`
        : `${activeSurah.name} · الآية ${toArabicIndic(ayahNumber)}`;
    persistAutoBookmark({
      mode: readingMode,
      surahNumber: activeSurah.number,
      surahName: activeSurah.name,
      ayahNumber,
      page: currentPage,
      label,
    });
    setCopiedId('bookmark');
    setTimeout(() => setCopiedId(null), 1600);
  };

  // Load concise Tafsir (التفسير الميسّر) from IndexedDB first, then localStorage, then network
  useEffect(() => {
    if (!tafsirOpen || !tafsirTarget) return;
    let cancelled = false;
    const { surahNumber, ayahNumber } = tafsirTarget;
    const cacheKey = `yaqeen_tafsir_${surahNumber}_${ayahNumber}`;
    setTafsirError(null);

    const loadTafsir = async () => {
      // 1. Check full offline IndexedDB store first
      const dbText = await getTafsirFromDb(surahNumber, ayahNumber);
      if (cancelled) return;
      if (dbText) {
        setTafsirText(dbText);
        setTafsirLoading(false);
        return;
      }

      // 2. Check legacy localStorage cache
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          setTafsirText(cached);
          setTafsirLoading(false);
          void saveTafsirToDb(surahNumber, ayahNumber, cached);
          return;
        }
      } catch {
        // ignore
      }

      // 3. Fallback to API once, then persist permanently in IndexedDB
      setTafsirLoading(true);
      setTafsirText(null);
      try {
        const res = await fetch(
          `https://api.alquran.cloud/v1/ayah/${surahNumber}:${ayahNumber}/ar.muyassar`
        );
        if (!res.ok) throw new Error('network');
        const json = await res.json();
        if (cancelled) return;
        const txt = json?.data?.text as string | undefined;
        if (txt) {
          setTafsirText(txt);
          void saveTafsirToDb(surahNumber, ayahNumber, txt);
          try {
            localStorage.setItem(cacheKey, txt);
          } catch {
            // ignore
          }
        } else {
          setTafsirError('تعذّر جلب تفسير هذه الآية حالياً.');
        }
      } catch {
        if (!cancelled) {
          setTafsirError(
            'تعذّر تحميل التفسير الميسّر الآن. اتصل بالإنترنت مرة واحدة لحفظ المصحف والتفسير كاملاً على جهازك.'
          );
        }
      } finally {
        if (!cancelled) setTafsirLoading(false);
      }
    };

    void loadTafsir();
    return () => {
      cancelled = true;
    };
  }, [tafsirOpen, tafsirTarget]);

  const handleOpenTafsir = () => {
    if (tafsirOpen) {
      setTafsirOpen(false);
      return;
    }
    const activeMatch =
      currentTrack?.mode === 'ayah' && currentTrack.ayahNumber ? currentTrack : null;
    if (activeMatch) {
      setTafsirTarget({
        surahNumber: resolveRealSurahNumber(activeMatch.surahNumber),
        surahName: activeMatch.surahName,
        ayahNumber: activeMatch.ayahNumber!,
        ayahText: activeMatch.ayahText ?? '',
      });
    } else if (readingMode === 'page' && pageGroups[0]?.ayahs[0]) {
      const g = pageGroups[0];
      setTafsirTarget({
        surahNumber: resolveRealSurahNumber(g.surahNumber),
        surahName: g.surahName,
        ayahNumber: g.ayahs[0].numberInSurah,
        ayahText: g.ayahs[0].text,
      });
    } else if (activeSurah.ayahs[0]) {
      setTafsirTarget({
        surahNumber: resolveRealSurahNumber(activeSurah.number),
        surahName: activeSurah.name,
        ayahNumber: activeSurah.ayahs[0].numberInSurah,
        ayahText: activeSurah.ayahs[0].text,
      });
    }
    setTafsirOpen(true);
  };

  const handlePlayAllButton = () => {
    if (readingMode === 'page') {
      const firstGroup = pageGroups[0];
      if (!firstGroup || !firstGroup.ayahs.length) return;
      handleAyahClick(firstGroup.surahNumber, firstGroup.surahName, firstGroup.ayahs, 0);
      return;
    }
    if (!activeSurah.ayahs.length) return;
    const isPlayingThisSurahAyahs =
      currentTrack?.mode === 'ayah' &&
      currentTrack.surahNumber === activeSurah.number &&
      currentTrack.reciterId === effectiveAyahReciter.id;

    if (isPlayingThisSurahAyahs) {
      onTogglePlay();
      return;
    }

    onPlayAyahQueue(
      effectiveAyahReciter,
      activeSurah.number,
      activeSurah.name,
      activeSurah.ayahs,
      0
    );
  };

  const isThisSurahPlayingAyahs =
    currentTrack?.mode === 'ayah' &&
    isAudioPlaying &&
    (readingMode === 'surah'
      ? currentTrack.surahNumber === activeSurah.number
      : pageGroups.some((g) => g.surahNumber === currentTrack.surahNumber));

  const isThisSurahPlayingFull =
    currentTrack?.mode !== 'ayah' &&
    currentTrack?.realSurahNumber === resolveRealSurahNumber(activeSurah.number) &&
    currentTrack?.reciterId === selectedReciter.id &&
    isAudioPlaying;

  const currentPageJuz = pageGroups[0]?.ayahs[0]?.juz;

  const paperStyles: Record<PaperTheme, string> = {
    parchment:
      'bg-[#FBF6EA] text-[#1E1A12] border-[#C9B382]/55 dark:bg-[#191711] dark:text-[#F2EAD8] dark:border-[#9A7B3E]/40',
    ivory:
      'bg-white text-[#141715] border-[#181A18]/12 dark:bg-[#121A17] dark:text-[#F1EFEA] dark:border-white/12',
    night: 'bg-[#0D1613] text-[#F1EDE2] border-[#34A87E]/25',
  };

  // Sidebar filtering
  const normSidebarQuery = normalizeArabic(sidebarSearch);
  const filteredAllSidebarSurahs = SURAH_AUDIO_LIST.filter((s) => {
    if (!normSidebarQuery) return true;
    return (
      normalizeArabic(s.name).includes(normSidebarQuery) ||
      String(s.number) === sidebarSearch.trim()
    );
  });
  const filteredOfflineShortcuts = OFFLINE_SURAHS.filter((s) =>
    normSidebarQuery ? normalizeArabic(s.name).includes(normSidebarQuery) : true
  );
  const filteredJuz = JUZ_LIST.filter((j) =>
    normSidebarQuery
      ? normalizeArabic(j.name).includes(normSidebarQuery) ||
        String(j.number) === sidebarSearch.trim()
      : true
  );

  // Filtered reciters in Audio tab
  const normReciterQuery = normalizeArabic(reciterSearch);
  const filteredReciters = useMemo(() => {
    return reciters.filter((r) => {
      if (reciterFilter === 'ayah' && !r.everyAyahFolder) return false;
      if (
        reciterFilter === 'mujawwad' &&
        !r.style.includes('مجوّد') &&
        !r.style.includes('مجود') &&
        !r.style.includes('معلّم') &&
        !r.style.includes('معلم') &&
        !r.name.includes('مجوّد') &&
        !r.name.includes('معلّم')
      ) {
        return false;
      }
      if (
        reciterFilter === 'murattal' &&
        (r.style.includes('مجوّد') ||
          r.style.includes('مجود') ||
          r.style.includes('معلّم') ||
          r.style.includes('معلم'))
      ) {
        return false;
      }
      if (!normReciterQuery) return true;
      return (
        normalizeArabic(r.name).includes(normReciterQuery) ||
        normalizeArabic(r.style).includes(normReciterQuery) ||
        normalizeArabic(r.country).includes(normReciterQuery)
      );
    });
  }, [reciters, reciterFilter, normReciterQuery]);

  useEffect(() => {
    setVisibleRecitersCount(24);
  }, [reciterSearch, reciterFilter]);

  const displayedReciters = normReciterQuery
    ? filteredReciters
    : filteredReciters.slice(0, visibleRecitersCount);

  const availableSurahSet = useMemo(() => {
    if (!selectedReciter.surahList?.length) return null;
    return new Set(selectedReciter.surahList);
  }, [selectedReciter]);

  const normAudioSurahQuery = normalizeArabic(surahSearch);
  const filteredAudioSurahs = SURAH_AUDIO_LIST.filter((s) => {
    if (availableSurahSet && !availableSurahSet.has(s.number)) return false;
    if (!normAudioSurahQuery) return true;
    return (
      normalizeArabic(s.name).includes(normAudioSurahQuery) ||
      String(s.number) === surahSearch.trim()
    );
  });

  const handleJumpToPage = () => {
    const n = Number(pageInput);
    if (Number.isFinite(n) && n >= 1 && n <= 604) {
      setCurrentPage(Math.floor(n));
      setReadingMode('page');
      setMushafView('reader');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openSurahInReader = (surahNum: number, resumeAyah?: number) => {
    const savedMatch =
      resumeAyah ??
      (bookmark?.surahNumber === surahNum && bookmark.ayahNumber && bookmark.ayahNumber > 1
        ? bookmark.ayahNumber
        : undefined);

    setSelectedSurahNum(surahNum);
    setReadingMode('surah');
    setMushafView('reader');
    setTafsirOpen(false);
    const meta = SURAH_AUDIO_LIST.find((s) => s.number === surahNum);
    persistAutoBookmark({
      mode: 'surah',
      surahNumber: surahNum,
      surahName: meta ? `سورة ${meta.name}` : undefined,
      ayahNumber: savedMatch ?? 1,
      page: currentPage,
      label: `${meta ? `سورة ${meta.name}` : `سورة ${toArabicIndic(surahNum)}`} · الآية ${toArabicIndic(savedMatch ?? 1)}`,
    });
    if (savedMatch && savedMatch > 1) {
      setPendingScrollAyah(savedMatch);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const openPageInReader = (pageNum: number) => {
    const clamped = Math.max(1, Math.min(604, pageNum));
    setCurrentPage(clamped);
    setReadingMode('page');
    setMushafView('reader');
    setTafsirOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#181A18]/10 dark:border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            المصحف الشريف الكامل والصوتيات
          </h1>
          <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
            ١١٤ سورة كاملة · ٣٠ جزءاً · ٦٠٤ صفحات بالرسم العثماني، مع تلاوة صوتية لكل آية وجميع القراء.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-[#EDE9E0] dark:bg-white/10 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => setSubTab('mushaf')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              subTab === 'mushaf'
                ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                : 'text-[#575A55] dark:text-[#B4B9B3] hover:text-[#181A18] dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>المصحف الكامل</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('khatmah')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              subTab === 'khatmah'
                ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                : 'text-[#575A55] dark:text-[#B4B9B3] hover:text-[#181A18] dark:hover:text-white'
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>خطة الختمة</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('audio')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              subTab === 'audio'
                ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                : 'text-[#575A55] dark:text-[#B4B9B3] hover:text-[#181A18] dark:hover:text-white'
            }`}
          >
            <Headphones className="w-4 h-4" />
            <span>القراء ({toArabicIndic(reciters.length)})</span>
          </button>
        </div>
      </div>

      {/* Offline Full Quran Status / Download Bar */}
      {subTab === 'mushaf' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#14533C]/6 dark:bg-[#192923] border border-[#14533C]/15 dark:border-[#5DC69F]/20 px-4 py-2.5 text-xs">
          {fullQuranReady && fullTafsirReady ? (
            <div className="flex items-center gap-2 text-[#14533C] dark:text-[#66C7A3] font-medium">
              <Check className="w-4 h-4 shrink-0" />
              <span>المصحف كاملاً + التفسير الميسّر محفوظان على جهازك بدون إنترنت (١١٤ سورة · ٦٠٤ صفحة)</span>
            </div>
          ) : downloadingFullQuran || downloadingFullTafsir ? (
            <div className="flex items-center gap-2 text-[#14533C] dark:text-[#66C7A3] font-medium">
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              <span>
                {downloadingFullQuran
                  ? 'جارٍ حفظ المصحف كاملاً (١١٤ سورة · ٦٢٣٦ آية) للعمل دون نت...'
                  : 'المصحف جاهز بدون نت · جارٍ حفظ التفسير الميسّر كاملاً...'}
              </span>
            </div>
          ) : fullQuranReady && !fullTafsirReady ? (
            <div className="flex items-center gap-2 text-[#14533C] dark:text-[#66C7A3] font-medium">
              <Check className="w-4 h-4 shrink-0" />
              <span>المصحف محفوظ بدون نت · يمكنك حفظ التفسير الميسّر كاملاً للاستخدام دون إنترنت</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[#575A55] dark:text-[#B4B9B3]">
              <span>
                {fullQuranError ?? 'يمكنك حفظ المصحف والتفسير كاملاً على جهازك لقراءتهما في أي وقت بدون إنترنت.'}
              </span>
            </div>
          )}

          {(!fullQuranReady || !fullTafsirReady) && !downloadingFullQuran && !downloadingFullTafsir && (
            <button
              type="button"
              onClick={() => {
                if (!fullQuranReady) void handleDownloadFullQuran();
                if (!fullTafsirReady) void handleDownloadFullTafsir();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14533C] text-white font-medium hover:bg-[#0f422f] transition-colors shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{fullQuranReady ? 'حفظ التفسير كاملاً' : 'حفظ المصحف والتفسير'}</span>
            </button>
          )}
        </div>
      )}

      {subTab === 'mushaf' && bookmark && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/40 px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-2 text-[#575346] dark:text-[#DED4BE]">
            <Bookmark className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#E2C27A]" />
            <span>تم الحفظ التلقائي لآخر موضع:</span>
            <strong className="font-semibold text-[#181A18] dark:text-[#F5EFE0]">{bookmark.label}</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              if (bookmark.mode === 'page') {
                openPageInReader(bookmark.page);
                if (bookmark.ayahNumber && bookmark.ayahNumber > 1) {
                  setPendingScrollAyah(bookmark.ayahNumber);
                }
              } else {
                openSurahInReader(bookmark.surahNumber, bookmark.ayahNumber);
              }
            }}
            className="font-semibold text-[#14533C] dark:text-[#66C7A3] hover:underline"
          >
            متابعة القراءة من حيث توقفت ←
          </button>
        </div>
      )}

      {subTab === 'khatmah' ? (
        <KhatmahPlannerPanel
          onJumpToPage={(page) => {
            setSubTab('mushaf');
            openPageInReader(page);
          }}
        />
      ) : subTab === 'mushaf' ? (
        mushafView === 'index' ? (
          /* STANDALONE FULL-WIDTH MUSHAF INDEX VIEW (114 Surahs / 30 Juzs / 604 Pages / Shortcuts) */
          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 sm:p-7 space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  فهرس المصحف الشريف
                </h2>
                <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                  اختر أي سورة أو جزء أو صفحة لفتحها في صفحة قراءة مستقلة وهادئة.
                </p>
              </div>
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F4F1EA] dark:bg-white/5 text-xs font-medium shrink-0">
                {([
                  { id: 'surahs', label: 'السور' },
                  { id: 'juz', label: 'الأجزاء' },
                  { id: 'pages', label: 'الصفحات' },
                  { id: 'shortcuts', label: 'مختارات' },
                ] as { id: SidebarMode; label: string }[]).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSidebarMode(tab.id)}
                    className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                      sidebarMode === tab.id
                        ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                        : 'text-[#5E625D] dark:text-[#A5AEA8]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {sidebarMode !== 'pages' && (
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                  placeholder={
                    sidebarMode === 'juz' ? 'ابحث عن رقم أو اسم الجزء...' : 'ابحث باسم أو رقم السورة...'
                  }
                  className="w-full pr-9 pl-3 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/10 dark:border-white/10 text-sm"
                />
              </div>
            )}

            {sidebarMode === 'pages' ? (
              <div className="space-y-5">
                <div className="max-w-sm">
                  <label htmlFor="mushaf-page-jump" className="block text-xs font-medium text-[#5E625D] dark:text-[#A5AEA8] mb-1.5">
                    الانتقال السريع إلى أي صفحة (١ – ٦٠٤)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="mushaf-page-jump"
                      type="number"
                      min={1}
                      max={604}
                      value={pageInput}
                      onChange={(e) => setPageInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleJumpToPage();
                      }}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/12 dark:border-white/12 text-sm tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={handleJumpToPage}
                      className="px-4 py-2 rounded-lg bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f]"
                    >
                      فتح الصفحة
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2">
                  {Array.from({ length: 604 }, (_, i) => i + 1).map((p) => {
                    const active = bookmark?.mode === 'page' && bookmark.page === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => openPageInReader(p)}
                        className={`py-2.5 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                          active
                            ? 'bg-[#14533C] text-white'
                            : 'bg-[#F8F6F1] dark:bg-white/5 hover:bg-[#14533C]/12 text-[#181A18] dark:text-[#E7E4DE]'
                        }`}
                      >
                        {toArabicIndic(p)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {sidebarMode === 'surahs' &&
                  filteredAllSidebarSurahs.map((s) => {
                    const isSaved = bookmark?.surahNumber === s.number && bookmark.mode === 'surah';
                    return (
                      <button
                        key={s.number}
                        type="button"
                        onClick={() =>
                          openSurahInReader(
                            s.number,
                            isSaved ? bookmark?.ayahNumber : undefined
                          )
                        }
                        className={`w-full text-right flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border transition-colors ${
                          isSaved
                            ? 'bg-[#14533C]/8 border-[#14533C]/40 dark:bg-[#1E5C46]/35 dark:border-[#5DC69F]/40'
                            : 'bg-[#F8F6F1]/70 dark:bg-[#0D1412]/70 border-[#181A18]/8 dark:border-white/8 hover:border-[#14533C]/45 hover:bg-[#F4F1EA] dark:hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums bg-[#14533C]/10 text-[#14533C] dark:bg-[#5DC69F]/15 dark:text-[#66C7A3]">
                            {toArabicIndic(s.number)}
                          </span>
                          <div className="min-w-0">
                            <span className="block text-sm font-semibold truncate text-[#181A18] dark:text-[#F2EFE9]">
                              سورة {s.name}
                            </span>
                            {isSaved && bookmark?.ayahNumber ? (
                              <span className="block text-[11px] text-[#9A7B3E] dark:text-[#E2C27A]">
                                متابعة من الآية {toArabicIndic(bookmark.ayahNumber)}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <span className="text-xs shrink-0 text-[#6B6E68] dark:text-[#9CA5A0]">
                          {s.revelationType} · {toArabicIndic(s.ayahCount)}
                        </span>
                      </button>
                    );
                  })}

                {sidebarMode === 'juz' &&
                  filteredJuz.map((j) => (
                    <button
                      key={j.number}
                      type="button"
                      onClick={() => openPageInReader(j.startPage)}
                      className="w-full text-right flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border bg-[#F8F6F1]/70 dark:bg-[#0D1412]/70 border-[#181A18]/8 dark:border-white/8 hover:border-[#9A7B3E]/55 hover:bg-[#FBF6EA] dark:hover:bg-white/5 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-lg text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums bg-[#9A7B3E]/15 text-[#9A7B3E] dark:text-[#E2C27A]">
                          {toArabicIndic(j.number)}
                        </span>
                        <span className="text-sm font-semibold truncate text-[#181A18] dark:text-[#F2EFE9]">
                          {j.name}
                        </span>
                      </div>
                      <span className="text-xs shrink-0 text-[#6B6E68] dark:text-[#9CA5A0]">
                        ص {toArabicIndic(j.startPage)}
                      </span>
                    </button>
                  ))}

                {sidebarMode === 'shortcuts' &&
                  filteredOfflineShortcuts.map((s) => (
                    <button
                      key={s.number}
                      type="button"
                      onClick={() => openSurahInReader(s.number)}
                      className="w-full text-right flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border bg-[#F8F6F1]/70 dark:bg-[#0D1412]/70 border-[#181A18]/8 dark:border-white/8 hover:border-[#14533C]/45 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-lg text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums bg-[#14533C]/10 text-[#14533C] dark:bg-[#5DC69F]/15 dark:text-[#66C7A3]">
                          {s.number > 1000 ? 'آية' : toArabicIndic(s.number)}
                        </span>
                        <span className="text-sm font-semibold truncate text-[#181A18] dark:text-[#F2EFE9]">
                          {s.name.replace(' (العشر الأوائل)', '')}
                        </span>
                      </div>
                      <span className="text-xs shrink-0 text-[#6B6E68] dark:text-[#9CA5A0]">
                        {s.revelationType}
                      </span>
                    </button>
                  ))}
              </div>
            )}
          </section>
        ) : (
          /* DEDICATED FULL-WIDTH SURAH / PAGE READER */
          <div className="space-y-4 animate-fade-in">
            {/* Back to Index Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setMushafView('index');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 text-xs sm:text-sm font-medium text-[#14533C] dark:text-[#66C7A3] hover:bg-[#14533C] hover:text-white transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
                <span>العودة إلى فهرس المصحف</span>
              </button>
              <span className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                اضغط على أي آية لقراءة التفسير الميسّر والاستماع لها وحفظ موضعك تلقائياً.
              </span>
            </div>

            {/* Reciter & Audio Playback Bar inside Mushaf */}
            <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="mushaf-reciter-select"
                  className="block text-[11px] font-medium text-[#6B6E68] dark:text-[#9CA5A0] mb-1"
                >
                  صوت القارئ لتلاوة الآيات (آية بآية)
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="mushaf-reciter-select"
                    value={effectiveAyahReciter.id}
                    onChange={(e) => {
                      const found = ayahSupportedReciters.find((r) => r.id === e.target.value);
                      if (found) onSelectReciter(found);
                    }}
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/12 dark:border-white/12 text-sm font-medium"
                  >
                    {ayahSupportedReciters.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} — {r.style}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setSubTab('audio')}
                    className="text-xs font-medium text-[#14533C] dark:text-[#66C7A3] hover:underline whitespace-nowrap shrink-0 px-2"
                  >
                    كل القراء ({toArabicIndic(reciters.length)})
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  disabled={
                    readingMode === 'surah' ? !activeSurah.ayahs.length : pageGroups.length === 0
                  }
                  onClick={handlePlayAllButton}
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-4 py-2.5 rounded-lg bg-[#14533C] text-white hover:bg-[#0f422f] transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  {isThisSurahPlayingAyahs ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>إيقاف التلاوة</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>تشغيل الآيات</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onToggleRepeatAyah}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2.5 rounded-lg border transition-colors whitespace-nowrap ${
                    repeatAyah
                      ? 'bg-[#9A7B3E] text-white border-[#9A7B3E]'
                      : 'border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3] hover:bg-[#F4F1EA] dark:hover:bg-white/5'
                  }`}
                  title="تكرار الآية الحالية للحفظ"
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>تكرار</span>
                </button>
              </div>
            </div>

            {/* Display & Mode Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 px-4 py-3">
              {/* Reading Mode Switch: Surah vs 604 Pages */}
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F4F1EA] dark:bg-white/5 text-xs">
                <button
                  type="button"
                  onClick={() => setReadingMode('surah')}
                  className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                    readingMode === 'surah'
                      ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                      : 'text-[#575A55] dark:text-[#B4B9B3]'
                  }`}
                >
                  بالسورة
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const startPage = activeSurah.ayahs[0]?.page;
                    if (readingMode !== 'page' && startPage && startPage >= 1 && startPage <= 604) {
                      setCurrentPage(startPage);
                    }
                    setReadingMode('page');
                  }}
                  className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                    readingMode === 'page'
                      ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                      : 'text-[#575A55] dark:text-[#B4B9B3]'
                  }`}
                >
                  بالصفحة (٦٠٤)
                </button>
              </div>

              {/* Font size */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.max(20, f - 2))}
                  className="w-8 h-8 rounded-lg border border-[#181A18]/12 dark:border-white/12 flex items-center justify-center hover:bg-[#F4F1EA] dark:hover:bg-white/5"
                  aria-label="تصغير الخط"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-medium text-[#5E625D] dark:text-[#A5AEA8] w-11 text-center tabular-nums">
                  {fontSize}px
                </span>
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.min(46, f + 2))}
                  className="w-8 h-8 rounded-lg border border-[#181A18]/12 dark:border-white/12 flex items-center justify-center hover:bg-[#F4F1EA] dark:hover:bg-white/5"
                  aria-label="تكبير الخط"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Paper Mode */}
              <div className="flex items-center gap-1">
                {([
                  { id: 'parchment', label: 'ورقي' },
                  { id: 'ivory', label: 'أبيض' },
                  { id: 'night', label: 'ليلي' },
                ] as { id: PaperTheme; label: string }[]).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPaperTheme(t.id)}
                    className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors whitespace-nowrap ${
                      paperTheme === t.id
                        ? 'bg-[#14533C] text-white border-[#14533C]'
                        : 'border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3] hover:bg-[#F4F1EA] dark:hover:bg-white/5'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Copy & Full Surah */}
              <div className="flex items-center gap-1.5">
                {readingMode === 'surah' && activeSurah.number <= 114 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        currentTrack?.mode !== 'ayah' &&
                        currentTrack?.realSurahNumber === resolveRealSurahNumber(activeSurah.number) &&
                        currentTrack?.reciterId === selectedReciter.id
                      ) {
                        onTogglePlay();
                      } else {
                        onPlayTrack(selectedReciter, activeSurah.number, activeSurah.name);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-[#181A18]/12 dark:border-white/12 hover:bg-[#F4F1EA] dark:hover:bg-white/5 whitespace-nowrap"
                  >
                    {isThisSurahPlayingFull ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>السورة كاملة</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveBookmark}
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-[#181A18]/12 dark:border-white/12 hover:bg-[#F4F1EA] dark:hover:bg-white/5 whitespace-nowrap"
                  title="حفظ الموضع الحالي للعودة إليه لاحقاً"
                >
                  {copiedId === 'bookmark' ? (
                    <Check className="w-3.5 h-3.5 text-[#14533C]" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === 'bookmark' ? 'حُفظ' : 'علامة'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHifzMode((v) => !v);
                    setRevealedAyahKeys({});
                  }}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors whitespace-nowrap ${
                    hifzMode
                      ? 'bg-[#9A7B3E] text-white border-[#9A7B3E]'
                      : 'border-[#181A18]/12 dark:border-white/12 hover:bg-[#F4F1EA] dark:hover:bg-white/5'
                  }`}
                  title="إخفاء الآيات لاختبار الحفظ (اضغط على الآية لإظهارها)"
                >
                  {hifzMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>وضع الحفظ</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenTafsir}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors whitespace-nowrap ${
                    tafsirOpen
                      ? 'bg-[#14533C] text-white border-[#14533C]'
                      : 'border-[#181A18]/12 dark:border-white/12 hover:bg-[#F4F1EA] dark:hover:bg-white/5'
                  }`}
                  title="عرض التفسير الميسّر للآية"
                >
                  <BookText className="w-3.5 h-3.5" />
                  <span>التفسير</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyCurrent()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-[#181A18]/12 dark:border-white/12 hover:bg-[#F4F1EA] dark:hover:bg-white/5 whitespace-nowrap"
                >
                  {copiedId === 'copy' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === 'copy' ? 'حُفظت' : 'حفظ كصورة'}</span>
                </button>
              </div>
            </div>

            {hifzMode && (
              <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 px-4 py-2 text-xs text-[#6B5A32] dark:text-[#E2C27A] flex items-center justify-between gap-2">
                <span>وضع الحفظ مفعّل: تم إخفاء نص الآيات مؤقتاً — اضغط على أي آية لإظهارها والاستماع لها.</span>
                <button
                  type="button"
                  onClick={() => setRevealedAyahKeys({})}
                  className="underline font-medium shrink-0"
                >
                  إخفاء الكل
                </button>
              </div>
            )}

            {/* Ornate Authentic Mushaf Frame (Tafsir renders inline directly beneath each ayah) */}
            <article
              ref={readerContainerRef}
              className={`rounded-2xl border p-5 sm:p-9 transition-colors ${paperStyles[paperTheme]}`}
            >
              <div className="rounded-xl border border-[#9A7B3E]/35 p-5 sm:p-8 md:p-10">
                {readingMode === 'page' ? (
                  /* Authentic 604-Page Mushaf View */
                  <>
                    <div className="flex items-center justify-between gap-3 mb-6 pb-4 border-b border-[#9A7B3E]/35 text-xs opacity-80">
                      <span>
                        {currentPageJuz ? `الجزء ${toArabicIndic(currentPageJuz)}` : 'المصحف الشريف'}
                      </span>
                      <span className="font-semibold text-sm">
                        صفحة {toArabicIndic(currentPage)} من {toArabicIndic(604)}
                      </span>
                      <span>{pageGroups[0]?.surahName ?? ''}</span>
                    </div>

                    {loadingPage ? (
                      <div className="py-20 text-center text-sm opacity-75">
                        جارٍ تحميل الصفحة {toArabicIndic(currentPage)}...
                      </div>
                    ) : pageGroups.length === 0 ? (
                      <div className="py-16 text-center text-sm opacity-80">
                        {fetchError ?? 'تعذّر تحميل هذه الصفحة الآن.'}
                      </div>
                    ) : (
                      <div className="space-y-8">
                        {pageGroups.map((group) => (
                          <div key={group.surahNumber}>
                            {group.ayahs[0]?.numberInSurah === 1 && (
                              <div className="text-center mb-5">
                                <div className="w-full max-w-md mx-auto flex items-center justify-center gap-4">
                                  <span className="flex-1 h-px bg-gradient-to-l from-[#9A7B3E]/60 to-transparent" />
                                  <h2 className="font-editorial text-2xl font-bold">
                                    {group.surahName}
                                  </h2>
                                  <span className="flex-1 h-px bg-gradient-to-r from-[#9A7B3E]/60 to-transparent" />
                                </div>
                                {group.hasBismillah && (
                                  <p
                                    className="font-quran mt-4 opacity-95"
                                    style={{ fontSize: `${Math.round(fontSize * 0.94)}px` }}
                                  >
                                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                                  </p>
                                )}
                              </div>
                            )}

                            <div
                              className="font-quran text-center sm:text-justify sm:[text-align-last:center] select-text"
                              style={{ fontSize: `${fontSize}px` }}
                              dir="rtl"
                            >
                              {group.ayahs.map((ayah, idx) => {
                                const realGroupSurah = resolveRealSurahNumber(group.surahNumber);
                                const isActiveAyah =
                                  currentTrack?.mode === 'ayah' &&
                                  currentTrack.surahNumber === group.surahNumber &&
                                  currentTrack.ayahNumber === ayah.numberInSurah;
                                const isTafsirHere =
                                  tafsirOpen &&
                                  tafsirTarget?.surahNumber === realGroupSurah &&
                                  tafsirTarget?.ayahNumber === ayah.numberInSurah;
                                return (
                                  <span key={`${group.surahNumber}-${ayah.numberInSurah}`} className="contents">
                                    <span
                                      id={`mushaf-ayah-${group.surahNumber}-${ayah.numberInSurah}`}
                                      data-surah-num={group.surahNumber}
                                      data-surah-name={group.surahName}
                                      data-ayah-num={ayah.numberInSurah}
                                      data-ayah-page={ayah.page ?? currentPage}
                                      ref={isActiveAyah ? activeAyahRef : null}
                                      role="button"
                                      tabIndex={0}
                                      onClick={() =>
                                        handleAyahClick(
                                          group.surahNumber,
                                          group.surahName,
                                          group.ayahs,
                                          idx
                                        )
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          handleAyahClick(
                                            group.surahNumber,
                                            group.surahName,
                                            group.ayahs,
                                            idx
                                          );
                                        }
                                      }}
                                      title={`اضغط لتشغيل ${group.surahName} آية ${toArabicIndic(ayah.numberInSurah)} وعرض التفسير تحتها`}
                                      className={`inline cursor-pointer rounded-lg px-1 py-0.5 transition-colors ${
                                        isActiveAyah
                                          ? 'bg-[#14533C]/15 dark:bg-[#34A87E]/25 ring-1 ring-[#14533C]/35 dark:ring-[#66C7A3]/45'
                                          : bookmark?.surahNumber === group.surahNumber &&
                                            bookmark?.ayahNumber === ayah.numberInSurah &&
                                            ayah.numberInSurah > 1
                                          ? 'bg-[#FBF6EA] dark:bg-[#241E12] ring-2 ring-[#C9B382]/75'
                                          : 'hover:bg-[#9A7B3E]/12 dark:hover:bg-[#D9B96F]/10'
                                      }`}
                                    >
                                      <span
                                        className={
                                          hifzMode && !revealedAyahKeys[`${group.surahNumber}-${ayah.numberInSurah}`]
                                            ? 'blur-[7px] hover:blur-[2px] transition-[filter] duration-200 select-none'
                                            : 'transition-[filter] duration-200'
                                        }
                                      >
                                        {ayah.text}
                                      </span>{' '}
                                      <span
                                        className={`inline-flex items-center justify-center align-middle mx-1.5 select-none ${
                                          isActiveAyah
                                            ? 'text-[#14533C] dark:text-[#66C7A3] font-bold'
                                            : 'text-[#9A7B3E] dark:text-[#D9B96F]'
                                        }`}
                                        style={{ fontSize: `${Math.round(fontSize * 0.68)}px` }}
                                      >
                                        {isActiveAyah && isAudioPlaying && (
                                          <Volume2 className="w-4 h-4 ml-1 inline animate-pulse" />
                                        )}
                                        ﴿{toArabicIndic(ayah.numberInSurah)}﴾
                                      </span>{' '}
                                    </span>
                                    {isTafsirHere && (
                                      <div
                                        dir="rtl"
                                        className="block w-full my-3 text-right font-sans rounded-xl bg-white/95 dark:bg-[#101916] border border-[#14533C]/25 dark:border-[#5DC69F]/30 border-r-4 border-r-[#14533C] dark:border-r-[#66C7A3] p-4 shadow-sm space-y-1.5 animate-fade-in"
                                        style={{ fontSize: '14px', lineHeight: 1.75 }}
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <div className="flex items-center justify-between gap-3">
                                          <p className="text-xs font-semibold text-[#14533C] dark:text-[#66C7A3] inline-flex items-center gap-1.5">
                                            <BookText className="w-3.5 h-3.5 shrink-0" />
                                            <span>
                                              التفسير الميسّر · {group.surahName} · الآية {toArabicIndic(ayah.numberInSurah)}
                                            </span>
                                          </p>
                                          <button
                                            type="button"
                                            onClick={() => setTafsirOpen(false)}
                                            className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center shrink-0 text-[#575A55] dark:text-[#B4B9B3]"
                                            aria-label="إغلاق التفسير"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                        {tafsirLoading ? (
                                          <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                                            جارٍ تحميل التفسير الميسّر...
                                          </p>
                                        ) : tafsirError ? (
                                          <p className="text-xs text-amber-700 dark:text-amber-300">{tafsirError}</p>
                                        ) : (
                                          <p className="text-sm text-[#2F332E] dark:text-[#E2E6E1]">{tafsirText}</p>
                                        )}
                                      </div>
                                    )}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Page Turn Navigation */}
                    <div className="mt-10 pt-5 border-t border-[#9A7B3E]/30 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#9A7B3E]/40 text-xs font-medium hover:bg-[#9A7B3E]/10 disabled:opacity-35 transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                        <span>الصفحة السابقة</span>
                      </button>

                      <span className="text-xs opacity-75 tabular-nums">
                        {toArabicIndic(currentPage)} / {toArabicIndic(604)}
                      </span>

                      <button
                        type="button"
                        disabled={currentPage >= 604}
                        onClick={() => setCurrentPage((p) => Math.min(604, p + 1))}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#9A7B3E]/40 text-xs font-medium hover:bg-[#9A7B3E]/10 disabled:opacity-35 transition-colors"
                      >
                        <span>الصفحة التالية</span>
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                ) : (
                  /* Full Continuous Surah View */
                  <>
                    <div className="relative flex flex-col items-center text-center mb-6 pb-5 border-b border-[#9A7B3E]/35">
                      <div className="w-full max-w-md flex items-center justify-center gap-4">
                        <span className="flex-1 h-px bg-gradient-to-l from-[#9A7B3E]/60 to-transparent" />
                        <h2 className="font-editorial text-2xl sm:text-3xl font-bold tracking-normal">
                          {activeSurah.name}
                        </h2>
                        <span className="flex-1 h-px bg-gradient-to-r from-[#9A7B3E]/60 to-transparent" />
                      </div>
                      <p className="mt-2 text-xs opacity-70">
                        {activeSurah.revelationType} · عدد الآيات: {toArabicIndic(activeSurah.ayahCount)}
                        {activeSurah.ayahs[0]?.page
                          ? ` · يبدأ في صفحة ${toArabicIndic(activeSurah.ayahs[0].page)}`
                          : ''}
                      </p>
                      {activeSurah.ayahs.length > 0 && (
                        <p className="mt-2.5 text-[11px] text-[#14533C] dark:text-[#66C7A3] inline-flex items-center gap-1.5">
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>اضغط على أي آية للاستماع إليها بصوت {effectiveAyahReciter.name}</span>
                        </p>
                      )}
                    </div>

                    {loadingSurah && !activeSurah.ayahs.length ? (
                      <div className="py-16 text-center text-sm opacity-75">
                        جارٍ تحميل {activeSurah.name} كاملة بالرسم العثماني...
                      </div>
                    ) : activeSurah.ayahs.length === 0 ? (
                      <div className="py-12 text-center space-y-3">
                        <p className="text-sm opacity-80">
                          {fetchError ?? 'تعذّر تحميل هذه السورة الآن.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setLoadingSurah(true);
                            setFetchError(null);
                            void fetchSingleSurahFull(activeSurah.number)
                              .then((full) => {
                                setLoadedSurah(full);
                                setFetchError(null);
                              })
                              .catch(() => {
                                setFetchError('تعذّر تحميل هذه السورة الآن، تأكد من الاتصال بالإنترنت.');
                              })
                              .finally(() => setLoadingSurah(false));
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f]"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>إعادة المحاولة</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        {activeSurah.hasBismillah && (
                          <p
                            className="font-quran text-center mb-8 opacity-95"
                            style={{ fontSize: `${Math.round(fontSize * 0.96)}px` }}
                          >
                            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                          </p>
                        )}

                        <div
                          className="font-quran text-center sm:text-justify sm:[text-align-last:center] select-text"
                          style={{ fontSize: `${fontSize}px` }}
                          dir="rtl"
                        >
                          {activeSurah.ayahs.map((ayah, idx) => {
                            const realSurah = resolveRealSurahNumber(activeSurah.number);
                            const isActiveAyah =
                              currentTrack?.mode === 'ayah' &&
                              currentTrack.surahNumber === activeSurah.number &&
                              currentTrack.ayahNumber === ayah.numberInSurah;
                            const isTafsirHere =
                              tafsirOpen &&
                              tafsirTarget?.surahNumber === realSurah &&
                              tafsirTarget?.ayahNumber === ayah.numberInSurah;
                            return (
                              <span key={ayah.numberInSurah} className="contents">
                                <span
                                  id={`mushaf-ayah-${activeSurah.number}-${ayah.numberInSurah}`}
                                  data-surah-num={activeSurah.number}
                                  data-surah-name={activeSurah.name}
                                  data-ayah-num={ayah.numberInSurah}
                                  data-ayah-page={ayah.page ?? currentPage}
                                  ref={isActiveAyah ? activeAyahRef : null}
                                  role="button"
                                  tabIndex={0}
                                  onClick={() =>
                                    handleAyahClick(
                                      activeSurah.number,
                                      activeSurah.name,
                                      activeSurah.ayahs,
                                      idx
                                    )
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      handleAyahClick(
                                        activeSurah.number,
                                        activeSurah.name,
                                        activeSurah.ayahs,
                                        idx
                                      );
                                    }
                                  }}
                                  title={`اضغط لتشغيل الآية ${toArabicIndic(ayah.numberInSurah)} وعرض التفسير تحتها`}
                                  className={`inline cursor-pointer rounded-lg px-1 py-0.5 transition-colors ${
                                    isActiveAyah
                                      ? 'bg-[#14533C]/15 dark:bg-[#34A87E]/25 ring-1 ring-[#14533C]/35 dark:ring-[#66C7A3]/45'
                                      : bookmark?.surahNumber === activeSurah.number &&
                                        bookmark?.ayahNumber === ayah.numberInSurah &&
                                        ayah.numberInSurah > 1
                                      ? 'bg-[#FBF6EA] dark:bg-[#241E12] ring-2 ring-[#C9B382]/75'
                                      : 'hover:bg-[#9A7B3E]/12 dark:hover:bg-[#D9B96F]/10'
                                  }`}
                                >
                                  <span
                                    className={
                                      hifzMode && !revealedAyahKeys[`${activeSurah.number}-${ayah.numberInSurah}`]
                                        ? 'blur-[7px] hover:blur-[2px] transition-[filter] duration-200 select-none'
                                        : 'transition-[filter] duration-200'
                                    }
                                  >
                                    {ayah.text}
                                  </span>{' '}
                                  <span
                                    className={`inline-flex items-center justify-center align-middle mx-1.5 select-none ${
                                      isActiveAyah
                                        ? 'text-[#14533C] dark:text-[#66C7A3] font-bold'
                                        : 'text-[#9A7B3E] dark:text-[#D9B96F]'
                                    }`}
                                    style={{ fontSize: `${Math.round(fontSize * 0.68)}px` }}
                                    aria-label={`تشغيل آية ${ayah.numberInSurah}`}
                                  >
                                    {isActiveAyah && isAudioPlaying && (
                                      <Volume2 className="w-4 h-4 ml-1 inline animate-pulse" />
                                    )}
                                    ﴿{toArabicIndic(ayah.numberInSurah)}﴾
                                  </span>{' '}
                                </span>
                                {isTafsirHere && (
                                  <div
                                    dir="rtl"
                                    className="block w-full my-3 text-right font-sans rounded-xl bg-white/95 dark:bg-[#101916] border border-[#14533C]/25 dark:border-[#5DC69F]/30 border-r-4 border-r-[#14533C] dark:border-r-[#66C7A3] p-4 shadow-sm space-y-1.5 animate-fade-in"
                                    style={{ fontSize: '14px', lineHeight: 1.75 }}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="flex items-center justify-between gap-3">
                                      <p className="text-xs font-semibold text-[#14533C] dark:text-[#66C7A3] inline-flex items-center gap-1.5">
                                        <BookText className="w-3.5 h-3.5 shrink-0" />
                                        <span>
                                          التفسير الميسّر · {activeSurah.name} · الآية {toArabicIndic(ayah.numberInSurah)}
                                        </span>
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => setTafsirOpen(false)}
                                        className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center shrink-0 text-[#575A55] dark:text-[#B4B9B3]"
                                        aria-label="إغلاق التفسير"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                    {tafsirLoading ? (
                                      <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                                        جارٍ تحميل التفسير الميسّر...
                                      </p>
                                    ) : tafsirError ? (
                                      <p className="text-xs text-amber-700 dark:text-amber-300">{tafsirError}</p>
                                    ) : (
                                      <p className="text-sm text-[#2F332E] dark:text-[#E2E6E1]">{tafsirText}</p>
                                    )}
                                  </div>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </>
                    )}

                    {/* Bottom Surah Navigation & Actions */}
                    <div className="mt-10 pt-5 border-t border-[#9A7B3E]/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        {activeSurah.number > 1 && activeSurah.number <= 114 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSurahNum(activeSurah.number - 1);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#9A7B3E]/35 hover:bg-[#9A7B3E]/10"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                            <span>السورة السابقة</span>
                          </button>
                        )}
                        {activeSurah.number < 114 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSurahNum(activeSurah.number + 1);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#9A7B3E]/35 hover:bg-[#9A7B3E]/10"
                          >
                            <span>السورة التالية</span>
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {activeSurah.ayahs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const activeMatch =
                              currentTrack?.mode === 'ayah' &&
                              currentTrack.surahNumber === activeSurah.number &&
                              currentTrack.ayahNumber;
                            const chosenAyahNum = activeMatch
                              ? currentTrack.ayahNumber!
                              : activeSurah.ayahs[0]?.numberInSurah ?? 1;
                            const chosenText =
                              (activeMatch && currentTrack.ayahText
                                ? currentTrack.ayahText
                                : activeSurah.ayahs[0]?.text) ?? '';
                            const realSurah =
                              activeSurah.number === 1001 || activeSurah.number === 1002
                                ? 2
                                : activeSurah.number;
                            onOpenCardMaker(
                              chosenText,
                              `${activeSurah.name} · الآية ${toArabicIndic(chosenAyahNum)}`,
                              { surahNumber: realSurah, ayahNumbers: [chosenAyahNum] }
                            );
                          }}
                          className="inline-flex items-center gap-1.5 font-medium text-[#9A7B3E] dark:text-[#E2C27A] hover:underline"
                        >
                          <Palette className="w-3.5 h-3.5" />
                          <span>تصميم بطاقة بآية</span>
                        </button>
                      )}
                    </div>

                    {fetchError && activeSurah.ayahs.length > 0 && (
                      <p className="mt-3 text-xs text-amber-700 dark:text-amber-300 text-center">
                        {fetchError}
                      </p>
                    )}
                  </>
                )}
              </div>
            </article>
          </div>
        )
      ) : (
        /* Audio Reciters & Sheikhs Section (ALL Reciters + ALL 114 Surahs) */
        <div className="space-y-8">
          <section className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  اختر القارئ / الشيخ ({toArabicIndic(filteredReciters.length)} قارئ)
                </h2>
                <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                  {recitersLoading
                    ? 'جارٍ تحديث قائمة جميع قراء العالم الإسلامي...'
                    : 'القراء المميزون بالوسم «آية بآية» يعملون داخل المصحف وفي الفيديو بالصفحة الرئيسية.'}
                </p>
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:w-64">
                  <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={reciterSearch}
                    onChange={(e) => setReciterSearch(e.target.value)}
                    placeholder="ابحث باسم الشيخ أو القارئ..."
                    className="w-full pr-9 pl-3 py-2 rounded-lg bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 text-sm"
                  />
                </div>
                <button
                  type="button"
                  disabled={recitersLoading}
                  onClick={onRefreshReciters}
                  className="w-9 h-9 rounded-lg border border-[#181A18]/12 dark:border-white/12 bg-white dark:bg-[#121A17] flex items-center justify-center hover:bg-[#F4F1EA] dark:hover:bg-white/5 shrink-0 disabled:opacity-50"
                  title="تحديث قائمة القراء"
                  aria-label="تحديث قائمة القراء"
                >
                  <RefreshCw className={`w-4 h-4 ${recitersLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {recitersError && (
              <p className="text-xs text-amber-700 dark:text-amber-300">{recitersError}</p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {([
                { id: 'all', label: `الكل (${toArabicIndic(reciters.length)})` },
                { id: 'ayah', label: `يدعم تلاوة الآيات (${toArabicIndic(ayahSupportedReciters.length)})` },
                { id: 'murattal', label: 'مرتّل' },
                { id: 'mujawwad', label: 'مجوّد ومعلّم' },
              ] as { id: ReciterFilter; label: string }[]).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setReciterFilter(chip.id)}
                  className={`text-xs font-medium px-3.5 py-2 rounded-lg border transition-colors whitespace-nowrap ${
                    reciterFilter === chip.id
                      ? 'bg-[#14533C] text-white border-[#14533C]'
                      : 'bg-white dark:bg-[#121A17] border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3] hover:border-[#14533C]/40'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {displayedReciters.map((reciter) => {
                const isSelected = selectedReciter.id === reciter.id;
                return (
                  <button
                    key={reciter.id}
                    type="button"
                    onClick={() => onSelectReciter(reciter)}
                    className={`text-right rounded-2xl p-5 border transition-colors ${
                      isSelected
                        ? 'bg-[#14533C] text-white border-[#14533C] dark:bg-[#1E5C46] dark:border-[#5DC69F]/40'
                        : 'bg-white dark:bg-[#121A17] border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-editorial text-lg font-bold shrink-0 ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-[#14533C]/10 text-[#14533C] dark:bg-[#5DC69F]/15 dark:text-[#66C7A3]'
                        }`}
                      >
                        ق
                      </span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        {reciter.everyAyahFolder && (
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-md whitespace-nowrap ${
                              isSelected
                                ? 'bg-white/20 text-white'
                                : 'bg-[#14533C]/10 text-[#14533C] dark:bg-[#5DC69F]/15 dark:text-[#66C7A3]'
                            }`}
                          >
                            آية بآية
                          </span>
                        )}
                        <span
                          className={`text-xs truncate ${
                            isSelected ? 'text-white/80' : 'text-[#6B6E68] dark:text-[#9CA5A0]'
                          }`}
                        >
                          {reciter.country}
                        </span>
                      </div>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold leading-snug">{reciter.name}</h3>
                    <p
                      className={`mt-1 text-xs ${
                        isSelected ? 'text-white/75' : 'text-[#6B6E68] dark:text-[#9CA5A0]'
                      }`}
                    >
                      {reciter.style}
                    </p>
                  </button>
                );
              })}
            </div>

            {!normReciterQuery && filteredReciters.length > visibleRecitersCount && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleRecitersCount((c) => c + 36)}
                  className="px-5 py-2.5 rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/12 dark:border-white/12 text-sm font-medium text-[#14533C] dark:text-[#66C7A3] hover:bg-[#F4F1EA] dark:hover:bg-white/5 transition-colors"
                >
                  عرض المزيد من القراء ({toArabicIndic(filteredReciters.length - visibleRecitersCount)} متبقي)
                </button>
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#181A18]/8 dark:border-white/8">
              <div>
                <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  تلاوات {selectedReciter.name}
                </h2>
                <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                  متاح {toArabicIndic(filteredAudioSurahs.length)} سورة — اضغط على السورة للاستماع أو على أيقونة المصحف لفتحها.
                </p>
              </div>
              <div className="relative w-full sm:w-60">
                <Search className="w-4 h-4 text-[#8E928C] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={surahSearch}
                  onChange={(e) => setSurahSearch(e.target.value)}
                  placeholder="ابحث باسم أو رقم السورة..."
                  className="pr-9 pl-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/12 dark:border-white/12 text-sm w-full"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredAudioSurahs.map((surah) => {
                const trackUrl = buildSurahAudioUrl(selectedReciter, surah.number);
                const isActive = currentTrack?.url === trackUrl && currentTrack?.mode !== 'ayah';
                return (
                  <div
                    key={surah.number}
                    className={`flex items-center justify-between gap-2 px-3 py-3 rounded-xl border transition-colors ${
                      isActive
                        ? 'bg-[#14533C]/10 border-[#14533C]/40 dark:bg-[#5DC69F]/15 dark:border-[#5DC69F]/40'
                        : 'border-[#181A18]/8 dark:border-white/8 hover:bg-[#F8F6F1] dark:hover:bg-white/5'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (isActive) onTogglePlay();
                        else onPlayTrack(selectedReciter, surah.number, `سورة ${surah.name}`);
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 text-right"
                    >
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-[#14533C] text-white'
                            : 'bg-[#F1EEE7] dark:bg-white/10 text-[#181A18] dark:text-[#EAE7E1]'
                        }`}
                      >
                        {isActive && isAudioPlaying ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9] truncate">
                          سورة {surah.name}
                        </div>
                        <div className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                          {surah.revelationType} · {toArabicIndic(surah.ayahCount)} آية
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSubTab('mushaf');
                        openSurahInReader(surah.number);
                      }}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6B6E68] dark:text-[#9CA5A0] hover:bg-[#14533C]/10 hover:text-[#14533C] dark:hover:text-[#66C7A3] transition-colors shrink-0"
                      title={`فتح سورة ${surah.name} في المصحف`}
                      aria-label={`فتح سورة ${surah.name} في المصحف`}
                    >
                      <BookOpen className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
