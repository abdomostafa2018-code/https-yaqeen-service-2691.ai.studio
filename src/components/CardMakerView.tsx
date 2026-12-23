import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Video,
  Play,
  Pause,
  Image as ImageIcon,
  Check,
  Volume2,
  VolumeX,
  Upload,
  X,
  BookOpen,
  Film,
  Sparkles,
} from 'lucide-react';
import type { CardMakerPreset, ReciterInfo } from '../types';
import {
  buildAyahAudioUrl,
  FEATURED_VERSES,
  RECITERS,
  SURAH_AUDIO_LIST,
  toArabicIndic,
} from '../data/quranData';
import { fetchSingleSurahFull, getSurahFromDb } from '../utils/quranDb';
import {
  analyzeAudioBufferTiming,
  drawAnimatedVerseLines,
  drawAudioWaveBars,
  fetchPerAyahAcousticProfiles,
  fitWrappedVerseToBox,
  mapAudioProgressToSpeechProgress,
  mapSingleAyahToGlobalProgress,
  splitVerseIntoAyahTexts,
  type AcousticTimingProfile,
  type VerseMotionStyle,
} from '../utils/verseCanvasMotion';
import { speakArabicMale, toAudioProxyUrl } from '../utils/audioSpeech';
import { SCENE_IMAGES } from './VerseVideoPlayer';
import {
  CARD_ART_LIBRARY,
  VIDEO_SCENE_LIBRARY,
  drawProceduralCardArt,
  getCardArtById,
  type CardBgCategory,
  type VideoEffectId,
  type VideoSceneEntry,
} from '../utils/cardArtLibrary';
import { CardArtThumbnail } from './CardArtThumbnail';
import { saveCardAsImage } from '../utils/saveCardImage';

const MOTION_STYLES: { id: VerseMotionStyle; label: string }[] = [
  { id: 'karaoke', label: 'تظليل متدرّج' },
  { id: 'reveal', label: 'ظهور تدريجي' },
  { id: 'scroll', label: 'تمرير سينمائي' },
  { id: 'pulse', label: 'ثابت مع نبض' },
];

const GREETING_CARD_PRESETS: {
  id: string;
  label: string;
  text: string;
  source: string;
  bgId: string;
  theme: ColorThemeId;
  surahNumber?: number;
  ayahNumbers?: number[];
  customAudioUrl?: string;
}[] = [
  {
    id: 'greet-fitr',
    label: 'عيد الفطر',
    text: 'اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ لَا إِلَٰهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ وَلِلَّهِ الْحَمْدُ.',
    source: 'عيد الفطر المبارك · تقبّل الله طاعاتكم',
    bgId: 'eid-fitr-floral-img',
    theme: 'classic-gold',
    customAudioUrl: 'https://archive.org/download/eid-takbeerat/EidTakbeerat.mp3',
  },
  {
    id: 'greet-adha',
    label: 'عيد الأضحى',
    text: 'اللَّهُ أَكْبَرُ كَبِيرًا وَالْحَمْدُ لِلَّهِ كَثِيرًا وَسُبْحَانَ اللَّهِ بُكْرَةً وَأَصِيلًا.',
    source: 'عيد الأضحى المبارك · أعاده الله عليكم بالخير',
    bgId: 'eid-adha-court-img',
    theme: 'classic-gold',
    customAudioUrl: 'https://archive.org/download/eid-takbeerat/EidTakbeerat.mp3',
  },
  {
    id: 'greet-ramadan',
    label: 'رمضان مبارك',
    text: 'يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِن قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ',
    source: 'رمضان كريم · سورة البقرة ١٨٣',
    bgId: 'ramadan-crescent-img',
    theme: 'classic-gold',
    surahNumber: 2,
    ayahNumbers: [183],
  },
  {
    id: 'greet-ramadan-fanoos',
    label: 'ليلة القدر',
    text: 'إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ ۝ وَمَا أَدْرَاكَ مَا لَيْلَةُ الْقَدْرِ ۝ لَيْلَةُ الْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ',
    source: 'رمضان مبارك · سورة القدر ١-٣',
    bgId: 'ramadan-fanoos-img',
    theme: 'classic-gold',
    surahNumber: 97,
    ayahNumbers: [1, 2, 3],
  },
  {
    id: 'greet-jumuah',
    label: 'جمعة مباركة',
    text: 'إِذْ أَوَى الْفِتْيَةُ إِلَى الْكَهْفِ فَقَالُوا رَبَّنَا آتِنَا مِنْ لَدُنْكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا',
    source: 'يوم الجمعة المبارك · سورة الكهف ١٠',
    bgId: 'olive-img',
    theme: 'classic-gold',
    surahNumber: 18,
    ayahNumbers: [10],
  },
];

const VIDEO_EFFECTS: { id: VideoEffectId; label: string }[] = [
  { id: 'gold-dust', label: 'غبار ذهبي' },
  { id: 'stars', label: 'نجوم الليل' },
  { id: 'rain', label: 'زخات مطر' },
  { id: 'sunbeams', label: 'أشعة الفجر' },
  { id: 'none', label: 'بدون مؤثر' },
];

interface CardMakerViewProps {
  initialPreset?: CardMakerPreset | null;
  reciters: ReciterInfo[];
  selectedReciter: ReciterInfo;
  onSelectReciter: (reciter: ReciterInfo) => void;
  globalAudioPlaying?: boolean;
}

type AspectPreset = 'square' | 'story' | 'landscape';
type BgPresetId = string;

type ColorThemeId = 'classic-gold' | 'pure-ivory' | 'soft-sky' | 'emerald-ink' | 'warm-espresso';

const COLOR_THEMES: Record<
  ColorThemeId,
  { label: string; text: string; accent: string; sub: string; forLight: boolean }
> = {
  'classic-gold': {
    label: 'أبيض وذهبي',
    text: '#FAF7F0',
    accent: '#E2C27A',
    sub: 'rgba(241, 236, 224, 0.88)',
    forLight: false,
  },
  'pure-ivory': {
    label: 'عاجي هادئ',
    text: '#FFFFFF',
    accent: '#D9C7A1',
    sub: 'rgba(255, 255, 255, 0.86)',
    forLight: false,
  },
  'soft-sky': {
    label: 'أزرق سماوي',
    text: '#F4F8FB',
    accent: '#A9CEE6',
    sub: 'rgba(218, 234, 245, 0.88)',
    forLight: false,
  },
  'emerald-ink': {
    label: 'زمردي (للفاتح)',
    text: '#14382B',
    accent: '#8C6C2F',
    sub: '#4D5C54',
    forLight: true,
  },
  'warm-espresso': {
    label: 'حبر دافئ (للفاتح)',
    text: '#1D1A12',
    accent: '#8C6C2F',
    sub: '#575346',
    forLight: true,
  },
};

const ASPECT_DIMENSIONS: Record<AspectPreset, { w: number; h: number; label: string }> = {
  square: { w: 1080, h: 1080, label: 'مربع (1:1)' },
  story: { w: 1080, h: 1920, label: 'ستوري / ريلز (9:16)' },
  landscape: { w: 1280, h: 720, label: 'أفقي (16:9)' },
};

const BG_COUNTS = {
  quran: CARD_ART_LIBRARY.filter((b) => b.category === 'quran').length,
  ramadan: CARD_ART_LIBRARY.filter((b) => b.category === 'ramadan').length,
  eid: CARD_ART_LIBRARY.filter((b) => b.category === 'eid').length,
  all: CARD_ART_LIBRARY.length,
};

export function CardMakerView({
  initialPreset,
  reciters,
  selectedReciter,
  onSelectReciter,
  globalAudioPlaying = false,
}: CardMakerViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgsRef = useRef<Record<string, HTMLImageElement>>({});
  const customImgUrlRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recordStopRef = useRef<(() => void) | null>(null);

  const playableReciters = useMemo(() => {
    const filtered = reciters.filter((r) => Boolean(r.everyAyahFolder));
    return filtered.length > 0 ? filtered : RECITERS;
  }, [reciters]);

  const activeReciter = useMemo(() => {
    if (selectedReciter.everyAyahFolder) return selectedReciter;
    return playableReciters[0];
  }, [selectedReciter, playableReciters]);

  const defaultVerse = FEATURED_VERSES[0];

  const [text, setText] = useState(initialPreset?.text ?? defaultVerse.text);
  const [source, setSource] = useState(initialPreset?.source ?? defaultVerse.source);
  const [linkedSurahNum, setLinkedSurahNum] = useState<number | null>(
    initialPreset ? initialPreset.surahNumber ?? null : defaultVerse.surahNumber
  );
  const [linkedAyahNumbers, setLinkedAyahNumbers] = useState<number[]>(
    initialPreset ? initialPreset.ayahNumbers ?? [] : defaultVerse.ayahNumbers
  );
  const [customAudioUrl, setCustomAudioUrl] = useState<string | null>(null);

  // Full Quran Surah/Ayah picker state
  const [pickerSurahNum, setPickerSurahNum] = useState<number>(defaultVerse.surahNumber);
  const [pickerAyahFrom, setPickerAyahFrom] = useState<number>(defaultVerse.ayahNumbers[0]);
  const [pickerAyahTo, setPickerAyahTo] = useState<number>(defaultVerse.ayahNumbers[0]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);

  // Visual design state
  const [aspect, setAspect] = useState<AspectPreset>('square');
  const [bgId, setBgId] = useState<BgPresetId>('mountain-dawn-img');
  const [bgCategoryTab, setBgCategoryTab] = useState<'all' | CardBgCategory>('quran');
  const [videoCategoryTab, setVideoCategoryTab] = useState<'all' | CardBgCategory>('all');
  const [customBgName, setCustomBgName] = useState<string | null>(null);
  const [colorTheme, setColorTheme] = useState<ColorThemeId>('classic-gold');
  const [fontFamily, setFontFamily] = useState<'Amiri Quran' | 'Amiri' | 'IBM Plex Sans Arabic'>('Amiri Quran');
  const [fontSize, setFontSize] = useState(56);
  const [isBold, setIsBold] = useState(false);
  const [verticalOffset, setVerticalOffset] = useState(0); // -15..15 %
  const [overlayOpacity, setOverlayOpacity] = useState(44);
  const [showFrame, setShowFrame] = useState(true);
  const [showBismillah, setShowBismillah] = useState(false);
  const [showReciterName, setShowReciterName] = useState(true);
  const [showSoundwave, setShowSoundwave] = useState(true);
  const [showProgressLine, setShowProgressLine] = useState(true);
  const [showWatermark, setShowWatermark] = useState(true);
  const [motionStyle, setMotionStyle] = useState<VerseMotionStyle>('karaoke');
  const [videoEffect, setVideoEffect] = useState<VideoEffectId>('gold-dust');
  const [videoDurationSec, setVideoDurationSec] = useState<number>(6);

  // Audio playback state
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [volume, setVolume] = useState(0.9);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioQueueIdx, setAudioQueueIdx] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [syncOffsetSec, setSyncOffsetSec] = useState(0); // -1.5s .. +1.5s fine-tune nudge
  const [acousticReady, setAcousticReady] = useState(false);
  const usedFallbackRef = useRef(false);
  const usedProxyRef = useRef(false);
  const audioQueueIdxRef = useRef(0);
  audioQueueIdxRef.current = audioQueueIdx;
  const linkedAyahCountRef = useRef(1);
  linkedAyahCountRef.current = Math.max(1, linkedAyahNumbers.length);
  const perAyahProfilesRef = useRef<(AcousticTimingProfile | null)[]>([]);
  const smoothedEnergyRef = useRef(0);
  const syncOffsetRef = useRef(0);
  syncOffsetRef.current = syncOffsetSec;
  const speechProgressRef = useRef(0);
  const speechBoundarySeenRef = useRef(false);
  const speechStartedAtRef = useRef<number | null>(null);
  const speechEstimatedSecRef = useRef(8);
  const speechActiveRef = useRef(false);

  // Animation preview / Video export state
  const [isAnimating, setIsAnimating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [imgsReadyTick, setImgsReadyTick] = useState(0);

  const hasLinkedAudio =
    (linkedSurahNum !== null && linkedAyahNumbers.length > 0) || Boolean(customAudioUrl);
  const pickerSurahMeta = useMemo(
    () => SURAH_AUDIO_LIST.find((s) => s.number === pickerSurahNum) ?? SURAH_AUDIO_LIST[0],
    [pickerSurahNum]
  );

  // Sync incoming preset (from Home verse player, Mushaf, Hadith, Duas, Asma, Stories)
  useEffect(() => {
    if (!initialPreset) return;
    setText(initialPreset.text);
    setSource(initialPreset.source);
    const hasVerse = Boolean(initialPreset.surahNumber && initialPreset.ayahNumbers?.length);
    setLinkedSurahNum(hasVerse ? initialPreset.surahNumber! : null);
    setLinkedAyahNumbers(hasVerse ? initialPreset.ayahNumbers! : []);
    setCustomAudioUrl(null);
    if (hasVerse) {
      setPickerSurahNum(initialPreset.surahNumber!);
      setPickerAyahFrom(initialPreset.ayahNumbers![0]);
      setPickerAyahTo(initialPreset.ayahNumbers![initialPreset.ayahNumbers!.length - 1]);
    }
    setAudioQueueIdx(0);
    setAudioError(null);
    stopPreviewAudio();
  }, [initialPreset]);

  // Redraw once Amiri Quran web font finishes loading for exact canvas wrapping
  useEffect(() => {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready
        .then(() => setImgsReadyTick((t) => t + 1))
        .catch(() => undefined);
    }
  }, []);

  // Pre-analyze each ayah's real MP3 speech energy/pauses independently for exact word-for-word highlights
  useEffect(() => {
    let cancelled = false;
    perAyahProfilesRef.current = [];
    setAcousticReady(false);
    if (!hasLinkedAudio) return;

    const urls = customAudioUrl
      ? [customAudioUrl]
      : linkedSurahNum !== null
      ? linkedAyahNumbers
          .map((n) => buildAyahAudioUrl(activeReciter, linkedSurahNum, n, false))
          .filter((u): u is string => Boolean(u))
      : [];
    if (urls.length === 0) return;

    fetchPerAyahAcousticProfiles(urls).then((profiles) => {
      if (!cancelled && profiles.some(Boolean)) {
        perAyahProfilesRef.current = profiles;
        setAcousticReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [linkedSurahNum, linkedAyahNumbers, activeReciter, hasLinkedAudio, customAudioUrl]);

  // Preload all 14 real built-in scene photographs for offline use
  useEffect(() => {
    CARD_ART_LIBRARY.forEach((p) => {
      if (p.imgKey && !loadedImgsRef.current[p.id]) {
        const img = new Image();
        img.src = SCENE_IMAGES[p.imgKey];
        img.onload = () => {
          loadedImgsRef.current[p.id] = img;
          setImgsReadyTick((t) => t + 1);
        };
      }
    });
  }, []);

  const visibleBgItems = useMemo(
    () =>
      bgCategoryTab === 'all'
        ? CARD_ART_LIBRARY
        : CARD_ART_LIBRARY.filter((item) => item.category === bgCategoryTab),
    [bgCategoryTab]
  );

  const visibleVideoScenes = useMemo(
    () =>
      videoCategoryTab === 'all'
        ? VIDEO_SCENE_LIBRARY
        : VIDEO_SCENE_LIBRARY.filter((scene) => scene.category === videoCategoryTab),
    [videoCategoryTab]
  );

  // Auto-stop Card Maker audio if global bottom player starts playing
  useEffect(() => {
    if (globalAudioPlaying && isAudioPlaying) {
      stopPreviewAudio();
    }
  }, [globalAudioPlaying, isAudioPlaying]);

  // Cleanup audio & object URLs on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
      }
      if (customImgUrlRef.current) {
        URL.revokeObjectURL(customImgUrlRef.current);
      }
      recordStopRef.current?.();
    };
  }, []);

  const stopPreviewAudio = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    speechActiveRef.current = false;
    speechBoundarySeenRef.current = false;
    speechStartedAtRef.current = null;
    speechProgressRef.current = 0;
    setIsAudioPlaying(false);
  };

  const speakExactText = (spokenText: string) => {
    const cleaned = spokenText.replace(/[﴿﴾«»]/g, ' ').trim();
    if (!cleaned) return;
    speechEstimatedSecRef.current = Math.max(3, cleaned.length / 12.5);
    speechProgressRef.current = 0;
    speechBoundarySeenRef.current = false;
    speechStartedAtRef.current = performance.now();
    speechActiveRef.current = true;
    const utter = speakArabicMale(cleaned, {
      rate: 0.88,
      pitch: 0.88,
      volume: Math.max(0.1, Math.min(1, volume)),
      onStart: () => {
        speechStartedAtRef.current = performance.now();
        speechActiveRef.current = true;
        setIsAudioPlaying(true);
      },
      onBoundary: (charIdx, charLen) => {
        speechBoundarySeenRef.current = true;
        if (cleaned.length > 0 && typeof charIdx === 'number') {
          const ratio = Math.min(1, Math.max(0, (charIdx + (charLen || 0)) / cleaned.length));
          speechProgressRef.current = Math.max(speechProgressRef.current, ratio);
        }
      },
      onEnd: () => {
        speechProgressRef.current = 1;
        speechActiveRef.current = false;
        speechStartedAtRef.current = null;
        setIsAudioPlaying(false);
      },
      onError: () => {
        speechActiveRef.current = false;
        speechStartedAtRef.current = null;
        setIsAudioPlaying(false);
      },
    });
    if (!utter) {
      speechActiveRef.current = false;
      speechStartedAtRef.current = null;
      setIsAudioPlaying(false);
      setAudioError('لا يتوفر صوت رجالي مُثبّت على جهازك للنصوص الحرة (نمنع الصوت النسائي تلقائياً). اختر آية قرآنية لسماع صوت المقرئ الحقيقي.');
    }
  };

  const playCustomAudio = (rawUrl: string, useProxy = false) => {
    const audio = audioRef.current;
    if (!audio || !rawUrl) return;
    usedFallbackRef.current = false;
    usedProxyRef.current = useProxy;
    audioQueueIdxRef.current = 0;
    setAudioQueueIdx(0);
    setAudioError(null);
    audio.pause();
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.muted = volume <= 0.001;
    audio.src = useProxy ? toAudioProxyUrl(rawUrl) : rawUrl;
    try {
      audio.currentTime = 0;
    } catch {
      // ignore if metadata not yet loaded
    }
    audio.load();
    audio
      .play()
      .then(() => {
        setIsAudioPlaying(true);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        if (!useProxy) {
          playCustomAudio(rawUrl, true);
          return;
        }
        setIsAudioPlaying(false);
        setAudioError('تعذّر تشغيل المقطع الصوتي الآن (تأكد من الاتصال بالإنترنت).');
      });
  };

  const playQueueAyah = (
    index: number,
    useFallback = false,
    override?: { surahNumber: number; ayahNumbers: number[] },
    useProxy = false
  ) => {
    const targetSurah = override ? override.surahNumber : linkedSurahNum;
    const targetAyahs = override ? override.ayahNumbers : linkedAyahNumbers;
    if (targetSurah === null || targetAyahs.length === 0) return;
    const ayahNum = targetAyahs[index];
    if (!ayahNum) {
      setIsAudioPlaying(false);
      setAudioQueueIdx(0);
      return;
    }

    const rawUrl = buildAyahAudioUrl(activeReciter, targetSurah, ayahNum, useFallback);
    if (!rawUrl) {
      setAudioError('هذا القارئ لا يدعم تشغيل الآيات المنفردة — اختر قارئاً آخر.');
      setIsAudioPlaying(false);
      return;
    }
    const url = useProxy ? toAudioProxyUrl(rawUrl) : rawUrl;

    const audio = audioRef.current;
    if (!audio) return;

    usedFallbackRef.current = useFallback;
    usedProxyRef.current = useProxy;
    audioQueueIdxRef.current = index;
    setAudioQueueIdx(index);
    setAudioError(null);
    // Always start playback cleanly from byte/second 0 so highlight matches the very first word
    audio.pause();
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.muted = volume <= 0.001;
    audio.src = url;
    try {
      audio.currentTime = 0;
    } catch {
      // ignore if metadata not yet loaded
    }
    audio.load();
    audio
      .play()
      .then(() => {
        setIsAudioPlaying(true);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        if (!useProxy) {
          playQueueAyah(index, useFallback, override, true);
          return;
        }
        if (!useFallback && activeReciter.everyAyahFallbackFolder) {
          playQueueAyah(index, true, override, false);
          return;
        }
        setIsAudioPlaying(false);
        setAudioError('تعذّر تشغيل صوت الآية الآن (تأكد من الاتصال بالإنترنت).');
      });
  };

  // Wire audio element events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onEnded = () => {
      if (customAudioUrl) {
        setIsAudioPlaying(false);
        setAudioQueueIdx(0);
        return;
      }
      const nextIdx = audioQueueIdx + 1;
      if (nextIdx < linkedAyahNumbers.length) {
        playQueueAyah(nextIdx, false, undefined, false);
      } else {
        setIsAudioPlaying(false);
        setAudioQueueIdx(0);
      }
    };

    const onErr = () => {
      if (customAudioUrl) {
        if (!usedProxyRef.current) {
          playCustomAudio(customAudioUrl, true);
          return;
        }
        setIsAudioPlaying(false);
        setAudioError('تعذّر تحميل الصوت الآن — تأكد من الاتصال بالإنترنت.');
        return;
      }
      if (!usedProxyRef.current) {
        playQueueAyah(audioQueueIdx, usedFallbackRef.current, undefined, true);
        return;
      }
      if (!usedFallbackRef.current && activeReciter.everyAyahFallbackFolder) {
        playQueueAyah(audioQueueIdx, true, undefined, false);
        return;
      }
      setIsAudioPlaying(false);
      setAudioError('تعذّر تحميل التلاوة الصوتية لهذا القارئ الآن — جرّب قارئاً آخر أو تأكد من الاتصال بالإنترنت.');
    };

    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onErr);
    return () => {
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onErr);
    };
  }, [audioQueueIdx, linkedAyahNumbers, linkedSurahNum, activeReciter, customAudioUrl]);

  // Keep audio element volume synchronized with the real slider
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.muted = volume <= 0.001;
  }, [volume]);

  // Restart audio cleanly if user switches reciter while playing
  useEffect(() => {
    if (isAudioPlaying && !customAudioUrl && linkedSurahNum !== null && linkedAyahNumbers.length > 0) {
      playQueueAyah(0, false);
    }
  }, [activeReciter.id]);

  const handleToggleAudioPreview = () => {
    if (isAudioPlaying) {
      stopPreviewAudio();
      setIsAnimating(false);
      return;
    }
    setAudioEnabled(true);
    setAudioError(null);
    setIsAnimating(true);
    if (customAudioUrl) {
      audioQueueIdxRef.current = 0;
      setAudioQueueIdx(0);
      smoothedEnergyRef.current = 0;
      if (canvasRef.current) {
        drawFrame(canvasRef.current, 0, 0, true, 0);
      }
      playCustomAudio(customAudioUrl);
    } else if (hasLinkedAudio) {
      audioQueueIdxRef.current = 0;
      setAudioQueueIdx(0);
      smoothedEnergyRef.current = 0;
      if (canvasRef.current) {
        drawFrame(canvasRef.current, 0, 0, true, 0);
      }
      playQueueAyah(0, false);
    } else if (text.trim()) {
      speakExactText(text);
    }
  };

  // Load any Surah + Ayah range (up to 6 ayahs) from IndexedDB / API
  const handleLoadAyahFromQuran = async () => {
    setPickerLoading(true);
    setPickerError(null);
    const maxAyah = pickerSurahMeta.ayahCount;
    const start = Math.max(1, Math.min(maxAyah, pickerAyahFrom));
    const end = Math.max(start, Math.min(maxAyah, Math.min(start + 5, pickerAyahTo)));
    setPickerAyahFrom(start);
    setPickerAyahTo(end);

    try {
      let surah = await getSurahFromDb(pickerSurahNum);
      if (!surah || surah.isPartial || surah.ayahs.length < end) {
        surah = await fetchSingleSurahFull(pickerSurahNum);
      }
      const chosen = surah.ayahs.filter((a) => a.numberInSurah >= start && a.numberInSurah <= end);
      if (chosen.length === 0) throw new Error('empty');

      const combinedText =
        chosen.length === 1
          ? chosen[0].text
          : chosen.map((a) => `${a.text} ﴿${toArabicIndic(a.numberInSurah)}﴾`).join(' ');

      const srcLabel =
        chosen.length === 1
          ? `${surah.name} · الآية ${toArabicIndic(start)}`
          : `${surah.name} · الآيات ${toArabicIndic(start)}-${toArabicIndic(end)}`;

      stopPreviewAudio();
      setText(combinedText);
      setSource(srcLabel);
      setLinkedSurahNum(pickerSurahNum);
      setLinkedAyahNumbers(chosen.map((a) => a.numberInSurah));
      setCustomAudioUrl(null);
      setAudioQueueIdx(0);
      setAudioError(null);
      setStatusMessage('تم تحميل الآية وربطها بصوت المقرئ!');
      setTimeout(() => setStatusMessage(null), 2400);
    } catch {
      setPickerError('تعذّر تحميل نص الآية الآن (تأكد من الاتصال بالإنترنت إن لم تكن السورة محفوظة).');
    } finally {
      setPickerLoading(false);
    }
  };

  // Handle user uploading a custom background image
  const handleUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatusMessage('اختر ملف صورة صالح (JPG / PNG / WebP).');
      return;
    }
    if (customImgUrlRef.current) {
      URL.revokeObjectURL(customImgUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    customImgUrlRef.current = url;
    const img = new Image();
    img.onload = () => {
      loadedImgsRef.current['custom-img'] = img;
      setCustomBgName(file.name);
      setBgId('custom-img');
      if (colorTheme === 'emerald-ink' || colorTheme === 'warm-espresso') {
        setColorTheme('classic-gold');
      }
      setImgsReadyTick((t) => t + 1);
    };
    img.src = url;
    e.target.value = '';
  };

  const handleSelectBgPreset = (id: string) => {
    setBgId(id);
    const meta = getCardArtById(id);
    if (meta.isLight) {
      if (colorTheme !== 'emerald-ink' && colorTheme !== 'warm-espresso') {
        setColorTheme('emerald-ink');
      }
    } else if (colorTheme === 'emerald-ink' || colorTheme === 'warm-espresso') {
      setColorTheme('classic-gold');
    }
  };

  const handleSaveBrandedImage = async () => {
    const ok = await saveCardAsImage({
      title: 'يقين',
      text,
      source: source.trim() || undefined,
      filename: 'yaqeen-card-text',
    });
    if (ok) {
      setCopied(true);
      setStatusMessage('تم حفظ البطاقة كصورة بشعار يقين!');
      setTimeout(() => {
        setCopied(false);
        setStatusMessage(null);
      }, 2200);
    }
  };

  // Canvas drawing engine
  const drawFrame = (
    canvas: HTMLCanvasElement,
    progressNorm = 1,
    timeSec = 0,
    isMotionFrame = false,
    voiceEnergy = 0
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { w, h } = ASPECT_DIMENSIONS[aspect];
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const isCustom = bgId === 'custom-img';
    const artMeta = isCustom ? null : getCardArtById(bgId);
    const isLight = Boolean(artMeta?.isLight);
    const theme = COLOR_THEMES[colorTheme];

    // Base fill / procedural offline Islamic artwork background
    if (artMeta && !artMeta.imgKey) {
      drawProceduralCardArt(ctx, w, h, artMeta, timeSec, isMotionFrame);
    } else {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, artMeta?.palette[0] ?? '#0D211B');
      grad.addColorStop(1, artMeta?.palette[1] ?? '#08120F');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Real photo background with gentle cinematic Ken Burns zoom + subtle pan
      const img = loadedImgsRef.current[bgId];
      if (img && img.complete && img.naturalWidth > 0) {
        const zoom = isMotionFrame ? 1.04 + Math.sin(timeSec * 0.24) * 0.04 + progressNorm * 0.04 : 1.0;
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const canvasAspect = w / h;
        let dw = w;
        let dh = h;
        if (imgAspect > canvasAspect) {
          dh = h * zoom;
          dw = dh * imgAspect;
        } else {
          dw = w * zoom;
          dh = dw / imgAspect;
        }
        const panRangeX = isMotionFrame ? Math.max(0, (dw - w) * 0.4) : 0;
        const panRangeY = isMotionFrame ? Math.max(0, (dh - h) * 0.35) : 0;
        const panX = isMotionFrame ? Math.sin(timeSec * 0.21) * panRangeX : 0;
        const panY = isMotionFrame ? Math.cos(timeSec * 0.17) * panRangeY : 0;
        ctx.drawImage(img, (w - dw) / 2 + panX, (h - dh) / 2 + panY, dw, dh);
      }

      // Contrast scrim over photographs
      if (!isLight) {
        ctx.fillStyle = `rgba(6, 14, 12, ${(overlayOpacity / 100).toFixed(2)})`;
        ctx.fillRect(0, 0, w, h);
      }
    }

    // Atmospheric cinematic video effects during live preview / video export
    if (isMotionFrame && videoEffect !== 'none') {
      ctx.save();
      if (videoEffect === 'gold-dust') {
        for (let i = 0; i < 30; i++) {
          const px = (((i * 41) % 100) / 100 + Math.sin(timeSec * 0.35 + i) * 0.025 + 1) % 1;
          const py = (((i * 67) % 100) / 100 - (timeSec * 0.028 + i * 0.011)) % 1;
          const safeY = py < 0 ? py + 1 : py;
          const radius = 1.8 + (i % 4) * 0.9;
          const twinkle = 0.28 + 0.32 * Math.sin(timeSec * 1.9 + i * 1.7);
          ctx.beginPath();
          ctx.arc(px * w, safeY * h, radius, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(154,123,62,${(twinkle * 0.65).toFixed(2)})`
            : `rgba(232,203,130,${twinkle.toFixed(2)})`;
          ctx.fill();
        }
      } else if (videoEffect === 'stars') {
        for (let i = 0; i < 42; i++) {
          const sx = (((i * 73 + 17) % 100) / 100) * w;
          const sy = (((i * 39 + 11) % 86) / 100) * h;
          const pulse = 0.2 + 0.78 * Math.pow(Math.max(0, Math.sin(timeSec * (1.2 + (i % 4) * 0.45) + i * 2.1)), 2);
          const r = 1.2 + (i % 3) * 0.85;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(140,108,47,${(pulse * 0.45).toFixed(2)})`
            : `rgba(255,244,214,${(pulse * 0.88).toFixed(2)})`;
          ctx.fill();
          if (i % 6 === 0 && pulse > 0.65) {
            ctx.strokeStyle = isLight ? 'rgba(140,108,47,0.3)' : 'rgba(255,244,214,0.55)';
            ctx.lineWidth = 1;
            const len = r * 4.2;
            ctx.beginPath();
            ctx.moveTo(sx - len, sy);
            ctx.lineTo(sx + len, sy);
            ctx.moveTo(sx, sy - len);
            ctx.lineTo(sx, sy + len);
            ctx.stroke();
          }
        }
      } else if (videoEffect === 'rain') {
        ctx.strokeStyle = isLight ? 'rgba(20,83,60,0.22)' : 'rgba(218,236,245,0.34)';
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        for (let i = 0; i < 48; i++) {
          const speed = 0.55 + (i % 5) * 0.14;
          const rawY = (((i * 53) % 100) / 100 + timeSec * speed) % 1.15 - 0.1;
          const rawX = (((i * 29) % 100) / 100 - timeSec * speed * 0.12 + 2) % 1.1 - 0.05;
          const len = 26 + (i % 4) * 14;
          const x1 = rawX * w;
          const y1 = rawY * h;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x1 - len * 0.22, y1 + len);
          ctx.stroke();
        }
      } else if (videoEffect === 'sunbeams') {
        const shift = Math.sin(timeSec * 0.45) * (w * 0.08);
        for (let i = 0; i < 3; i++) {
          const bx = w * (0.2 + i * 0.3) + shift * (i % 2 === 0 ? 1 : -0.7);
          const alpha = 0.08 + 0.05 * Math.sin(timeSec * 0.8 + i * 1.9);
          const beamGrad = ctx.createLinearGradient(bx, 0, bx - w * 0.18, h * 0.92);
          beamGrad.addColorStop(0, isLight ? `rgba(212,175,95,${(alpha * 1.4).toFixed(3)})` : `rgba(248,224,158,${(alpha * 1.8).toFixed(3)})`);
          beamGrad.addColorStop(1, 'rgba(248,224,158,0)');
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(bx - 55, 0);
          ctx.lineTo(bx + 75, 0);
          ctx.lineTo(bx - w * 0.08 + 140, h);
          ctx.lineTo(bx - w * 0.08 - 160, h);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Ornamental Double Frame + corner accents
    if (showFrame) {
      const pad = Math.round(Math.min(w, h) * 0.055);
      ctx.strokeStyle = isLight ? 'rgba(140, 108, 47, 0.45)' : 'rgba(226, 194, 122, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
      ctx.lineWidth = 1;
      ctx.strokeRect(pad + 12, pad + 12, w - (pad + 12) * 2, h - (pad + 12) * 2);

      // Subtle diamond corner ornaments
      const cLen = 14;
      const corners = [
        [pad, pad],
        [w - pad, pad],
        [pad, h - pad],
        [w - pad, h - pad],
      ];
      ctx.fillStyle = isLight ? 'rgba(140, 108, 47, 0.55)' : 'rgba(226, 194, 122, 0.65)';
      corners.forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - cLen / 2);
        ctx.lineTo(cx + cLen / 2, cy);
        ctx.lineTo(cx, cy + cLen / 2);
        ctx.lineTo(cx - cLen / 2, cy);
        ctx.closePath();
        ctx.fill();
      });
    }

    // Smooth fade-in
    const fadeIn = isMotionFrame ? Math.min(1, timeSec * 1.8 + 0.25) : 1;
    const scaleFactor = w / 1080;
    const framePad = Math.round(Math.min(w, h) * 0.055);
    const innerEdge = showFrame ? framePad + 14 : Math.round(Math.min(w, h) * 0.045);
    const safeInnerW = w - (innerEdge + Math.round(w * 0.04)) * 2;

    // Reserve exact vertical zones so verse text NEVER hits Bismillah, source, reciter, wave, or gold border!
    const topZoneBottom = innerEdge + Math.round(h * (showBismillah ? 0.145 : 0.048));
    const hasFooterLine = Boolean(source.trim()) || (showReciterName && hasLinkedAudio);
    const bottomReserve =
      innerEdge +
      (showWatermark ? Math.round(Math.min(w, h) * 0.068) : 14) +
      (showSoundwave && isMotionFrame ? Math.round(48 * scaleFactor) : 0) +
      (hasFooterLine ? Math.round(108 * scaleFactor) : 0) +
      Math.round(h * 0.025);

    const safeTopY = topZoneBottom;
    const safeBottomY = Math.max(safeTopY + 120, h - bottomReserve);
    const safeBoxH = safeBottomY - safeTopY;
    const maxOffsetPx = Math.max(0, safeBoxH * 0.12);
    const offsetPx = (verticalOffset / 15) * maxOffsetPx;
    const centerY = (safeTopY + safeBottomY) / 2 + offsetPx;

    ctx.save();
    ctx.globalAlpha = fadeIn;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';

    if (showBismillah) {
      const bisSize = Math.max(20, Math.min(Math.round(fontSize * 0.56 * scaleFactor), Math.round(h * 0.044)));
      ctx.font = `400 ${bisSize}px "Amiri Quran", "Amiri", serif`;
      ctx.fillStyle = theme.accent;
      ctx.fillText('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', w / 2, innerEdge + Math.round(h * 0.078));
    }

    // Auto-fit verse strictly inside the safe inner border box!
    const desiredFontPx = Math.round(fontSize * scaleFactor);
    const minFontPx = Math.max(20, Math.round(Math.min(w, h) * 0.026));
    const fitted = fitWrappedVerseToBox({
      ctx,
      text,
      fontFamily,
      isBold,
      maxFontSize: desiredFontPx,
      minFontSize: minFontPx,
      boxWidth: safeInnerW,
      boxHeight: safeBoxH,
      lineHeightRatio: 1.82,
      style: motionStyle,
    });
    ctx.font = `${isBold ? 700 : 400} ${fitted.fontSize}px "${fontFamily}", serif`;

    // Always clip cleanly inside the safe inner box when scrolling (or tight bounds)
    const shouldClipScroll = isMotionFrame && motionStyle === 'scroll' && fitted.lines.length > 2;
    if (shouldClipScroll) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(innerEdge + 6, safeTopY - 4, w - (innerEdge + 6) * 2, safeBoxH + 8);
      ctx.clip();
    }

    const effectiveEnergy = isMotionFrame ? voiceEnergy : 0;
    const verseBounds = drawAnimatedVerseLines({
      ctx,
      lines: fitted.lines,
      spaceWidth: fitted.spaceWidth,
      centerX: w / 2,
      centerY,
      lineHeight: fitted.lineHeight,
      progressNorm,
      timeSec,
      voiceEnergy: effectiveEnergy,
      style: motionStyle,
      textColor: theme.text,
      accentColor: theme.accent,
      isLight,
      isMotionActive: isMotionFrame,
    });

    if (shouldClipScroll) {
      ctx.restore();
    }

    // Anchor footer neatly beneath the safe box (never overlapping the verse or bottom gold frame)
    let cursorY = shouldClipScroll
      ? Math.min(safeBottomY + Math.round(14 * scaleFactor), centerY + fitted.lineHeight * 1.45)
      : Math.min(safeBottomY + Math.round(12 * scaleFactor), verseBounds.bottomY + Math.round(22 * scaleFactor));

    const maxFooterY = h - innerEdge - (showWatermark ? Math.round(Math.min(w, h) * 0.055) : 18);

    // Source divider & label
    if (source.trim()) {
      const ruleY = Math.min(maxFooterY - Math.round(52 * scaleFactor), cursorY);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 54 * scaleFactor, ruleY);
      ctx.lineTo(w / 2 + 54 * scaleFactor, ruleY);
      ctx.stroke();

      const srcFontPx = Math.max(16, Math.round(26 * scaleFactor));
      ctx.font = `500 ${srcFontPx}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.fillStyle = theme.sub;
      ctx.fillText(source, w / 2, ruleY + Math.round(38 * scaleFactor));
      cursorY = ruleY + Math.round(54 * scaleFactor);
    }

    // Optional Reciter attribution when a verse is linked
    if (showReciterName && hasLinkedAudio) {
      const recY = Math.min(maxFooterY - (showSoundwave && isMotionFrame ? Math.round(42 * scaleFactor) : 8), cursorY + Math.round(18 * scaleFactor));
      ctx.font = `400 ${Math.max(13, Math.round(21 * scaleFactor))}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.fillStyle = theme.accent;
      ctx.fillText(`بصوت ${activeReciter.name}`, w / 2, recY);
      cursorY = recY + Math.round(30 * scaleFactor);
    }

    // Minimal audio-reactive golden soundwave bars
    if (showSoundwave && isMotionFrame) {
      const waveY = Math.min(maxFooterY - Math.round(14 * scaleFactor), cursorY + Math.round(16 * scaleFactor));
      drawAudioWaveBars(
        ctx,
        w / 2,
        waveY,
        Math.min(w * 0.4, 310 * scaleFactor),
        Math.round(30 * scaleFactor),
        theme.accent,
        timeSec,
        effectiveEnergy,
        25
      );
    }

    // Quiet Brand Signature
    if (showWatermark) {
      ctx.font = `600 ${Math.max(15, Math.round(22 * scaleFactor))}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.fillStyle = theme.accent;
      ctx.fillText('يقين', w / 2, h - innerEdge - Math.round(Math.min(w, h) * 0.022));
    }

    ctx.restore();

    // Minimal golden progress line at bottom during motion/audio
    if (showProgressLine && isMotionFrame) {
      const barY = h - framePad + 16;
      const barW = w - framePad * 2;
      ctx.fillStyle = isLight ? 'rgba(140, 108, 47, 0.2)' : 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(framePad, barY, barW, 4);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(framePad + barW * (1 - progressNorm), barY, barW * progressNorm, 4);
    }
  };

  // Static redraw when settings change
  useEffect(() => {
    if (isAnimating || isRecording) return;
    if (canvasRef.current) drawFrame(canvasRef.current, 1, 0, false);
  }, [
    text,
    source,
    aspect,
    bgId,
    colorTheme,
    fontFamily,
    fontSize,
    isBold,
    verticalOffset,
    overlayOpacity,
    showFrame,
    showBismillah,
    showReciterName,
    showSoundwave,
    showProgressLine,
    showWatermark,
    motionStyle,
    videoEffect,
    hasLinkedAudio,
    activeReciter.name,
    imgsReadyTick,
    isAnimating,
    isRecording,
  ]);

  // Live animation preview loop (silky 60fps direct audio-element tracking!)
  useEffect(() => {
    if (!isAnimating || isRecording) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const sec = (now - start) / 1000;
      const audio = audioRef.current;
      // Lock progress at 0 while linked audio is loading/buffering so verse highlight never jumps ahead mid-ayah
      let pNorm = audioEnabled && hasLinkedAudio ? 0 : (sec % videoDurationSec) / videoDurationSec;
      let targetEnergy = audioEnabled && hasLinkedAudio ? 0.08 : 0.25 + 0.18 * Math.sin(sec * 2.6) * Math.sin(sec * 1.1);

      const audioReady =
        isAudioPlaying &&
        audio &&
        !audio.paused &&
        audio.currentTime > 0.01 &&
        audio.readyState >= 2 &&
        Number.isFinite(audio.duration) &&
        audio.duration > 0;

      if (audioReady) {
        const ayahTexts = customAudioUrl
          ? [text]
          : splitVerseIntoAyahTexts(text, linkedAyahCountRef.current);

        const safeCurrentTime = Math.max(0, Math.min(audio.duration, audio.currentTime || 0));
        const mapped = mapSingleAyahToGlobalProgress({
          ayahIndex: customAudioUrl ? 0 : audioQueueIdxRef.current,
          ayahCurrentTime: safeCurrentTime,
          ayahDuration: audio.duration,
          ayahTexts,
          ayahProfile: perAyahProfilesRef.current[customAudioUrl ? 0 : audioQueueIdxRef.current] ?? null,
          syncOffsetSec: syncOffsetRef.current,
        });
        pNorm = mapped.speechProgress;
        targetEnergy =
          mapped.envelopeEnergy !== null
            ? mapped.envelopeEnergy
            : 0.38 + 0.3 * Math.abs(Math.sin(sec * 3.8)) * Math.abs(Math.cos(sec * 1.9));
      } else if (speechActiveRef.current) {
        // Track male speechSynthesis STRICTLY by onboundary; only estimate if browser hasn't fired onboundary after 0.6s
        const elapsedSpoken =
          speechStartedAtRef.current !== null ? (now - speechStartedAtRef.current) / 1000 : 0;
        const estRatio = Math.min(0.98, elapsedSpoken / Math.max(2, speechEstimatedSecRef.current));
        if (speechBoundarySeenRef.current) {
          pNorm = speechProgressRef.current;
        } else {
          pNorm = elapsedSpoken > 0.6 ? estRatio : 0;
        }
        targetEnergy = 0.36 + 0.25 * Math.abs(Math.sin(sec * 4.1));
      }

      smoothedEnergyRef.current += (targetEnergy - smoothedEnergyRef.current) * 0.18;

      if (canvasRef.current) {
        drawFrame(canvasRef.current, pNorm, sec, true, smoothedEnergyRef.current);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [
    isAnimating,
    isRecording,
    isAudioPlaying,
    videoDurationSec,
    text,
    source,
    aspect,
    bgId,
    colorTheme,
    fontFamily,
    fontSize,
    isBold,
    verticalOffset,
    overlayOpacity,
    showFrame,
    showBismillah,
    showReciterName,
    showSoundwave,
    showProgressLine,
    showWatermark,
    motionStyle,
    videoEffect,
    hasLinkedAudio,
    audioEnabled,
    activeReciter.name,
  ]);

  const handleDownloadPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawFrame(canvas, 1, 0, false);
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `yaqeen-card-${Date.now()}.png`;
    a.click();
    setStatusMessage('تم تحميل الصورة بجودة عالية!');
    setTimeout(() => setStatusMessage(null), 2600);
  };

  // Fetch and concatenate EveryAyah MP3 buffers for clean embedded audio video export
  const loadRecitationAudioBuffer = async (
    ctx: AudioContext
  ): Promise<{ buffer: AudioBuffer; ayahDurations: number[] } | null> => {
    if (!hasLinkedAudio) return null;

    if (customAudioUrl) {
      for (const candidate of [customAudioUrl, toAudioProxyUrl(customAudioUrl)]) {
        try {
          const res = await fetch(candidate, { mode: 'cors' });
          if (res.ok) {
            const raw = await res.arrayBuffer();
            const buf = await ctx.decodeAudioData(raw.slice(0));
            return { buffer: buf, ayahDurations: [buf.duration] };
          }
        } catch {
          // try proxy
        }
      }
      return null;
    }

    if (linkedSurahNum === null) return null;
    const decoded: AudioBuffer[] = [];
    for (const ayahNum of linkedAyahNumbers) {
      const primaryUrl = buildAyahAudioUrl(activeReciter, linkedSurahNum, ayahNum, false);
      const fallbackUrl = buildAyahAudioUrl(activeReciter, linkedSurahNum, ayahNum, true);
      const candidates = [
        ...(primaryUrl ? [primaryUrl, toAudioProxyUrl(primaryUrl)] : []),
        ...(fallbackUrl && fallbackUrl !== primaryUrl ? [fallbackUrl, toAudioProxyUrl(fallbackUrl)] : []),
      ];
      let raw: ArrayBuffer | null = null;

      for (const candidate of candidates) {
        try {
          const res = await fetch(candidate, { mode: 'cors' });
          if (res.ok) {
            raw = await res.arrayBuffer();
            break;
          }
        } catch {
          raw = null;
        }
      }
      if (!raw) return null;
      const buf = await ctx.decodeAudioData(raw.slice(0));
      decoded.push(buf);
    }

    if (decoded.length === 0) return null;
    const ayahDurations = decoded.map((b) => b.duration);
    if (decoded.length === 1) return { buffer: decoded[0], ayahDurations };

    const sampleRate = decoded[0].sampleRate;
    const channels = Math.max(...decoded.map((b) => b.numberOfChannels));
    const totalLength = decoded.reduce((sum, b) => sum + b.length, 0);
    const merged = ctx.createBuffer(channels, totalLength, sampleRate);

    let offset = 0;
    for (const buf of decoded) {
      for (let ch = 0; ch < channels; ch++) {
        const srcCh = buf.getChannelData(Math.min(ch, buf.numberOfChannels - 1));
        merged.getChannelData(ch).set(srcCh, offset);
      }
      offset += buf.length;
    }
    return { buffer: merged, ayahDurations };
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setStatusMessage('متصفحك الحالي لا يدعم تصدير الفيديو المباشر، يمكنك تحميل الصورة.');
      return;
    }

    stopPreviewAudio();
    setIsAnimating(false);
    setIsRecording(true);
    setRecordProgress(0);

    let audioBuffer: AudioBuffer | null = null;
    let exportProfile: AcousticTimingProfile | null = null;
    let audioCtx: AudioContext | null = null;
    let audioSource: AudioBufferSourceNode | null = null;
    let analyser: AnalyserNode | null = null;
    let timeData: Uint8Array<ArrayBuffer> | null = null;
    let usedEmbeddedAudio = false;

    const canvasStream = canvas.captureStream(30);
    const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

    if (audioEnabled && hasLinkedAudio) {
      setStatusMessage('جارٍ تحميل صوت المقرئ وتحليل الوقفات الصوتية...');
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx = new AudioCtx();
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume();
        }
        audioCtxRef.current = audioCtx;
        const loaded = await loadRecitationAudioBuffer(audioCtx);
        if (loaded) {
          audioBuffer = loaded.buffer;
          exportProfile = analyzeAudioBufferTiming(loaded.buffer, loaded.ayahDurations);
          const dest = audioCtx.createMediaStreamDestination();
          audioSource = audioCtx.createBufferSource();
          audioSource.buffer = audioBuffer;
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          timeData = new Uint8Array(new ArrayBuffer(analyser.fftSize));

          audioSource.connect(analyser);
          analyser.connect(dest);
          analyser.connect(audioCtx.destination);
          dest.stream.getAudioTracks().forEach((t) => tracks.push(t));
          usedEmbeddedAudio = true;
        }
      } catch {
        usedEmbeddedAudio = false;
      }
    }

    const durationMs = audioBuffer
      ? Math.max(3000, Math.round((audioBuffer.duration + 0.7) * 1000))
      : videoDurationSec * 1000;
    const activeAudioDurationMs = audioBuffer ? audioBuffer.duration * 1000 : durationMs;

    setStatusMessage(
      usedEmbeddedAudio
        ? `جارٍ تسجيل الفيديو والآية تتحرك مع صوت ${activeReciter.name}...`
        : audioEnabled && hasLinkedAudio
        ? 'تعذّر دمج الصوت مباشرةً — جارٍ تصدير الفيديو المتحرك...'
        : `جارٍ تجهيز وتصدير مقطع الفيديو (${Math.round(durationMs / 1000)} ثوانٍ)...`
    );

    const combinedStream = new MediaStream(tracks);
    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';

    const recorder = new MediaRecorder(combinedStream, { mimeType });
    const chunks: Blob[] = [];
    let cancelled = false;
    let rafId = 0;

    recordStopRef.current = () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      try {
        audioSource?.stop();
      } catch {
        // ignore
      }
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
    };

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      try {
        audioCtx?.close().catch(() => undefined);
      } catch {
        // ignore
      }
      recordStopRef.current = null;

      if (!cancelled) {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `yaqeen-video-${Date.now()}.webm`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        setRecordProgress(100);
        setStatusMessage(
          usedEmbeddedAudio
            ? 'تم تصدير الفيديو والآية متحركة بصوت المقرئ بنجاح!'
            : 'تم تصدير وتحميل مقطع الفيديو بنجاح!'
        );
        setTimeout(() => setStatusMessage(null), 3500);
      }
      setIsRecording(false);
    };

    const startTime = performance.now();
    let recEnergy = 0;
    recorder.start();
    if (audioSource) {
      audioSource.start(0);
    }

    const step = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      const recProgressNorm = Math.min(1, elapsed / durationMs);
      const rawAudioNorm = Math.min(1, elapsed / Math.max(1, activeAudioDurationMs));
      const { speechProgress } = mapAudioProgressToSpeechProgress(
        rawAudioNorm,
        exportProfile,
        syncOffsetRef.current,
        activeAudioDurationMs / 1000
      );
      setRecordProgress(Math.round(recProgressNorm * 100));

      let targetEnergy = 0.25;
      if (analyser && timeData) {
        analyser.getByteTimeDomainData(timeData);
        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const norm = (timeData[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / timeData.length);
        targetEnergy = Math.min(1, rms * 4.4);
      }
      recEnergy += (targetEnergy - recEnergy) * 0.22;

      drawFrame(canvas, speechProgress, elapsed / 1000, true, recEnergy);
      if (elapsed < durationMs) {
        rafId = requestAnimationFrame(step);
      } else {
        try {
          audioSource?.stop();
        } catch {
          // ignore
        }
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }
    };
    rafId = requestAnimationFrame(step);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <audio ref={audioRef} preload="none" />

      <div className="pb-5 border-b border-[#181A18]/10 dark:border-white/10">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
          صانع البطاقات والفيديو الديني
        </h1>
        <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
          اختر أي آية من المصحف أو اكتب دعاءً، اختر المقرئ لتشغيل التلاوة داخل المعاينة والفيديو، وخصّص الخلفية والألوان ثم حمّل التصميم.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 sm:p-6 space-y-5">
          {/* Reciter & Audio Playback Box */}
          <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#8C6C2F] dark:text-[#E2C27A]">
                صوت المقرئ للآية والفيديو
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = !audioEnabled;
                  setAudioEnabled(next);
                  if (!next) stopPreviewAudio();
                }}
                className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-md border transition-colors ${
                  audioEnabled
                    ? 'bg-[#14533C] text-white border-[#14533C]'
                    : 'bg-white dark:bg-[#12100B] text-[#6B6E68] border-[#C9B382]/40'
                }`}
              >
                {audioEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                <span>{audioEnabled ? 'الصوت مفعّل' : 'مكتوم'}</span>
              </button>
            </div>

            <select
              value={activeReciter.id}
              onChange={(e) => {
                const rec = playableReciters.find((r) => r.id === e.target.value);
                if (rec) onSelectReciter(rec);
              }}
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#12100B] border border-[#C9B382]/40 text-xs sm:text-sm text-[#181A18] dark:text-[#F2EFE9]"
              aria-label="اختيار المقرئ"
            >
              {playableReciters.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isRecording || !text.trim()}
                onClick={handleToggleAudioPreview}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors disabled:opacity-45 ${
                  isAudioPlaying
                    ? 'bg-[#9A7B3E] text-white hover:bg-[#846832]'
                    : 'bg-[#14533C] text-white hover:bg-[#0f422f]'
                }`}
              >
                {isAudioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>
                  {isAudioPlaying
                    ? 'إيقاف الصوت'
                    : hasLinkedAudio
                    ? 'تشغيل الآية مع الحركة'
                    : 'تشغيل نطق النص مع الحركة'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2.5 rounded-lg bg-white/80 dark:bg-[#12100B] border border-[#C9B382]/35 px-3 py-2">
              <button
                type="button"
                onClick={() => setVolume((v) => (v > 0.01 ? 0 : 0.9))}
                className="text-[#8C6C2F] dark:text-[#E2C27A]"
                aria-label={volume <= 0.01 ? 'إلغاء الكتم' : 'كتم الصوت'}
              >
                {volume <= 0.01 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (audioRef.current) {
                    audioRef.current.volume = v;
                    audioRef.current.muted = v <= 0.001;
                  }
                }}
                className="flex-1 accent-[#14533C] cursor-pointer"
                aria-label="مستوى صوت الفيديو"
              />
              <span className="text-[11px] font-medium tabular-nums text-[#6B6E68] dark:text-[#BDB49F] w-9 text-left">
                {Math.round(volume * 100)}%
              </span>
            </div>

            <div className="pt-1">
              <p className="text-[11px] font-medium text-[#6B6E68] dark:text-[#BDB49F] mb-1.5">
                حركة الآية مع صوت القارئ
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {MOTION_STYLES.map((ms) => (
                  <button
                    key={ms.id}
                    type="button"
                    onClick={() => setMotionStyle(ms.id)}
                    className={`text-[11px] py-1.5 px-2 rounded-lg border transition-colors ${
                      motionStyle === ms.id
                        ? 'bg-[#14533C] text-white border-[#14533C]'
                        : 'bg-white dark:bg-[#12100B] border-[#C9B382]/35 text-[#4F4736] dark:text-[#DFD5BE] hover:border-[#14533C]/40'
                    }`}
                  >
                    {ms.label}
                  </button>
                ))}
              </div>
            </div>

            {hasLinkedAudio && (
              <div className="pt-2 border-t border-[#C9B382]/30 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#6B6E68] dark:text-[#BDB49F]">
                  <span>مزامنة الكلمات مع الصوت</span>
                  <span className="tabular-nums font-medium text-[#14533C] dark:text-[#66C7A3]">
                    {syncOffsetSec === 0
                      ? acousticReady
                        ? 'مضبوطة تلقائياً'
                        : 'تلقائي'
                      : `${syncOffsetSec > 0 ? `+${syncOffsetSec.toFixed(1)}` : syncOffsetSec.toFixed(1)} ث`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-[#6B6E68]">تأخير</span>
                  <input
                    type="range"
                    min={-1.5}
                    max={1.5}
                    step={0.1}
                    value={syncOffsetSec}
                    onChange={(e) => setSyncOffsetSec(Number(e.target.value))}
                    className="flex-1 accent-[#14533C]"
                    aria-label="ضبط مزامنة الكلمات مع الصوت"
                  />
                  <span className="text-[10px] text-[#6B6E68]">تقديم</span>
                </div>
              </div>
            )}

            {!hasLinkedAudio && (
              <p className="text-[11px] text-[#6B6E68] dark:text-[#BDB49F]">
                النص الحالي مخصّص (دعاء/حديث) — اختر آية من المصحف أو المختارات أدناه لربط صوت المقرئ.
              </p>
            )}
            {audioError && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300">{audioError}</p>
            )}
          </div>

          {/* Full 114-Surah Verse Picker */}
          <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              <BookOpen className="w-3.5 h-3.5 text-[#14533C] dark:text-[#66C7A3]" />
              <span>اختيار أي آية من المصحف (١١٤ سورة)</span>
            </div>
            <div className="grid grid-cols-12 gap-2 text-xs">
              <select
                value={pickerSurahNum}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setPickerSurahNum(n);
                  setPickerAyahFrom(1);
                  setPickerAyahTo(1);
                }}
                className="col-span-6 px-2.5 py-2 rounded-lg bg-white dark:bg-[#151F1C] border border-[#181A18]/12 dark:border-white/12"
                aria-label="السورة"
              >
                {SURAH_AUDIO_LIST.map((s) => (
                  <option key={s.number} value={s.number}>
                    {toArabicIndic(s.number)}. {s.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={pickerSurahMeta.ayahCount}
                value={pickerAyahFrom}
                onChange={(e) => {
                  const v = Math.max(1, Math.min(pickerSurahMeta.ayahCount, Number(e.target.value) || 1));
                  setPickerAyahFrom(v);
                  if (pickerAyahTo < v) setPickerAyahTo(v);
                }}
                className="col-span-3 px-2 py-2 rounded-lg bg-white dark:bg-[#151F1C] border border-[#181A18]/12 dark:border-white/12 tabular-nums text-center"
                title="من آية"
                aria-label="من آية"
              />
              <input
                type="number"
                min={pickerAyahFrom}
                max={Math.min(pickerSurahMeta.ayahCount, pickerAyahFrom + 5)}
                value={pickerAyahTo}
                onChange={(e) => {
                  const v = Math.max(
                    pickerAyahFrom,
                    Math.min(pickerSurahMeta.ayahCount, Math.min(pickerAyahFrom + 5, Number(e.target.value) || pickerAyahFrom))
                  );
                  setPickerAyahTo(v);
                }}
                className="col-span-3 px-2 py-2 rounded-lg bg-white dark:bg-[#151F1C] border border-[#181A18]/12 dark:border-white/12 tabular-nums text-center"
                title="إلى آية (حد أقصى ٦ آيات)"
                aria-label="إلى آية"
              />
            </div>
            <button
              type="button"
              disabled={pickerLoading}
              onClick={() => void handleLoadAyahFromQuran()}
              className="w-full py-2 rounded-lg border border-[#14533C]/40 text-[#14533C] dark:text-[#66C7A3] text-xs font-medium hover:bg-[#14533C] hover:text-white transition-colors disabled:opacity-50"
            >
              {pickerLoading ? 'جارٍ تحميل الآية...' : 'إدراج الآية مع صوت المقرئ'}
            </button>
            {pickerError && <p className="text-[11px] text-amber-700 dark:text-amber-300">{pickerError}</p>}
          </div>

          {/* Quick verse presets */}
          <div>
            <p className="text-xs font-medium text-[#575A55] dark:text-[#B4B9B3] mb-2">
              آيات جاهزة بالصوت
            </p>
            <div className="flex flex-wrap gap-1.5">
              {FEATURED_VERSES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setText(v.text);
                    setSource(v.source);
                    setLinkedSurahNum(v.surahNumber);
                    setLinkedAyahNumbers(v.ayahNumbers);
                    setCustomAudioUrl(null);
                    setPickerSurahNum(v.surahNumber);
                    setPickerAyahFrom(v.ayahNumbers[0]);
                    setPickerAyahTo(v.ayahNumbers[v.ayahNumbers.length - 1]);
                    audioQueueIdxRef.current = 0;
                    setAudioQueueIdx(0);
                    setAudioError(null);
                    setAudioEnabled(true);
                    setIsAnimating(true);
                    playQueueAyah(0, false, {
                      surahNumber: v.surahNumber,
                      ayahNumbers: v.ayahNumbers,
                    });
                  }}
                  className={`text-xs px-2.5 py-1.5 rounded-lg transition-colors ${
                    linkedSurahNum === v.surahNumber &&
                    linkedAyahNumbers.join(',') === v.ayahNumbers.join(',')
                      ? 'bg-[#14533C] text-white'
                      : 'bg-[#F4F1EA] dark:bg-white/10 hover:bg-[#14533C]/15 hover:text-[#14533C] dark:hover:text-[#66C7A3]'
                  }`}
                >
                  {v.theme}
                </button>
              ))}
            </div>
          </div>

          {/* 52 Ready-made Animated Video Scenes with Category Filter */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#575A55] dark:text-[#B4B9B3] inline-flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-[#14533C] dark:text-[#66C7A3]" />
                <span>قوالب فيديو متحركة جاهزة ({toArabicIndic(VIDEO_SCENE_LIBRARY.length)})</span>
              </p>
              <div className="flex items-center gap-1 text-[10px]">
                {([
                  { id: 'all', label: 'الكل' },
                  { id: 'quran', label: 'قرآنيات' },
                  { id: 'ramadan', label: 'رمضان' },
                  { id: 'eid', label: 'معايدة' },
                ] as { id: 'all' | CardBgCategory; label: string }[]).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setVideoCategoryTab(t.id)}
                    className={`px-2 py-1 rounded-md border transition-colors ${
                      videoCategoryTab === t.id
                        ? 'bg-[#14533C] text-white border-[#14533C]'
                        : 'border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[340px] overflow-y-auto pl-1 grid grid-cols-2 sm:grid-cols-3 gap-3 pb-1">
              {visibleVideoScenes.map((scene: VideoSceneEntry) => {
                const bgMeta = getCardArtById(scene.bgId);
                const isSelected = bgId === scene.bgId && videoEffect === scene.effect && isAnimating;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => {
                      setBgId(scene.bgId);
                      setColorTheme(bgMeta.isLight ? 'emerald-ink' : 'classic-gold');
                      setVideoEffect(scene.effect);
                      setMotionStyle(scene.motionStyle);
                      setOverlayOpacity(scene.overlayOpacity);
                      setAudioError(null);
                      audioQueueIdxRef.current = 0;
                      setAudioQueueIdx(0);

                      // Match audio STRICTLY to the exact text shown on screen!
                      stopPreviewAudio();
                      setAudioEnabled(true);
                      setIsAnimating(true);

                      if (scene.customAudioUrl) {
                        setText(scene.customText ?? '');
                        setSource(scene.customSource ?? '');
                        setLinkedSurahNum(null);
                        setLinkedAyahNumbers([]);
                        setCustomAudioUrl(scene.customAudioUrl);
                        setShowReciterName(false);
                        setShowSoundwave(true);
                        playCustomAudio(scene.customAudioUrl);
                        setStatusMessage(`جارٍ تشغيل فيديو «${scene.label}» بصوت رجالي حقيقي.`);
                      } else if (scene.surahNumber && scene.ayahNumbers?.length) {
                        setText(scene.customText ?? '');
                        setSource(scene.customSource ?? '');
                        setLinkedSurahNum(scene.surahNumber);
                        setLinkedAyahNumbers(scene.ayahNumbers);
                        setCustomAudioUrl(null);
                        setPickerSurahNum(scene.surahNumber);
                        setPickerAyahFrom(scene.ayahNumbers[0]);
                        setPickerAyahTo(scene.ayahNumbers[scene.ayahNumbers.length - 1]);
                        setShowReciterName(true);
                        setShowSoundwave(true);
                        playQueueAyah(0, false, {
                          surahNumber: scene.surahNumber,
                          ayahNumbers: scene.ayahNumbers,
                        });
                        setStatusMessage(`جارٍ تشغيل فيديو «${scene.label}» بصوت المقرئ.`);
                      } else if (scene.customText) {
                        // Custom text scene fallback
                        setText(scene.customText);
                        setSource(scene.customSource ?? '');
                        setLinkedSurahNum(null);
                        setLinkedAyahNumbers([]);
                        setCustomAudioUrl(null);
                        setShowReciterName(false);
                        setShowSoundwave(true);
                        speakExactText(scene.customText);
                        setStatusMessage(`جارٍ تشغيل فيديو «${scene.label}» بنطق النص المكتوب بالصوت.`);
                      } else {
                        // Pure Quranic scene: play the EXACT verse recitation by the chosen reciter
                        const verse = FEATURED_VERSES[scene.verseIndex ?? 0] ?? FEATURED_VERSES[0];
                        setText(verse.text);
                        setSource(verse.source);
                        setLinkedSurahNum(verse.surahNumber);
                        setLinkedAyahNumbers(verse.ayahNumbers);
                        setCustomAudioUrl(null);
                        setPickerSurahNum(verse.surahNumber);
                        setPickerAyahFrom(verse.ayahNumbers[0]);
                        setPickerAyahTo(verse.ayahNumbers[verse.ayahNumbers.length - 1]);
                        setShowReciterName(true);
                        setShowSoundwave(true);
                        playQueueAyah(0, false, {
                          surahNumber: verse.surahNumber,
                          ayahNumbers: verse.ayahNumbers,
                        });
                        setStatusMessage(`جارٍ تشغيل فيديو «${scene.label}» بصوت المقرئ.`);
                      }
                      setTimeout(() => setStatusMessage(null), 3200);
                    }}
                    className={`group flex flex-col rounded-xl overflow-hidden border text-right transition-all bg-[#F8F6F1] dark:bg-[#0D1412] ${
                      isSelected
                        ? 'ring-2 ring-[#14533C] dark:ring-[#66C7A3] border-transparent shadow-md'
                        : 'border-[#181A18]/12 dark:border-white/15 hover:border-[#14533C]/50'
                    }`}
                  >
                    <div className="relative w-full aspect-[16/10] overflow-hidden">
                      <CardArtThumbnail
                        item={bgMeta}
                        className="transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                      <span className="absolute top-2 left-2 inline-flex items-center justify-center w-6 h-6 rounded-full bg-black/50 backdrop-blur-sm text-white">
                        <Play className="w-3 h-3 fill-current" />
                      </span>
                    </div>
                    <div className="p-2 space-y-0.5 w-full">
                      <p className="text-[11px] font-semibold text-[#181A18] dark:text-[#F2EFE9] leading-snug line-clamp-1">
                        {scene.label}
                      </p>
                      <p className="text-[10px] text-[#6B6E68] dark:text-[#9CA5A0] leading-snug line-clamp-1">
                        {scene.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Eid & Ramadan Greeting Card Presets */}
          <div>
            <p className="text-xs font-medium text-[#575A55] dark:text-[#B4B9B3] mb-2">
              بطاقات المعايدة (عيد الأضحى · عيد الفطر · رمضان)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {GREETING_CARD_PRESETS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    stopPreviewAudio();
                    setText(g.text);
                    setSource(g.source);
                    setBgId(g.bgId);
                    setColorTheme(g.theme);
                    setAudioError(null);
                    setShowBismillah(false);
                    if (g.customAudioUrl) {
                      setLinkedSurahNum(null);
                      setLinkedAyahNumbers([]);
                      setCustomAudioUrl(g.customAudioUrl);
                      setShowReciterName(false);
                      setAudioEnabled(true);
                      setIsAnimating(true);
                      playCustomAudio(g.customAudioUrl);
                      setStatusMessage(`جارٍ تشغيل بطاقة «${g.label}» بالتكبيرات بصوت رجالي حقيقي.`);
                    } else if (g.surahNumber && g.ayahNumbers?.length) {
                      setLinkedSurahNum(g.surahNumber);
                      setLinkedAyahNumbers(g.ayahNumbers);
                      setCustomAudioUrl(null);
                      setPickerSurahNum(g.surahNumber);
                      setPickerAyahFrom(g.ayahNumbers[0]);
                      setPickerAyahTo(g.ayahNumbers[g.ayahNumbers.length - 1]);
                      setShowReciterName(true);
                      setAudioEnabled(true);
                      setIsAnimating(true);
                      playQueueAyah(0, false, {
                        surahNumber: g.surahNumber,
                        ayahNumbers: g.ayahNumbers,
                      });
                      setStatusMessage(`جارٍ تشغيل بطاقة «${g.label}» بصوت المقرئ.`);
                    } else {
                      setIsAnimating(false);
                      setLinkedSurahNum(null);
                      setLinkedAyahNumbers([]);
                      setCustomAudioUrl(null);
                      setShowReciterName(false);
                      setStatusMessage(`تم تجهيز بطاقة «${g.label}» — عدّل النص أو حمّلها مباشرة.`);
                    }
                    setTimeout(() => setStatusMessage(null), 2800);
                  }}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                    source === g.source
                      ? 'bg-[#9A7B3E] text-white border-[#9A7B3E]'
                      : 'bg-[#FBF6EA] dark:bg-[#181611] border-[#C9B382]/45 text-[#6B5A32] dark:text-[#E2C27A] hover:bg-[#9A7B3E] hover:text-white'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Text Inputs */}
          <div className="space-y-3">
            <label className="block text-xs text-[#575A55] dark:text-[#B4B9B3]">
              نص الآية أو الدعاء
              <textarea
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm leading-relaxed"
              />
            </label>
            <label className="block text-xs text-[#575A55] dark:text-[#B4B9B3]">
              المصدر / اسم السورة
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12 text-sm"
              />
            </label>
          </div>

          {/* Aspect Ratio */}
          <div>
            <p className="text-xs text-[#575A55] dark:text-[#B4B9B3] mb-2">مقاس التصميم</p>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(ASPECT_DIMENSIONS) as AspectPreset[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setAspect(k)}
                  className={`text-xs py-2 px-1.5 rounded-lg border transition-colors ${
                    aspect === k
                      ? 'bg-[#14533C] text-white border-[#14533C]'
                      : 'border-[#181A18]/12 dark:border-white/12 hover:bg-[#F4F1EA] dark:hover:bg-white/5'
                  }`}
                >
                  {ASPECT_DIMENSIONS[k].label}
                </button>
              ))}
            </div>
          </div>

          {/* 158 Backgrounds Library (50+ Quran, 50+ Ramadan, 50+ Eid & Greetings) + Custom Upload */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#575A55] dark:text-[#B4B9B3]">
                صور وخلفيات البطاقة ({toArabicIndic(BG_COUNTS.all)} تصميم بدون نت)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadBg}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#14533C] dark:text-[#66C7A3] hover:underline"
              >
                <Upload className="w-3 h-3" />
                <span>رفع صورة من جهازك</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {([
                { id: 'quran', label: `طبيعة وبحور وجبال (${toArabicIndic(BG_COUNTS.quran)})` },
                { id: 'ramadan', label: `رمضان (${toArabicIndic(BG_COUNTS.ramadan)})` },
                { id: 'eid', label: `الأعياد (${toArabicIndic(BG_COUNTS.eid)})` },
                { id: 'all', label: `الكل (${toArabicIndic(BG_COUNTS.all)})` },
              ] as { id: 'all' | CardBgCategory; label: string }[]).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBgCategoryTab(tab.id)}
                  className={`px-2.5 py-1 rounded-lg border transition-colors ${
                    bgCategoryTab === tab.id
                      ? 'bg-[#14533C] text-white border-[#14533C]'
                      : 'border-[#181A18]/12 dark:border-white/12 text-[#575A55] dark:text-[#B4B9B3] hover:bg-[#F4F1EA] dark:hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="max-h-[340px] overflow-y-auto pl-1 grid grid-cols-2 min-[430px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 pb-1">
              {visibleBgItems.map((bg) => {
                const isActive = bgId === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => handleSelectBgPreset(bg.id)}
                    className={`group flex flex-col rounded-xl overflow-hidden border transition-all bg-[#F8F6F1] dark:bg-[#0D1412] ${
                      isActive
                        ? 'ring-2 ring-[#14533C] dark:ring-[#66C7A3] border-transparent shadow-sm'
                        : 'border-[#181A18]/15 dark:border-white/15 hover:border-[#14533C]/60'
                    }`}
                    title={bg.label}
                  >
                    <div className="relative w-full aspect-[4/3] overflow-hidden">
                      <CardArtThumbnail
                        item={bg}
                        className="transition-transform duration-300 group-hover:scale-105"
                      />
                      {isActive && (
                        <span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-[#14533C] text-white flex items-center justify-center shadow">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <div className="px-1.5 py-1.5 text-[10px] font-medium leading-tight text-center text-[#181A18] dark:text-[#EAE7E1] line-clamp-1 w-full">
                      {bg.label}
                    </div>
                  </button>
                );
              })}
            </div>
            {customBgName && (
              <div className="flex items-center justify-between gap-2 text-[11px] px-3 py-1.5 rounded-lg bg-[#14533C]/10 text-[#14533C] dark:text-[#66C7A3]">
                <span className="truncate">صورة مخصّصة: {customBgName}</span>
                <button
                  type="button"
                  onClick={() => {
                    setCustomBgName(null);
                    handleSelectBgPreset('mountain-dawn-img');
                  }}
                  aria-label="إزالة الصورة المخصّصة"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Animated Video Atmospheric Effects */}
          <div>
            <p className="text-xs font-medium text-[#575A55] dark:text-[#B4B9B3] mb-2 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#9A7B3E] dark:text-[#E2C27A]" />
              <span>أجواء الفيديو المتحركة</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {VIDEO_EFFECTS.map((ef) => (
                <button
                  key={ef.id}
                  type="button"
                  onClick={() => {
                    setVideoEffect(ef.id);
                    if (ef.id !== 'none' && !isAnimating) {
                      setIsAnimating(true);
                    }
                  }}
                  className={`text-[11px] px-2.5 py-1.5 rounded-lg border transition-colors ${
                    videoEffect === ef.id
                      ? 'bg-[#14533C] text-white border-[#14533C]'
                      : 'border-[#181A18]/12 dark:border-white/12 hover:bg-[#F4F1EA] dark:hover:bg-white/5'
                  }`}
                >
                  {ef.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color Theme */}
          <div>
            <p className="text-xs text-[#575A55] dark:text-[#B4B9B3] mb-2">لون النص والزخرفة</p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(COLOR_THEMES) as ColorThemeId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setColorTheme(id)}
                  className={`text-[11px] px-2.5 py-1.5 rounded-lg border transition-colors ${
                    colorTheme === id
                      ? 'bg-[#14533C] text-white border-[#14533C]'
                      : 'border-[#181A18]/12 dark:border-white/12 hover:bg-[#F4F1EA] dark:hover:bg-white/5'
                  }`}
                >
                  {COLOR_THEMES[id].label}
                </button>
              ))}
            </div>
          </div>

          {/* Typography, Position & Overlay */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="block text-[#575A55] dark:text-[#B4B9B3]">
              نوع الخط
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value as typeof fontFamily)}
                className="mt-1.5 w-full px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12"
              >
                <option value="Amiri Quran">خط المصحف (Amiri Quran)</option>
                <option value="Amiri">خط النسخ (Amiri)</option>
                <option value="IBM Plex Sans Arabic">خط حديث واضح</option>
              </select>
            </label>
            <label className="block text-[#575A55] dark:text-[#B4B9B3]">
              مدة الفيديو الصامت
              <select
                value={videoDurationSec}
                onChange={(e) => setVideoDurationSec(Number(e.target.value))}
                className="mt-1.5 w-full px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/12 dark:border-white/12"
              >
                <option value={6}>٦ ثوانٍ</option>
                <option value={10}>١٠ ثوانٍ</option>
                <option value={15}>١٥ ثانية</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="block text-[#575A55] dark:text-[#B4B9B3]">
              حجم الخط ({fontSize})
              <input
                type="range"
                min={32}
                max={86}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="mt-2 w-full accent-[#14533C]"
              />
            </label>
            <label className="block text-[#575A55] dark:text-[#B4B9B3]">
              موضع النص ({verticalOffset > 0 ? `+${verticalOffset}` : verticalOffset})
              <input
                type="range"
                min={-15}
                max={15}
                value={verticalOffset}
                onChange={(e) => setVerticalOffset(Number(e.target.value))}
                className="mt-2 w-full accent-[#14533C]"
              />
            </label>
          </div>

          <label className="block text-xs text-[#575A55] dark:text-[#B4B9B3]">
            درجة التعتيم للوضوح ({overlayOpacity}%)
            <input
              type="range"
              min={0}
              max={82}
              value={overlayOpacity}
              onChange={(e) => setOverlayOpacity(Number(e.target.value))}
              className="mt-2 w-full accent-[#14533C]"
            />
          </label>

          {/* Toggles */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#4F534E] dark:text-[#B9BFBA]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showFrame}
                onChange={(e) => setShowFrame(e.target.checked)}
                className="accent-[#14533C]"
              />
              <span>إطار ذهبي مزخرف</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showBismillah}
                onChange={(e) => setShowBismillah(e.target.checked)}
                className="accent-[#14533C]"
              />
              <span>إضافة البسملة</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showReciterName}
                onChange={(e) => setShowReciterName(e.target.checked)}
                className="accent-[#14533C]"
              />
              <span>اسم القارئ أسفل الآية</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isBold}
                onChange={(e) => setIsBold(e.target.checked)}
                className="accent-[#14533C]"
              />
              <span>خط عريض</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showSoundwave}
                onChange={(e) => setShowSoundwave(e.target.checked)}
                className="accent-[#14533C]"
              />
              <span>موجة صوتية متفاعلة</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showProgressLine}
                onChange={(e) => setShowProgressLine(e.target.checked)}
                className="accent-[#14533C]"
              />
              <span>شريط تقدّم بالفيديو</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showWatermark}
                onChange={(e) => setShowWatermark(e.target.checked)}
                className="accent-[#14533C]"
              />
              <span>توقيع «يقين»</span>
            </label>
          </div>
        </div>

        {/* Live Canvas Preview & Export Buttons */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-[#EFECE5] dark:bg-[#0E1513] border border-[#181A18]/10 dark:border-white/10 p-4 sm:p-6 flex items-center justify-center min-h-[380px]">
            <canvas
              ref={canvasRef}
              className={`rounded-xl shadow-lg max-w-full ${
                aspect === 'story' ? 'max-h-[560px] w-auto' : 'w-full h-auto max-h-[520px]'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isRecording}
              onClick={handleDownloadPNG}
              className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#14533C] text-white text-sm font-medium hover:bg-[#0f422f] transition-colors disabled:opacity-50"
            >
              <ImageIcon className="w-4 h-4" />
              <span>تحميل صورة (PNG)</span>
              <Download className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={isRecording}
              onClick={() => void handleExportVideo()}
              className="flex-1 min-w-[190px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#9A7B3E] text-white text-sm font-medium hover:bg-[#846832] transition-colors disabled:opacity-50"
            >
              <Video className="w-4 h-4" />
              <span>
                {isRecording
                  ? `جارٍ التصدير ${recordProgress}%`
                  : audioEnabled && hasLinkedAudio
                  ? 'تصدير فيديو بصوت المقرئ'
                  : 'تصدير فيديو (WebM)'}
              </span>
            </button>

            {isRecording ? (
              <button
                type="button"
                onClick={() => recordStopRef.current?.()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-red-600/35 text-red-700 dark:text-red-300 bg-white dark:bg-[#121A17] text-sm font-medium"
              >
                <X className="w-4 h-4" />
                <span>إلغاء</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (isAnimating) {
                      setIsAnimating(false);
                      stopPreviewAudio();
                    } else {
                      setIsAnimating(true);
                      if (audioEnabled && hasLinkedAudio) {
                        playQueueAyah(0, false);
                      }
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-[#181A18]/15 dark:border-white/15 bg-white dark:bg-[#121A17] text-sm font-medium hover:bg-[#F4F1EA] dark:hover:bg-white/5 transition-colors"
                >
                  {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isAnimating ? 'إيقاف المعاينة' : 'معاينة مع الصوت'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleSaveBrandedImage()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl border border-[#181A18]/15 dark:border-white/15 bg-white dark:bg-[#121A17] text-sm font-medium hover:bg-[#F4F1EA] dark:hover:bg-white/5 transition-colors"
                  title="حفظ كصورة بشعار يقين"
                >
                  {copied ? <Check className="w-4 h-4 text-[#14533C]" /> : <Download className="w-4 h-4" />}
                </button>
              </>
            )}
          </div>

          {statusMessage && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14533C] dark:text-[#66C7A3]">
              <Check className="w-3.5 h-3.5" />
              <span>{statusMessage}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
