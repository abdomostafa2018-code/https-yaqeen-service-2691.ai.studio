import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Sun,
  Moon,
  Menu,
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
  Repeat,
  Search,
  ArrowRight,
  Sparkles,
  AlertTriangle,
  BookOpen,
  Settings,
  Radio,
  Loader2,
  RefreshCw,
  Bell,
  Headphones,
  WifiOff,
} from 'lucide-react';
import type {
  ActiveToast,
  AppRoute,
  AudioTrackState,
  CalculationMethodId,
  CalendarSubTab,
  CardMakerPreset,
  CityInfo,
  CustomHabit,
  HadithSubTab,
  HabitsSubTab,
  MedicationItem,
  NotificationSettings,
  PrayerGuideSubTab,
  PrayerKey,
  PrayerLogStatus,
  QuranAyah,
  RadioStation,
  ReciterInfo,
  SadaqahEntry,
} from './types';
import {
  CITIES,
  PRAYER_LABELS,
  calculatePrayerTimes,
  formatCountdown,
  getCityTimezoneOffsetHours,
  getNextPrayer,
  resolveCityTimezone,
} from './utils/prayerTimes';
import { getDateKey, isFastingDayTomorrow } from './utils/hijriCalendar';
import {
  buildAyahAudioUrl,
  buildSurahAudioUrl,
  fetchAllReciters,
  RECITERS,
  resolveRealSurahNumber,
  toArabicIndic,
} from './data/quranData';
import {
  playGentleChime,
  unlockAudioEngine,
} from './utils/sound';
import {
  getCachedAudioObjectUrl,
  playMaleNotificationVoice,
  stopAllAppAudio,
  toAudioProxyUrl,
  YA_STOP_AUDIO_EVENT,
} from './utils/audioSpeech';
import {
  getActivePushSubscription,
  isWebPushSupported,
  sendServerPushTest,
  syncPushSubscription,
  waitForActiveServiceWorker,
  type SwDiagnosticStatus,
} from './utils/webPush';
import {
  ADHAN_VOICES,
  ISTIGHFAR_AUDIO_URLS,
  ISTIGHFAR_PHRASES,
  QURANIC_NAFAHAT,
  SALAWAT_AUDIO_URLS,
  SALAWAT_PHRASES,
} from './data/adhanVoices';
import { COMPREHENSIVE_DUAS, HADITH_LIST } from './data/hadithDuasData';
import { ADHKAR_MORNING } from './data/adhkarData';
import type { WidgetMode } from './components/WidgetAndInfoViews';
import { HomeView } from './components/HomeView';
import { NotificationsPanel } from './components/NotificationsPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { SerenitySanctuaryModal } from './components/SerenitySanctuaryModal';
import { DailyWelcomeModal } from './components/DailyWelcomeModal';
import { WhatsNewModal } from './components/WhatsNewModal';
import { SplashScreen } from './components/SplashScreen';
import {
  APP_VERSION,
  NEW_NAV_BADGES,
  SEEN_SETTINGS_BADGE_LS_KEY,
  SEEN_VERSION_LS_KEY,
  WHATS_NEW_VERSION_LS_KEY,
} from './data/changelog';
import { loadKhatmahState } from './components/KhatmahPlannerPanel';
import { AdhanVideoOverlay } from './components/AdhanVideoOverlay';
import { SHEIKH_MUHAMMAD_OBADA_RECITER } from './components/ListenQuranView';
import {
  checkNativeNotificationPermissions,
  configureNativeStatusBar,
  ensureYaqeenAndroidChannels,
  isCapacitorNative,
  registerAndroidBackButtonListener,
  registerAndroidNotificationTapListener,
  registerNativePushListeners,
  registerNativeResumeListener,
  requestNativeNotificationPermissions,
  scheduleAndroidPrayerNotifications,
  sendNativeDiagnosticNotification,
} from './lib/androidBridge';

const PrayerGuideView = lazy(() => import('./components/PrayerGuideView').then((m) => ({ default: m.PrayerGuideView })));
const MushafAudioView = lazy(() => import('./components/MushafAudioView').then((m) => ({ default: m.MushafAudioView })));
const HadithAdhkarView = lazy(() => import('./components/HadithAdhkarView').then((m) => ({ default: m.HadithAdhkarView })));
const StoriesView = lazy(() => import('./components/StoriesView').then((m) => ({ default: m.StoriesView })));
const HabitsFridayView = lazy(() => import('./components/HabitsFridayView').then((m) => ({ default: m.HabitsFridayView })));
const CalendarImamsView = lazy(() => import('./components/CalendarImamsView').then((m) => ({ default: m.CalendarImamsView })));
const CardMakerView = lazy(() => import('./components/CardMakerView').then((m) => ({ default: m.CardMakerView })));
const AskYaqeenAIView = lazy(() => import('./components/AskYaqeenAIView').then((m) => ({ default: m.AskYaqeenAIView })));
const NearbyMosquesView = lazy(() => import('./components/NearbyMosquesView').then((m) => ({ default: m.NearbyMosquesView })));
const QuranRadioPanel = lazy(() => import('./components/QuranRadioPanel').then((m) => ({ default: m.QuranRadioPanel })));
const ElectronicTasbihPanel = lazy(() => import('./components/ElectronicTasbihPanel').then((m) => ({ default: m.ElectronicTasbihPanel })));
const RamadanQuizPanel = lazy(() => import('./components/RamadanQuizPanel').then((m) => ({ default: m.RamadanQuizPanel })));
const KhatmahChallengePanel = lazy(() => import('./components/KhatmahChallengePanel').then((m) => ({ default: m.KhatmahChallengePanel })));
const NawawiFortyView = lazy(() => import('./components/NawawiFortyView').then((m) => ({ default: m.NawawiFortyView })));
const LearnQuranView = lazy(() => import('./components/LearnQuranView').then((m) => ({ default: m.LearnQuranView })));
const ToolsHubView = lazy(() => import('./components/ToolsHubView').then((m) => ({ default: m.ToolsHubView })));
const QuranKnowledgeQuizView = lazy(() => import('./components/QuranKnowledgeQuizView').then((m) => ({ default: m.QuranKnowledgeQuizView })));
const DeceasedSadaqahView = lazy(() => import('./components/DeceasedSadaqahView').then((m) => ({ default: m.DeceasedSadaqahView })));
const WidgetShowcaseView = lazy(() => import('./components/WidgetAndInfoViews').then((m) => ({ default: m.WidgetShowcaseView })));
const StaticInfoViews = lazy(() => import('./components/WidgetAndInfoViews').then((m) => ({ default: m.StaticInfoViews })));
const ListenQuranView = lazy(() => import('./components/ListenQuranView').then((m) => ({ default: m.ListenQuranView })));
const UpcomingOccasionsView = lazy(() => import('./components/UpcomingOccasionsView').then((m) => ({ default: m.UpcomingOccasionsView })));
const SunnahLibraryView = lazy(() => import('./components/SunnahLibraryView').then((m) => ({ default: m.SunnahLibraryView })));
const ContactView = lazy(() => import('./components/ContactView').then((m) => ({ default: m.ContactView })));
const TawasheehView = lazy(() => import('./components/TawasheehView').then((m) => ({ default: m.TawasheehView })));
import {
  formatTrackDuration,
  TAWASHEEH_TRACKS,
  type TawasheehTrack,
} from './data/tawasheehData';
import {
  getOfflineTawasheehBlobUrl,
  listOfflineTawasheeh,
  type OfflineTrackMeta,
} from './utils/tawasheehOffline';

const DEFAULT_NOTIF_SETTINGS: NotificationSettings = {
  masterEnabled: true,
  soundEnabled: true,
  adhanAutoPlay: true,
  adhanVoiceId: 'makkah',
  adhanUseSpecialFajr: true,
  adhanVolume: 0.85,
  postAdhanDuaEnabled: true,
  prayersEnabled: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  prayerLeadMinutes: 0,
  tenMinReminderEnabled: true,
  salawatEnabled: true,
  salawatIntervalMinutes: 30,
  salawatStartHour: 7,
  salawatEndHour: 23,
  istighfarEnabled: true,
  istighfarIntervalMinutes: 60,
  nafahatEnabled: true,
  nafahatIntervalHours: 5,
  morningAdhkarEnabled: true,
  morningAdhkarTime: '07:00',
  eveningAdhkarEnabled: true,
  eveningAdhkarTime: '17:30',
  wirdReminderEnabled: true,
  wirdReminderTime: '21:00',
  qiyamEnabled: false,
  qiyamTime: '03:00',
  sadaqahEnabled: true,
  sadaqahTime: '11:00',
  waterEnabled: false,
  waterIntervalHours: 2,
  waterStartHour: 8,
  waterEndHour: 22,
  fridayEnabled: true,
  fridayKahfTime: '09:30',
  fridaySalawatTime: '14:00',
  fastingEnabled: true,
  fastingReminderTime: '20:30',
  medicationsEnabled: true,
  customHabitsEnabled: true,
  dailyWelcomeEnabled: true,
  fontScale: 'normal',
};

const DEFAULT_HABITS: CustomHabit[] = [
  {
    id: 'h-adhkar-morning',
    title: 'أذكار الصباح والمساء',
    category: 'عبادة',
    reminderTime: '07:00',
    reminderEnabled: false,
    completedDates: [],
  },
  {
    id: 'h-quran-wird',
    title: 'ورد القرآن اليومي',
    category: 'عبادة',
    reminderTime: '21:00',
    reminderEnabled: false,
    completedDates: [],
  },
];

function loadLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getWeekStamp(date: Date): string {
  const start = new Date(date.getFullYear(), 0, 1);
  const diffDays = Math.floor((date.getTime() - start.getTime()) / (24 * 3600 * 1000));
  return `${date.getFullYear()}-W${Math.floor(diffDays / 7)}`;
}

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function App() {
  // Navigation state (auto-open unified Sadaqah Jariyah page when launched via ?sadaqah= share link)
  const [route, setRoute] = useState<AppRoute>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('sadaqah')) return 'deceased';
    } catch {
      // ignore
    }
    return 'home';
  });
  const [prayerGuideTab, setPrayerGuideTab] = useState<PrayerGuideSubTab>('steps');
  const [habitsTab, setHabitsTab] = useState<HabitsSubTab>('habits');
  const [calendarTab, setCalendarTab] = useState<CalendarSubTab>('calendar');
  const [hadithTab, setHadithTab] = useState<HadithSubTab>('hadith');
  const [mushafTargetSurah, setMushafTargetSurah] = useState<number | undefined>(undefined);
  const [cardPreset, setCardPreset] = useState<CardMakerPreset | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [serenityOpen, setSerenityOpen] = useState(false);
  const [routeHistory, setRouteHistory] = useState<
    {
      route: AppRoute;
      scrollY: number;
      prayerGuideTab: PrayerGuideSubTab;
      habitsTab: HabitsSubTab;
      calendarTab: CalendarSubTab;
      hadithTab: HadithSubTab;
    }[]
  >([]);
  const routeHistoryRef = useRef(routeHistory);
  routeHistoryRef.current = routeHistory;
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [dailyWelcomeOpen, setDailyWelcomeOpen] = useState(false);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [updateBannerOpen, setUpdateBannerOpen] = useState(false);
  const [updateApplying, setUpdateApplying] = useState(false);
  const [adhanVideo, setAdhanVideo] = useState<{
    open: boolean;
    label: string;
    isFajr: boolean;
    initialPhase: 'adhan' | 'dua';
    voiceId: NotificationSettings['adhanVoiceId'];
  } | null>(null);
  const [pendingSpeech, setPendingSpeech] = useState<{
    label: string;
    text?: string;
    prayer?: string;
    isFajr: boolean;
    voiceId: NotificationSettings['adhanVoiceId'];
    phase: 'adhan' | 'dua';
    playAdhan: boolean;
  } | null>(null);
  const speechAudioRef = useRef<HTMLAudioElement | null>(null);
  // Independent Tawasheeh & Ibtihalat persistent player state
  const [tawasheehTrack, setTawasheehTrack] = useState<TawasheehTrack | null>(null);
  const [tawasheehQueue, setTawasheehQueue] = useState<TawasheehTrack[]>(TAWASHEEH_TRACKS);
  const [tawasheehPlaying, setTawasheehPlaying] = useState(false);
  const [tawasheehLoading, setTawasheehLoading] = useState(false);
  const [tawasheehError, setTawasheehError] = useState<string | null>(null);
  const [tawasheehCurrentTime, setTawasheehCurrentTime] = useState(0);
  const [tawasheehDuration, setTawasheehDuration] = useState(0);
  const [tawasheehLoop, setTawasheehLoop] = useState(false);
  const [tawasheehOfflineMap, setTawasheehOfflineMap] = useState<Record<string, OfflineTrackMeta>>({});
  const tawasheehAudioRef = useRef<HTMLAudioElement | null>(null);
  const tawasheehBlobUrlRef = useRef<string | null>(null);
  const tawasheehAttemptRef = useRef<{ trackId: string; candidates: string[]; idx: number } | null>(null);
  const tawasheehLoopRef = useRef(false);
  tawasheehLoopRef.current = tawasheehLoop;
  const [floatingWidgetEnabled, setFloatingWidgetEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('yaqeen_floating_widget_enabled') === '1';
    } catch {
      return false;
    }
  });
  const [showSplash, setShowSplash] = useState(true);
  const [floatingWidgetTab, setFloatingWidgetTab] = useState<WidgetMode>('ayah');
  const [floatingWidgetIdx, setFloatingWidgetIdx] = useState(0);

  // Auto-rotate floating widget every 12 seconds across all 5 widget modes
  useEffect(() => {
    if (!floatingWidgetEnabled) return;
    const cycle: WidgetMode[] = ['ayah', 'dua', 'hadith', 'adhkar', 'adhan'];
    const id = window.setInterval(() => {
      setFloatingWidgetTab((prev) => cycle[(cycle.indexOf(prev) + 1) % cycle.length]);
      setFloatingWidgetIdx((i) => i + 1);
    }, 12000);
    return () => window.clearInterval(id);
  }, [floatingWidgetEnabled]);
  const [clickedNewBadges, setClickedNewBadges] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('yaqeen_clicked_new_badges');
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? new Set<string>(arr) : new Set();
    } catch {
      return new Set();
    }
  });
  const [hasNewSettings, setHasNewSettings] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SEEN_SETTINGS_BADGE_LS_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const markBadgeSeen = (id: string) => {
    setClickedNewBadges((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      try {
        localStorage.setItem('yaqeen_clicked_new_badges', JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
    if (id === 'settings') {
      setHasNewSettings(false);
      try {
        localStorage.setItem(SEEN_SETTINGS_BADGE_LS_KEY, '1');
      } catch {
        // ignore
      }
    }
  };
  const isBadgeNew = (id: string): boolean => {
    if (clickedNewBadges.has(id)) return false;
    if (id === 'settings') return hasNewSettings;
    if (id === 'nafahat-card') return true;
    return NEW_NAV_BADGES.has(id);
  };
  const [wirdBannerDismissed, setWirdBannerDismissed] = useState(false);

  // Listen for Case A Google Maps demo-key quota exceeded events
  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Open full-screen Adhan/Dua video or play spoken alert when launched via SW click or ?speak=1
  const triggerSpokenNotification = (
    payload: {
      label: string;
      text?: string;
      prayer?: string;
      isFajr: boolean;
      voiceId: NotificationSettings['adhanVoiceId'];
      phase: 'adhan' | 'dua';
      playAdhan: boolean;
    },
    fromUserGesture = false
  ) => {
    const liveSettings = {
      ...DEFAULT_NOTIF_SETTINGS,
      ...loadLS<Partial<NotificationSettings>>('yaqeen_notif_settings', {}),
    };
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsAudioPlaying(false);
    }
    if (radioAudioRef.current && !radioAudioRef.current.paused) {
      radioAudioRef.current.pause();
      setRadioStatus('idle');
    }
    if (tawasheehAudioRef.current && !tawasheehAudioRef.current.paused) {
      tawasheehAudioRef.current.pause();
      setTawasheehPlaying(false);
    }
    if (speechAudioRef.current) {
      try {
        speechAudioRef.current.pause();
      } catch {
        // ignore
      }
      speechAudioRef.current = null;
    }

    if (fromUserGesture) {
      unlockAudioEngine();
    }

    if (payload.playAdhan) {
      setPendingSpeech(null);
      setAdhanVideo({
        open: true,
        label: payload.label,
        isFajr: payload.isFajr,
        initialPhase: payload.phase,
        voiceId: payload.voiceId,
      });
      return;
    }

    const matchedVoice = ADHAN_VOICES.find((v) => v.id === payload.voiceId);
    const hasUserActivation =
      fromUserGesture ||
      (typeof navigator !== 'undefined' &&
        'userActivation' in navigator &&
        Boolean(navigator.userActivation?.hasBeenActive));

    if (!hasUserActivation) {
      // Browser will likely block autoplay on a cold launch without user gesture — show direct button
      setPendingSpeech(payload);
      return;
    }

    if (matchedVoice?.url && payload.prayer) {
      const audio = new Audio(matchedVoice.url);
      audio.volume = Math.max(0.1, Math.min(1, liveSettings.adhanVolume));
      speechAudioRef.current = audio;
      audio
        .play()
        .then(() => {
          setPendingSpeech(null);
        })
        .catch(() => {
          // Autoplay blocked (e.g., NotAllowedError) — expose a clear manual play button
          setPendingSpeech(payload);
        });
      return;
    }

    const spokenText = (payload.text || payload.label || '').trim();
    if (spokenText) {
      setPendingSpeech(null);
      playMaleNotificationVoice({
        volume: liveSettings.adhanVolume,
        spokenFallbackText: spokenText,
      });
    }
  };

  useEffect(() => {
    const HANDLED_NIDS_KEY = 'yaqeen_handled_nids_v1';
    const LAST_NID_KEY = 'yaqeen_last_nid_v1';
    const MAX_HANDLED_NIDS = 50;

    const readHandledNids = (): string[] => {
      try {
        const raw = localStorage.getItem(HANDLED_NIDS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
      } catch {
        return [];
      }
    };

    const hasHandledNid = (nid: string): boolean => {
      if (!nid) return false;
      try {
        if (localStorage.getItem(LAST_NID_KEY) === nid) return true;
      } catch {
        // ignore
      }
      return readHandledNids().includes(nid);
    };

    const markNidHandled = (nid: string): void => {
      if (!nid) return;
      try {
        localStorage.setItem(LAST_NID_KEY, nid);
        const existing = readHandledNids().filter((id) => id !== nid);
        existing.push(nid);
        localStorage.setItem(
          HANDLED_NIDS_KEY,
          JSON.stringify(existing.slice(-MAX_HANDLED_NIDS))
        );
      } catch {
        // ignore
      }
    };

    try {
      const params = new URLSearchParams(window.location.search);
      const playParam = params.get('playAdhan');
      const speakParam = params.get('speak') === '1';
      const nidParam = (params.get('nid') || '').trim();
      const hasAnySpeechParam = Boolean(playParam || speakParam || nidParam);

      if (hasAnySpeechParam) {
        // Strict rule: never auto-play audio on normal open, refresh, or already-handled/missing nid
        const shouldTrigger =
          Boolean(playParam || speakParam) && Boolean(nidParam) && !hasHandledNid(nidParam);

        if (shouldTrigger) {
          markNidHandled(nidParam);
          const liveSettings = {
            ...DEFAULT_NOTIF_SETTINGS,
            ...loadLS<Partial<NotificationSettings>>('yaqeen_notif_settings', {}),
          };
          const prayerParam = params.get('prayer') || playParam || '';
          const vParam = params.get('voice') as NotificationSettings['adhanVoiceId'] | null;
          const phaseParam: 'adhan' | 'dua' = params.get('phase') === 'dua' ? 'dua' : 'adhan';
          const isFajrParam = params.get('isFajr') === '1' || prayerParam === 'fajr';
          const textParam = params.get('text')?.trim() || undefined;
          const isValidPrayer =
            prayerParam === 'fajr' ||
            prayerParam === 'dhuhr' ||
            prayerParam === 'asr' ||
            prayerParam === 'maghrib' ||
            prayerParam === 'isha';
          const prayerLabel = isValidPrayer
            ? `أذان ${PRAYER_LABELS[prayerParam]}`
            : playParam
            ? 'أذان الصلاة'
            : 'تذكير صوتي من يقين';
          const resolvedVoice =
            vParam && ADHAN_VOICES.some((v) => v.id === vParam)
              ? vParam
              : liveSettings.adhanVoiceId;

          triggerSpokenNotification(
            {
              label: prayerLabel,
              text: textParam,
              prayer: isValidPrayer ? prayerParam : undefined,
              isFajr: isFajrParam,
              voiceId: resolvedVoice,
              phase: phaseParam,
              playAdhan: Boolean(playParam),
            },
            false
          );
        }

        // Always strip notification params immediately so refreshing never replays
        params.delete('nid');
        params.delete('playAdhan');
        params.delete('speak');
        params.delete('prayer');
        params.delete('voice');
        params.delete('isFajr');
        params.delete('phase');
        params.delete('text');
        const nextQuery = params.toString();
        window.history.replaceState({}, '', `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}`);
      }
    } catch {
      // ignore
    }

    const onSwMessage = (event: MessageEvent) => {
      const msg = event.data;
      const liveSettings = {
        ...DEFAULT_NOTIF_SETTINGS,
        ...loadLS<Partial<NotificationSettings>>('yaqeen_notif_settings', {}),
      };
      if (msg?.type === 'PLAY_SPEECH') {
        const payload = msg.data || {};
        const nid =
          typeof payload.nid === 'string'
            ? payload.nid.trim()
            : typeof msg.nid === 'string'
            ? msg.nid.trim()
            : '';
        // Block duplicate / queued replay of the same notification id
        if (nid) {
          if (hasHandledNid(nid)) return;
          markNidHandled(nid);
        }
        const voiceCandidate = payload.voiceId as NotificationSettings['adhanVoiceId'] | undefined;
        const resolvedVoice =
          voiceCandidate && ADHAN_VOICES.some((v) => v.id === voiceCandidate)
            ? voiceCandidate
            : liveSettings.adhanVoiceId;
        const prayerKey: string | undefined =
          typeof payload.prayer === 'string' ? payload.prayer : undefined;
        const isPrayerKey =
          prayerKey === 'fajr' ||
          prayerKey === 'dhuhr' ||
          prayerKey === 'asr' ||
          prayerKey === 'maghrib' ||
          prayerKey === 'isha';
        const fallbackLabel = isPrayerKey
          ? `أذان ${PRAYER_LABELS[prayerKey]}`
          : 'تذكير صوتي من يقين';

        triggerSpokenNotification(
          {
            label: typeof payload.label === 'string' && payload.label ? payload.label : fallbackLabel,
            text: typeof payload.text === 'string' ? payload.text : undefined,
            prayer: prayerKey,
            isFajr: Boolean(payload.isFajr) || prayerKey === 'fajr',
            voiceId: resolvedVoice,
            phase: payload.phase === 'dua' ? 'dua' : 'adhan',
            playAdhan: Boolean(payload.playAdhan),
          },
          false
        );
      } else if (msg?.type === 'YAQEEN_PLAY_ADHAN') {
        const nid = typeof msg.nid === 'string' ? msg.nid.trim() : '';
        if (nid) {
          if (hasHandledNid(nid)) return;
          markNidHandled(nid);
        }
        // Backward compatibility with already-shown older Adhan notifications
        triggerSpokenNotification(
          {
            label: msg.label || 'أذان الصلاة',
            isFajr: Boolean(msg.isFajr),
            voiceId: msg.voiceId || liveSettings.adhanVoiceId,
            phase: msg.phase === 'dua' ? 'dua' : 'adhan',
            playAdhan: true,
          },
          false
        );
      } else if (msg?.type === 'YAQEEN_NOTIF_CLICK') {
        const nid =
          typeof msg.data?.nid === 'string'
            ? msg.data.nid.trim()
            : typeof msg.nid === 'string'
            ? msg.nid.trim()
            : '';
        if (nid) {
          if (hasHandledNid(nid)) return;
          markNidHandled(nid);
        }
        // Do not chime over silent speech notifications
        if (!msg.data?.isSpeech) {
          unlockAudioEngine();
          if (liveSettings.soundEnabled) playGentleChime(liveSettings.adhanVolume);
        }
      }
    };
    navigator.serviceWorker?.addEventListener('message', onSwMessage);
    const handleNativeSpeechTap = (payload: {
      nid?: string;
      prayer?: string;
      label?: string;
      text?: string;
      voiceId?: NotificationSettings['adhanVoiceId'];
      isFajr?: boolean;
      playAdhan?: boolean;
      phase?: 'adhan' | 'dua';
    }) => {
      const nid = typeof payload.nid === 'string' ? payload.nid.trim() : '';
      if (nid) {
        if (hasHandledNid(nid)) return;
        markNidHandled(nid);
      }
      const liveSettings = {
        ...DEFAULT_NOTIF_SETTINGS,
        ...loadLS<Partial<NotificationSettings>>('yaqeen_notif_settings', {}),
      };
      const resolvedVoice =
        payload.voiceId && ADHAN_VOICES.some((v) => v.id === payload.voiceId)
          ? payload.voiceId
          : liveSettings.adhanVoiceId;
      triggerSpokenNotification(
        {
          label: payload.label || 'أذان الصلاة',
          text: payload.text,
          prayer: payload.prayer,
          isFajr: Boolean(payload.isFajr) || payload.prayer === 'fajr',
          voiceId: resolvedVoice,
          phase: payload.phase === 'dua' ? 'dua' : 'adhan',
          playAdhan: Boolean(payload.playAdhan),
        },
        false
      );
    };
    const removeAndroidTapListener = registerAndroidNotificationTapListener(handleNativeSpeechTap);
    const removeNativePushListeners = registerNativePushListeners({
      onTap: handleNativeSpeechTap,
    });
    return () => {
      navigator.serviceWorker?.removeEventListener('message', onSwMessage);
      removeAndroidTapListener();
      removeNativePushListeners();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Unlock Web Audio engine on first user gesture so Tasbeeh/Adhan/Rain/Chimes work immediately
  useEffect(() => {
    const unlock = () => {
      unlockAudioEngine();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('yaqeen_floating_widget_enabled', floatingWidgetEnabled ? '1' : '0');
    } catch {
      // ignore
    }
  }, [floatingWidgetEnabled]);

  // Dynamically sync canonical URL and og:url for public search engine indexing
  useEffect(() => {
    try {
      const pageUrl = `${window.location.origin}${window.location.pathname}`;
      let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = pageUrl;

      let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
      if (!ogUrl) {
        ogUrl = document.createElement('meta');
        ogUrl.setAttribute('property', 'og:url');
        document.head.appendChild(ogUrl);
      }
      ogUrl.content = pageUrl;
    } catch {
      // ignore
    }
  }, []);

  // Show lightweight update notice for returning users when a newer version or Service Worker is ready.
  // First-time visitors store APP_VERSION silently so no update banner appears on initial install.
  useEffect(() => {
    try {
      const seenVersion = localStorage.getItem(SEEN_VERSION_LS_KEY);
      if (!seenVersion) {
        localStorage.setItem(SEEN_VERSION_LS_KEY, APP_VERSION);
      } else if (seenVersion !== APP_VERSION) {
        setUpdateBannerOpen(true);
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          const title = `تحديث جديد في يقين / Yaqeen · إصدار ${APP_VERSION}`;
          const body =
            'تتوفر نسخة أحدث من يقين / Yaqeen بالهوية المحدّثة. افتح التطبيق واضغط «تحديث الآن».';
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.ready
              .then((reg) => reg.showNotification(title, { body, tag: `yaqeen-update-${APP_VERSION}` }))
              .catch(() => new Notification(title, { body }));
          } else {
            new Notification(title, { body });
          }
        }
      }
    } catch {
      // ignore
    }

    const onUpdateAvailable = () => {
      setUpdateBannerOpen(true);
    };
    window.addEventListener('yaqeen-update-available', onUpdateAvailable);

    // Show "What's New" modal once per new APP_VERSION (tracked via `whatsNewVersion` in localStorage)
    let whatsNewTimer: number | undefined;
    try {
      const seenWhatsNew = localStorage.getItem(WHATS_NEW_VERSION_LS_KEY);
      if (seenWhatsNew !== APP_VERSION) {
        whatsNewTimer = window.setTimeout(() => {
          setWhatsNewOpen(true);
        }, 900);
      }
    } catch {
      // ignore
    }

    return () => {
      window.removeEventListener('yaqeen-update-available', onUpdateAvailable);
      if (whatsNewTimer !== undefined) window.clearTimeout(whatsNewTimer);
    };
  }, []);

  const handleApplyAppUpdate = async () => {
    setUpdateApplying(true);
    try {
      localStorage.setItem(SEEN_VERSION_LS_KEY, APP_VERSION);
    } catch {
      // ignore
    }
    try {
      const fn = (window as unknown as { __yaqeenApplyUpdate?: () => Promise<void> }).__yaqeenApplyUpdate;
      if (fn) {
        await fn();
        return;
      }
    } catch {
      // fallback below
    }
    window.location.reload();
  };

  const closeWhatsNew = () => {
    setWhatsNewOpen(false);
    try {
      localStorage.setItem(WHATS_NEW_VERSION_LS_KEY, APP_VERSION);
      localStorage.setItem(SEEN_VERSION_LS_KEY, APP_VERSION);
    } catch {
      // ignore
    }
  };

  const openSettingsDrawer = () => {
    setNotifOpen(true);
    markBadgeSeen('settings');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    const onOfflineReady = () => {
      try {
        if (!sessionStorage.getItem('yaqeen_offline_toast_shown')) {
          sessionStorage.setItem('yaqeen_offline_toast_shown', '1');
          const entry: ActiveToast = {
            id: `offline-${Date.now()}`,
            title: 'التطبيق جاهز للعمل بدون إنترنت',
            body: 'يمكنك الآن فتح يقين وتصفح البطاقات والمواقيت والمصحف المحفوظ حتى عند انقطاع الشبكة.',
            timestamp: Date.now(),
          };
          setNotifHistory((prev) => [entry, ...prev].slice(0, 20));
        }
      } catch {
        // ignore
      }
    };
    try {
      if (sessionStorage.getItem('yaqeen_just_updated') === '1') {
        sessionStorage.removeItem('yaqeen_just_updated');
        const entry: ActiveToast = {
          id: `updated-${Date.now()}`,
          title: 'تم تحديث «يقين» تلقائياً',
          body: 'أنت الآن تستخدم أحدث نسخة مع حفظ كل بياناتك ومصحفك كما هي.',
          timestamp: Date.now(),
        };
        setNotifHistory((prev) => [entry, ...prev].slice(0, 20));
      }
    } catch {
      // ignore
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('yaqeen-offline-ready', onOfflineReady);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('yaqeen-offline-ready', onOfflineReady);
    };
  }, []);

  // Theme state (synced with .dark class on <html>)
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('yaqeen_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('yaqeen_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Live clock (ticks every second for countdown accuracy)
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Offline Prayer Settings
  const [selectedCity, setSelectedCity] = useState<CityInfo>(() =>
    loadLS<CityInfo>('yaqeen_city', CITIES[0])
  );
  const [methodId, setMethodId] = useState<CalculationMethodId>(() =>
    loadLS<CalculationMethodId>('yaqeen_method', CITIES[0].method)
  );
  const [hijriOffset, setHijriOffset] = useState<number>(() =>
    loadLS<number>('yaqeen_hijri_offset', 0)
  );

  useEffect(() => {
    try {
      localStorage.setItem('yaqeen_city', JSON.stringify(selectedCity));
      localStorage.setItem('yaqeen_method', JSON.stringify(methodId));
      localStorage.setItem('yaqeen_hijri_offset', JSON.stringify(hijriOffset));
    } catch {
      // ignore
    }
  }, [selectedCity, methodId, hijriOffset]);

  const dateKey = getDateKey(now);
  const weekStamp = getWeekStamp(now);

  const todayTimes = useMemo(() => {
    const cityTz = resolveCityTimezone(selectedCity);
    const noon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
    const offsetHours = getCityTimezoneOffsetHours(noon, cityTz, selectedCity.timezoneOffset);
    return calculatePrayerTimes(
      noon,
      selectedCity.lat,
      selectedCity.lng,
      methodId,
      offsetHours
    );
  }, [dateKey, selectedCity, methodId]);

  const tomorrowTimes = useMemo(() => {
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0, 0, 0);
    const cityTz = resolveCityTimezone(selectedCity);
    const offsetHours = getCityTimezoneOffsetHours(t, cityTz, selectedCity.timezoneOffset);
    return calculatePrayerTimes(
      t,
      selectedCity.lat,
      selectedCity.lng,
      methodId,
      offsetHours
    );
  }, [dateKey, selectedCity, methodId]);

  const nextPrayer = useMemo(
    () => getNextPrayer(now, todayTimes, tomorrowTimes),
    [now, todayTimes, tomorrowTimes]
  );

  // Habits State (persisted locally — medications start EMPTY so users add their own!)
  const [sadaqahEntries, setSadaqahEntries] = useState<SadaqahEntry[]>(() =>
    loadLS<SadaqahEntry[]>('yaqeen_sadaqah', [])
  );
  const [waterGoal, setWaterGoal] = useState<number>(() => loadLS<number>('yaqeen_water_goal', 8));
  const [waterByDate, setWaterByDate] = useState<Record<string, number>>(() =>
    loadLS<Record<string, number>>('yaqeen_water_by_date', {})
  );
  const [medications, setMedications] = useState<MedicationItem[]>(() =>
    loadLS<MedicationItem[]>('yaqeen_medications', [])
  );
  const [customHabits, setCustomHabits] = useState<CustomHabit[]>(() =>
    loadLS<CustomHabit[]>('yaqeen_habits', DEFAULT_HABITS)
  );
  const [fridayStore, setFridayStore] = useState<{ week: string; checks: Record<string, boolean> }>(() =>
    loadLS('yaqeen_friday_checks', { week: weekStamp, checks: {} })
  );
  const [salawatCount, setSalawatCount] = useState<number>(() =>
    loadLS<number>('yaqeen_salawat_count', 0)
  );
  const [prayerLogByDate, setPrayerLogByDate] = useState<
    Record<string, Partial<Record<Exclude<PrayerKey, 'sunrise'>, PrayerLogStatus>>>
  >(() => loadLS('yaqeen_prayer_log', {}));

  useEffect(() => {
    try {
      localStorage.setItem('yaqeen_sadaqah', JSON.stringify(sadaqahEntries));
      localStorage.setItem('yaqeen_water_goal', JSON.stringify(waterGoal));
      localStorage.setItem('yaqeen_water_by_date', JSON.stringify(waterByDate));
      localStorage.setItem('yaqeen_medications', JSON.stringify(medications));
      localStorage.setItem('yaqeen_habits', JSON.stringify(customHabits));
      localStorage.setItem('yaqeen_friday_checks', JSON.stringify(fridayStore));
      localStorage.setItem('yaqeen_salawat_count', JSON.stringify(salawatCount));
      localStorage.setItem('yaqeen_prayer_log', JSON.stringify(prayerLogByDate));
    } catch {
      // ignore
    }
  }, [sadaqahEntries, waterGoal, waterByDate, medications, customHabits, fridayStore, salawatCount, prayerLogByDate]);

  const handleSetPrayerStatus = (
    dKey: string,
    prayer: Exclude<PrayerKey, 'sunrise'>,
    status: PrayerLogStatus
  ) => {
    setPrayerLogByDate((prev) => ({
      ...prev,
      [dKey]: {
        ...(prev[dKey] ?? {}),
        [prayer]: status,
      },
    }));
  };

  const fridayChecklist = fridayStore.week === weekStamp ? fridayStore.checks : {};
  const waterCups = waterByDate[dateKey] ?? 0;

  // Notification settings & panel
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(() => ({
    ...DEFAULT_NOTIF_SETTINGS,
    ...loadLS<Partial<NotificationSettings>>('yaqeen_notif_settings', {}),
  }));
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [notifHistory, setNotifHistory] = useState<ActiveToast[]>(() =>
    loadLS<ActiveToast[]>('yaqeen_notif_history_v1', [])
  );
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [notifBarOpen, setNotifBarOpen] = useState(false);
  const [notifPromptDismissed, setNotifPromptDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('yaqeen_notif_prompt_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const firedRef = useRef<Set<string>>(
    new Set(
      (() => {
        const stored = loadLS<string[]>('yaqeen_fired_alerts_v1', []);
        const todayPrefix = `${getDateKey(new Date())}-`;
        return Array.isArray(stored)
          ? stored.filter((k) => typeof k === 'string' && k.startsWith(todayPrefix))
          : [];
      })()
    )
  );
  const persistFiredKey = (key: string) => {
    firedRef.current.add(key);
    try {
      const todayPrefix = `${getDateKey(new Date())}-`;
      const trimmed = Array.from(firedRef.current)
        .filter((k) => k.startsWith(todayPrefix))
        .slice(-120);
      firedRef.current = new Set(trimmed);
      localStorage.setItem('yaqeen_fired_alerts_v1', JSON.stringify(trimmed));
    } catch {
      // ignore quota
    }
  };
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const adhanAttemptRef = useRef<{ voiceId: NotificationSettings['adhanVoiceId']; label: string; idx: number } | null>(null);
  const adhanBlobRef = useRef<string | null>(null);
  const activeQuranBlobRef = useRef<string | null>(null);
  const surahPlaybackRef = useRef<{ rawUrl: string; candidates: string[]; idx: number } | null>(null);
  const [adhanBannerTitle, setAdhanBannerTitle] = useState<string | null>(null);
  const [pushActive, setPushActive] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [swStatus, setSwStatus] = useState<'checking' | SwDiagnosticStatus>('checking');
  const [pushFeedback, setPushFeedback] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
  } | null>(null);

  // Keep Notification.permission (Web) or Capacitor native permissions in sync
  useEffect(() => {
    if (isCapacitorNative()) {
      const syncNative = () => {
        void checkNativeNotificationPermissions().then((perms) => {
          setNotifPermission(
            perms.local === 'granted'
              ? 'granted'
              : perms.local === 'denied'
              ? 'denied'
              : perms.local === 'unsupported'
              ? 'unsupported'
              : 'default'
          );
          if (perms.local === 'granted') {
            setPushActive(true);
          }
        });
      };
      syncNative();
      const removeResume = registerNativeResumeListener(syncNative);
      return () => removeResume();
    }
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifPermission('unsupported');
      return;
    }
    const syncPerm = () => {
      const current = Notification.permission;
      setNotifPermission(current);
      if (current === 'denied') {
        setPushActive(false);
      }
    };
    window.addEventListener('focus', syncPerm);
    document.addEventListener('visibilitychange', syncPerm);
    let permStatus: PermissionStatus | null = null;
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      navigator.permissions
        .query({ name: 'notifications' as PermissionName })
        .then((status) => {
          permStatus = status;
          status.addEventListener('change', syncPerm);
        })
        .catch(() => undefined);
    }
    return () => {
      window.removeEventListener('focus', syncPerm);
      document.removeEventListener('visibilitychange', syncPerm);
      permStatus?.removeEventListener('change', syncPerm);
    };
  }, []);

  // Configure native StatusBar / NavigationBar with Yaqeen green brand colors
  useEffect(() => {
    void configureNativeStatusBar(isDark);
  }, [isDark]);

  // Check Service Worker status & keep Web Push subscription synced ONLY outside Capacitor native mode
  useEffect(() => {
    if (isCapacitorNative()) {
      setSwStatus('ready');
      return;
    }
    let cancelled = false;
    waitForActiveServiceWorker(4000)
      .then((res) => {
        if (!cancelled) setSwStatus(res.status);
      })
      .catch(() => {
        if (!cancelled) setSwStatus('missing');
      });

    if (!isWebPushSupported() || notifPermission !== 'granted') {
      setPushActive(false);
      return () => {
        cancelled = true;
      };
    }
    getActivePushSubscription()
      .then((sub) => {
        if (cancelled) return;
        if (sub) {
          setPushActive(true);
          void syncPushSubscription(notifSettings, selectedCity, methodId, false).then((r) => {
            if (!cancelled && !r.ok) {
              setPushActive(false);
            }
          });
        } else {
          setPushActive(false);
        }
      })
      .catch(() => {
        if (!cancelled) setPushActive(false);
      });
    return () => {
      cancelled = true;
    };
  }, [notifSettings, selectedCity, methodId, notifPermission]);

  // Native Capacitor: ensure channels exist and schedule prayer & pre-Adhan alerts on open, settings/city/method change, new day, and app resume
  useEffect(() => {
    if (!isCapacitorNative()) return;
    const runSchedule = () => {
      void ensureYaqeenAndroidChannels().then(() =>
        scheduleAndroidPrayerNotifications(notifSettings, selectedCity, methodId)
      );
    };
    runSchedule();
    const removeResume = registerNativeResumeListener(runSchedule);
    return () => removeResume();
  }, [notifSettings, selectedCity, methodId, dateKey]);

  useEffect(() => {
    try {
      localStorage.setItem('yaqeen_notif_settings', JSON.stringify(notifSettings));
    } catch {
      // ignore
    }
    const px =
      notifSettings.fontScale === 'small' ? '14.5px' : notifSettings.fontScale === 'large' ? '17.5px' : '16px';
    document.documentElement.style.fontSize = px;
    if (adhanAudioRef.current) {
      adhanAudioRef.current.volume = notifSettings.adhanVolume;
    }
  }, [notifSettings]);

  const stopAdhanAudio = () => {
    if (adhanAudioRef.current) {
      adhanAudioRef.current.pause();
      adhanAudioRef.current.currentTime = 0;
    }
    adhanAttemptRef.current = null;
    setAdhanBannerTitle(null);
  };

  const buildAdhanCandidates = (voiceId: NotificationSettings['adhanVoiceId']) => {
    const voice = ADHAN_VOICES.find((v) => v.id === voiceId) ?? ADHAN_VOICES[0];
    const out: string[] = [];
    for (const u of [voice.url, ...(voice.fallbackUrls ?? [])]) {
      if (!u) continue;
      if (!out.includes(u)) out.push(u);
      const proxied = toAudioProxyUrl(u);
      if (!out.includes(proxied)) out.push(proxied);
    }
    return { voice, candidates: out };
  };

  const tryPlayNextRealAdhanUrl = () => {
    const attempt = adhanAttemptRef.current;
    const audio = adhanAudioRef.current;
    if (!attempt || !audio) return false;
    const { candidates } = buildAdhanCandidates(attempt.voiceId);
    const nextIdx = attempt.idx + 1;
    if (nextIdx >= candidates.length) {
      setAdhanBannerTitle(null);
      adhanAttemptRef.current = null;
      return false;
    }
    attempt.idx = nextIdx;
    audio.src = candidates[nextIdx];
    audio.volume = notifSettings.adhanVolume;
    audio.load();
    audio.play().catch(() => {
      tryPlayNextRealAdhanUrl();
    });
    return true;
  };

  const playAdhanByVoice = (voiceId: NotificationSettings['adhanVoiceId'], label: string) => {
    unlockAudioEngine();
    stopAdhanAudio();
    const { voice, candidates } = buildAdhanCandidates(voiceId);
    const audio = adhanAudioRef.current;
    if (!audio) return;
    adhanAttemptRef.current = { voiceId, label, idx: 0 };
    setAdhanBannerTitle(`${label} · ${voice.title}`);
    void getCachedAudioObjectUrl('yaqeen-adhan-audio-v2', voice.url).then((blobUrl) => {
      if (adhanBlobRef.current) {
        try {
          URL.revokeObjectURL(adhanBlobRef.current);
        } catch {
          // ignore
        }
        adhanBlobRef.current = null;
      }
      if (blobUrl) {
        // Start idx at -1 so if cached blob fails, fallback tries candidates[0] (fresh direct URL) first
        if (adhanAttemptRef.current) adhanAttemptRef.current.idx = -1;
        adhanBlobRef.current = blobUrl;
        audio.src = blobUrl;
      } else {
        audio.src = candidates[0];
      }
      audio.volume = notifSettings.adhanVolume;
      audio.load();
      audio.play().catch(() => {
        tryPlayNextRealAdhanUrl();
      });
    });
  };

  const pushAlert = (
    title: string,
    body: string,
    skipChime = false,
    extra?: {
      requireInteraction?: boolean;
      url?: string;
      playAdhan?: boolean;
      label?: string;
      isFajr?: boolean;
      voiceId?: string;
      kind?: ActiveToast['kind'];
      surah?: number;
      ayah?: number;
      tag?: string;
      actions?: { action: string; title: string }[];
    }
  ) => {
    const inferredKind: NonNullable<ActiveToast['kind']> = extra?.kind
      ? extra.kind
      : extra?.playAdhan
      ? 'adhan'
      : title.includes('صلِّ') || title.includes('الصلاة على النبي')
      ? 'salawat'
      : title.includes('استغفار') || title.includes('تسبيح')
      ? 'istighfar'
      : title.includes('نفحات')
      ? 'nafaha'
      : title.includes('أذكار')
      ? 'adhkar'
      : title.includes('الورد') || title.includes('الكهف')
      ? 'wird'
      : 'general';

    const newEntry: ActiveToast = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      body,
      timestamp: Date.now(),
      kind: inferredKind,
      voiceId: (extra?.voiceId as NotificationSettings['adhanVoiceId'] | undefined) ?? notifSettings.adhanVoiceId,
      label: extra?.label ?? title,
      isFajr: Boolean(extra?.isFajr),
    };

    // Record silently in notification history (no in-app floating toast boxes — OS notification bar ONLY)
    setNotifHistory((prev) => {
      const next = [newEntry, ...prev].slice(0, 20);
      try {
        localStorage.setItem('yaqeen_notif_history_v1', JSON.stringify(next));
      } catch {
        // ignore quota
      }
      return next;
    });
    setUnreadNotifs((c) => c + 1);

    const speakReminderMale = (kind: NonNullable<ActiveToast['kind']>, spokenTitle: string, surah?: number, ayah?: number) => {
      const vol = notifSettings.adhanVolume;
      if (kind === 'salawat') {
        const idx = Math.floor(Date.now() / 1000) % SALAWAT_AUDIO_URLS.length;
        const rotated = [...SALAWAT_AUDIO_URLS.slice(idx), ...SALAWAT_AUDIO_URLS.slice(0, idx)];
        playMaleNotificationVoice({ volume: vol, audioUrls: rotated, spokenFallbackText: spokenTitle });
        return;
      }
      if (kind === 'istighfar') {
        const idx = Math.floor(Date.now() / 1000) % ISTIGHFAR_AUDIO_URLS.length;
        const rotated = [...ISTIGHFAR_AUDIO_URLS.slice(idx), ...ISTIGHFAR_AUDIO_URLS.slice(0, idx)];
        playMaleNotificationVoice({ volume: vol, audioUrls: rotated, spokenFallbackText: spokenTitle });
        return;
      }
      if (kind === 'nafaha') {
        const matched =
          surah && ayah
            ? { surah, ayah }
            : QURANIC_NAFAHAT.find((v) => spokenTitle.includes(v.source)) ??
              QURANIC_NAFAHAT[Math.floor(Date.now() / 60000) % QURANIC_NAFAHAT.length];
        const sStr = String(matched.surah).padStart(3, '0');
        const aStr = String(matched.ayah).padStart(3, '0');
        playMaleNotificationVoice({
          volume: vol,
          audioUrls: [`https://everyayah.com/data/Alafasy_128kbps/${sStr}${aStr}.mp3`],
          spokenFallbackText: spokenTitle,
        });
        return;
      }
      playMaleNotificationVoice({ volume: vol, spokenFallbackText: spokenTitle });
    };

    if (notifSettings.soundEnabled && !skipChime) {
      unlockAudioEngine();
      playGentleChime(notifSettings.adhanVolume);
      if (!extra?.playAdhan && title.trim()) {
        window.setTimeout(() => {
          speakReminderMale(inferredKind, title, extra?.surah, extra?.ayah);
        }, 280);
      }
    }

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      const uniqueTag =
        extra?.tag ||
        (extra?.playAdhan
          ? `yaqeen-adhan-${Date.now()}`
          : `yaqeen-${title}-${Date.now()}`);
      const notifOptions: NotificationOptions & {
        vibrate?: number[];
        renotify?: boolean;
        silent?: boolean;
        image?: string;
        actions?: { action: string; title: string }[];
      } = {
        body,
        dir: 'rtl',
        lang: 'ar',
        icon: '/pwa-192x192.png?v=2',
        badge: '/pwa-192x192.png?v=2',
        tag: uniqueTag,
        renotify: true,
        silent: !notifSettings.soundEnabled,
        requireInteraction: Boolean(extra?.requireInteraction),
        vibrate: extra?.requireInteraction
          ? [450, 200, 450, 200, 600, 200, 450]
          : [180, 90, 180],
        ...(extra?.playAdhan ? { image: '/pwa-512x512.png?v=2' } : {}),
        data: {
          url: extra?.url || '/',
          playAdhan: Boolean(extra?.playAdhan),
          label: extra?.label,
          isFajr: Boolean(extra?.isFajr),
          voiceId: extra?.voiceId,
        },
        ...(extra?.actions ? { actions: extra.actions } : {}),
      };
      const minimalOptions: NotificationOptions = {
        body,
        dir: 'rtl',
        lang: 'ar',
        icon: '/pwa-192x192.png?v=2',
        tag: uniqueTag,
        silent: !notifSettings.soundEnabled,
        data: notifOptions.data,
      };
      const showFallbackNotification = () => {
        try {
          // Strip actions/image/vibrate because new Notification() throws TypeError on SW-only fields
          new Notification(title, minimalOptions);
        } catch {
          // Android Chrome forbids new Notification() — rely on ServiceWorkerRegistration.showNotification
        }
      };
      const showViaReg = (reg: ServiceWorkerRegistration) =>
        reg
          .showNotification(title, notifOptions)
          .catch(() => reg.showNotification(title, minimalOptions))
          .catch(showFallbackNotification);

      if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistration === 'function') {
        const timeout = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 3500));
        Promise.race([navigator.serviceWorker.ready.catch(() => null), timeout])
          .then((reg) => {
            if (reg && typeof reg.showNotification === 'function') {
              return showViaReg(reg);
            }
            return navigator.serviceWorker
              .getRegistration()
              .then((existing) =>
                existing && typeof existing.showNotification === 'function'
                  ? showViaReg(existing)
                  : showFallbackNotification()
              )
              .catch(showFallbackNotification);
          })
          .catch(showFallbackNotification);
      } else {
        showFallbackNotification();
      }
    }
  };

  const handleEnableBackgroundPush = async (): Promise<boolean> => {
    if (isCapacitorNative()) {
      setPushBusy(true);
      setPushFeedback(null);
      try {
        const perms = await requestNativeNotificationPermissions();
        if (perms.local === 'granted') {
          setNotifPermission('granted');
          setPushActive(true);
          const count = await scheduleAndroidPrayerNotifications(notifSettings, selectedCity, methodId);
          const msg = `تم تفعيل إشعارات التطبيق وجدولة ${count} تنبيه للأذان وما قبل الصلاة بنجاح.`;
          setPushFeedback({ type: 'success', text: msg });
          pushAlert('تم تفعيل الإشعارات', msg, false);
          return true;
        }
        if (perms.local === 'denied') {
          setNotifPermission('denied');
          setPushActive(false);
          const msg = 'تم رفض إذن الإشعارات من إعدادات الهاتف. افتح إعدادات التطبيق واسمح بالإشعارات.';
          setPushFeedback({ type: 'error', text: msg });
          return false;
        }
        setNotifPermission('default');
        setPushFeedback({
          type: 'warning',
          text: 'لم تكتمل الموافقة على إذن الإشعارات بعد. اضغط الزر مجدداً واختر السماح.',
        });
        return false;
      } finally {
        setPushBusy(false);
      }
    }
    if (typeof window === 'undefined' || !('Notification' in window)) {
      const msg =
        'متصفحك الحالي لا يدعم إشعارات المتصفح/الخلفية. على آيفون أضف الموقع إلى الشاشة الرئيسية أولاً (iOS 16.4+).';
      setNotifPermission('unsupported');
      setPushFeedback({ type: 'error', text: msg });
      pushAlert('تنبيه', msg, true);
      return false;
    }
    setPushBusy(true);
    setPushFeedback(null);
    try {
      let perm = Notification.permission;
      setNotifPermission(perm);
      if (perm === 'default') {
        perm = await Notification.requestPermission();
        setNotifPermission(perm);
      }
      if (perm === 'denied') {
        const msg =
          'تم رفض إذن الإشعارات من المتصفح. افتح إعدادات الموقع (أيقونة القفل بجانب الرابط) ← الإشعارات ← سماح، ثم حدّث الصفحة.';
        setPushActive(false);
        setPushFeedback({ type: 'error', text: msg });
        pushAlert('تم رفض إذن الإشعارات', msg, true);
        return false;
      }
      if (perm !== 'granted') {
        const msg =
          'لم تكتمل الموافقة على إذن الإشعارات. اضغط الزر مجدداً واختر «سماح / Allow».';
        setPushFeedback({ type: 'warning', text: msg });
        pushAlert('مطلوب السماح بالإشعارات', msg, true);
        return false;
      }

      const swCheck = await waitForActiveServiceWorker(6000);
      setSwStatus(swCheck.status);

      const res = await syncPushSubscription(notifSettings, selectedCity, methodId, true);
      if (res.ok) {
        setPushActive(true);
        const msg =
          'تم تفعيل ومزامنة إشعارات شريط الموبايل والخلفية بنجاح — ستصلك تنبيهات الأذان والأذكار حتى لو التطبيق مغلق.';
        setPushFeedback({ type: 'success', text: msg });
        pushAlert('تم تفعيل إشعارات شريط الموبايل', msg, false);
        return true;
      }
      setPushActive(false);
      const failMsg =
        res.errorMessage ||
        'تعذّر ربط إشعارات الخلفية الآن — ستظل تنبيهات المتصفح المحلية تعمل أثناء فتح الموقع.';
      setPushFeedback({ type: 'error', text: failMsg });
      pushAlert('تعذّر تفعيل إشعارات الخلفية', failMsg, false);
      return false;
    } catch (err) {
      const msg =
        err instanceof Error
          ? `فشل تفعيل الإشعارات: ${err.message}`
          : 'حدث خطأ غير متوقع أثناء تفعيل الإشعارات.';
      setPushActive(false);
      setPushFeedback({ type: 'error', text: msg });
      return false;
    } finally {
      setPushBusy(false);
    }
  };

  const handleRequestPermission = () => {
    void handleEnableBackgroundPush();
  };

  const triggerBarTest = async (
    kind: 'general' | 'salawat' | 'istighfar' | 'nafaha' | 'adhan',
    title: string,
    body: string,
    voiceId?: NotificationSettings['adhanVoiceId']
  ) => {
    unlockAudioEngine();
    setPushFeedback(null);
    if (isCapacitorNative()) {
      const chosenVoice = voiceId ?? notifSettings.adhanVoiceId;
      const res = await sendNativeDiagnosticNotification(
        kind === 'adhan' ? 'adhan' : 'pre-prayer',
        chosenVoice,
        selectedCity.name,
        'الظهر',
        notifSettings.prayerLeadMinutes > 0 ? notifSettings.prayerLeadMinutes : 10
      );
      setPushFeedback(
        res.ok
          ? { type: 'success', text: 'تمت جدولة إشعار التجربة وسيظهر في شريط الهاتف خلال ثانيتين.' }
          : { type: 'error', text: res.error || 'تعذّر إرسال إشعار التجربة على الهاتف.' }
      );
      return;
    }
    if (typeof window === 'undefined' || !('Notification' in window)) {
      const msg = 'متصفحك الحالي لا يدعم إشعارات المتصفح.';
      setPushFeedback({ type: 'error', text: msg });
      pushAlert(title, body, false, { kind });
      return;
    }

    let currentPerm = Notification.permission;
    setNotifPermission(currentPerm);
    let isPushActiveNow = pushActive;

    if (currentPerm === 'default') {
      currentPerm = await Notification.requestPermission().catch(
        () => 'default' as NotificationPermission
      );
      setNotifPermission(currentPerm);
    }

    if (currentPerm === 'denied') {
      setPushActive(false);
      setPushFeedback({
        type: 'error',
        text: 'إذن الإشعارات محظور من المتصفح — افتح إعدادات الموقع واسمح بالإشعارات ليظهر التنبيه على شريط الموبايل.',
      });
    } else if (currentPerm !== 'granted') {
      setPushFeedback({
        type: 'warning',
        text: 'لم يتم منح إذن الإشعارات بعد — اختر «سماح / Allow» لإظهار إشعار شريط الموبايل.',
      });
    } else if (!isPushActiveNow) {
      const res = await syncPushSubscription(notifSettings, selectedCity, methodId, true);
      if (res.ok) {
        setPushActive(true);
        isPushActiveNow = true;
      } else {
        setPushFeedback({
          type: 'warning',
          text:
            res.errorMessage ||
            'إشعارات الخلفية غير مرتبطة حالياً — تم إرسال تجربة محلية عبر المتصفح.',
        });
      }
    }

    const chosenVoice = voiceId ?? notifSettings.adhanVoiceId;
    const isAdhan = kind === 'adhan';
    const isFajr = chosenVoice === 'fajr-alafasy';
    if (isPushActiveNow && currentPerm === 'granted') {
      const testRes = await sendServerPushTest(kind, chosenVoice, notifSettings.soundEnabled);
      if (testRes.ok) {
        setPushFeedback({
          type: 'success',
          text: 'تم إرسال إشعار الخلفية التجريبي من الخادم بنجاح إلى شريط الإشعارات.',
        });
        const entry: ActiveToast = {
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title,
          body,
          timestamp: Date.now(),
          kind,
          voiceId: chosenVoice,
          label: isFajr ? 'أذان الفجر المبارك' : 'أذان الصلاة',
          isFajr,
        };
        setNotifHistory((prev) => {
          const next = [entry, ...prev].slice(0, 20);
          try {
            localStorage.setItem('yaqeen_notif_history_v1', JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        setUnreadNotifs((c) => c + 1);
        if (notifSettings.soundEnabled && !isAdhan) {
          playGentleChime(notifSettings.adhanVolume);
          window.setTimeout(() => {
            if (kind === 'salawat') {
              playMaleNotificationVoice({
                volume: notifSettings.adhanVolume,
                audioUrls: SALAWAT_AUDIO_URLS,
                spokenFallbackText: title,
              });
            } else if (kind === 'istighfar') {
              playMaleNotificationVoice({
                volume: notifSettings.adhanVolume,
                audioUrls: ISTIGHFAR_AUDIO_URLS,
                spokenFallbackText: title,
              });
            } else if (kind === 'nafaha') {
              const v = QURANIC_NAFAHAT[Math.floor(Date.now() / 60000) % QURANIC_NAFAHAT.length];
              const sStr = String(v.surah).padStart(3, '0');
              const aStr = String(v.ayah).padStart(3, '0');
              playMaleNotificationVoice({
                volume: notifSettings.adhanVolume,
                audioUrls: [`https://everyayah.com/data/Alafasy_128kbps/${sStr}${aStr}.mp3`],
                spokenFallbackText: title,
              });
            } else {
              playMaleNotificationVoice({ volume: notifSettings.adhanVolume, spokenFallbackText: title });
            }
          }, 260);
        }
        return;
      }
      setPushFeedback({
        type: 'warning',
        text: `${testRes.errorMessage || 'تعذّر إرسال إشعار الخلفية.'} تم تشغيل بديل الإشعار المحلي.`,
      });
    }
    pushAlert(title, body, false, {
      kind,
      requireInteraction: isAdhan,
      playAdhan: isAdhan,
      label: isFajr ? 'أذان الفجر المبارك' : 'أذان الصلاة',
      isFajr,
      voiceId: chosenVoice,
      url: isAdhan
        ? `/?playAdhan=${isFajr ? 'fajr' : 'dhuhr'}&voice=${chosenVoice}&isFajr=${isFajr ? '1' : '0'}`
        : '/',
      actions: isAdhan
        ? [
            { action: 'play', title: 'فيديو الأذان' },
            { action: 'dua', title: 'دعاء بعد الأذان' },
          ]
        : undefined,
    });
  };

  // Real-time reminder scheduler (runs every 20s)
  useEffect(() => {
    if (!notifSettings.masterEnabled) return;

    const checkReminders = () => {
      const current = new Date();
      const dKey = getDateKey(current);
      const hh = String(current.getHours()).padStart(2, '0');
      const mm = String(current.getMinutes()).padStart(2, '0');
      const hhmm = `${hh}:${mm}`;

      const fireOnce = (
        key: string,
        title: string,
        body: string,
        skipChime = false,
        extra?: { kind?: ActiveToast['kind']; surah?: number; ayah?: number }
      ) => {
        const fullKey = `${dKey}-${hhmm}-${key}`;
        if (firedRef.current.has(fullKey)) return;
        persistFiredKey(fullKey);
        pushAlert(title, body, skipChime, extra);
      };

      const minsNow = current.getHours() * 60 + current.getMinutes();
      const nowMs = current.getTime();

      // 1. Prayer time alerts & optional auto-Adhan video (with 5-min catch-up window on reopen/throttle)
      const prayerKeys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
      prayerKeys.forEach((pk) => {
        if (!notifSettings.prayersEnabled[pk]) return;
        const prayerMs = todayTimes[pk].getTime();
        const targetMs = prayerMs - notifSettings.prayerLeadMinutes * 60 * 1000;
        const diffTargetMs = nowMs - targetMs;

        // Dedicated 10-minute pre-Adhan reminder alert (2-min catch-up window, skipped once Adhan arrives)
        if ((notifSettings.tenMinReminderEnabled ?? true) && notifSettings.prayerLeadMinutes !== 10) {
          const tenTargetMs = prayerMs - 10 * 60 * 1000;
          const diffTenMs = nowMs - tenTargetMs;
          if (diffTenMs >= 0 && diffTenMs <= 2 * 60 * 1000 && nowMs < prayerMs) {
            const tenKey = `${dKey}-prayer10-${pk}`;
            if (!firedRef.current.has(tenKey)) {
              persistFiredKey(tenKey);
              pushAlert(
                `اقتربت صلاة ${PRAYER_LABELS[pk]}`,
                `متبقي ١٠ دقائق على أذان ${PRAYER_LABELS[pk]} — استعد للصلاة والوضوء`,
                false,
                { tag: `yaqeen-prayer10-${pk}-${dKey}` }
              );
            }
          }
        }

        if (diffTargetMs >= 0 && diffTargetMs <= 5 * 60 * 1000) {
          const isExactAdhan = notifSettings.prayerLeadMinutes === 0;
          const shouldPlayAdhan = isExactAdhan && notifSettings.adhanAutoPlay;
          const chosenVoice =
            pk === 'fajr' && notifSettings.adhanUseSpecialFajr
              ? 'fajr-alafasy'
              : notifSettings.adhanVoiceId;
          const adhanUrl = `/?playAdhan=${pk}&voice=${chosenVoice}&isFajr=${pk === 'fajr' ? '1' : '0'}`;
          const msg = isExactAdhan
            ? `حان الآن موعد أذان ${PRAYER_LABELS[pk]} — اضغط لتشغيل فيديو الأذان والدعاء`
            : `متبقي ${notifSettings.prayerLeadMinutes} دقائق على أذان ${PRAYER_LABELS[pk]}`;
          const fullKey = `${dKey}-prayer-${pk}-${notifSettings.prayerLeadMinutes}`;
          if (!firedRef.current.has(fullKey)) {
            persistFiredKey(fullKey);
            pushAlert(`صلاة ${PRAYER_LABELS[pk]}`, msg, shouldPlayAdhan, {
              requireInteraction: isExactAdhan,
              url: adhanUrl,
              playAdhan: isExactAdhan,
              label: `أذان ${PRAYER_LABELS[pk]}`,
              isFajr: pk === 'fajr',
              voiceId: chosenVoice,
              tag: `yaqeen-prayer-${pk}-${dKey}`,
              actions: isExactAdhan
                ? [
                    { action: 'play', title: 'فيديو الأذان' },
                    { action: 'dua', title: 'دعاء بعد الأذان' },
                  ]
                : undefined,
            });
            if (shouldPlayAdhan) {
              stopAllAppAudio('adhan');
              if (audioRef.current && !audioRef.current.paused) {
                audioRef.current.pause();
                setIsAudioPlaying(false);
              }
              if (radioAudioRef.current && !radioAudioRef.current.paused) {
                radioAudioRef.current.pause();
                setRadioStatus('idle');
              }
              setAdhanVideo({
                open: true,
                label: `أذان ${PRAYER_LABELS[pk]}`,
                isFajr: pk === 'fajr',
                initialPhase: 'adhan',
                voiceId: chosenVoice,
              });
            }
          }
        }
      });

      // 1b. Periodic Salawat 'ala Muhammad reminder (timestamp-backed so throttled timers never skip it)
      if (
        notifSettings.salawatEnabled &&
        current.getHours() >= notifSettings.salawatStartHour &&
        current.getHours() <= notifSettings.salawatEndHour &&
        notifSettings.salawatIntervalMinutes > 0
      ) {
        const lastSalawatKey = 'yaqeen_last_salawat_ts';
        const nowMs = current.getTime();
        const intervalMs = notifSettings.salawatIntervalMinutes * 60 * 1000;
        let lastSalawat = Number(localStorage.getItem(lastSalawatKey) || '0');
        if (!lastSalawat) {
          localStorage.setItem(lastSalawatKey, String(nowMs));
          lastSalawat = nowMs;
        }
        if (nowMs - lastSalawat >= intervalMs || minsNow % notifSettings.salawatIntervalMinutes === 0) {
          if (nowMs - lastSalawat >= Math.min(intervalMs, 55 * 1000)) {
            localStorage.setItem(lastSalawatKey, String(nowMs));
            const phraseIdx = Math.floor(minsNow / Math.max(1, notifSettings.salawatIntervalMinutes)) % SALAWAT_PHRASES.length;
            fireOnce(`salawat-${hhmm}`, 'صلِّ على محمد ﷺ', SALAWAT_PHRASES[phraseIdx], false, { kind: 'salawat' });
          }
        }
      }

      // 1c. Periodic Istighfar & Tasbih reminder (timestamp-backed)
      if (
        notifSettings.istighfarEnabled &&
        current.getHours() >= 7 &&
        current.getHours() <= 23 &&
        notifSettings.istighfarIntervalMinutes > 0
      ) {
        const lastIstKey = 'yaqeen_last_istighfar_ts';
        const nowMs = current.getTime();
        const intervalMs = notifSettings.istighfarIntervalMinutes * 60 * 1000;
        let lastIst = Number(localStorage.getItem(lastIstKey) || '0');
        if (!lastIst) {
          localStorage.setItem(lastIstKey, String(nowMs));
          lastIst = nowMs;
        }
        if (nowMs - lastIst >= intervalMs || minsNow % notifSettings.istighfarIntervalMinutes === 0) {
          if (nowMs - lastIst >= Math.min(intervalMs, 55 * 1000)) {
            localStorage.setItem(lastIstKey, String(nowMs));
            const phraseIdx =
              Math.floor(minsNow / Math.max(1, notifSettings.istighfarIntervalMinutes)) % ISTIGHFAR_PHRASES.length;
            fireOnce(`istighfar-${hhmm}`, 'ذكر واستغفار وتسبيح', ISTIGHFAR_PHRASES[phraseIdx], false, { kind: 'istighfar' });
          }
        }
      }

      // 1c-2. Periodic Quranic Nafahat reminder (every 5 hours by default)
      if (notifSettings.nafahatEnabled && notifSettings.nafahatIntervalHours > 0) {
        const lastNafKey = 'yaqeen_last_nafaha_ts';
        const nowMs = current.getTime();
        const intervalMs = notifSettings.nafahatIntervalHours * 60 * 60 * 1000;
        let lastNaf = Number(localStorage.getItem(lastNafKey) || '0');
        if (!lastNaf) {
          localStorage.setItem(lastNafKey, String(nowMs));
          lastNaf = nowMs;
        } else if (nowMs - lastNaf >= intervalMs) {
          localStorage.setItem(lastNafKey, String(nowMs));
          const nafIdx = Math.floor(nowMs / intervalMs) % QURANIC_NAFAHAT.length;
          const v = QURANIC_NAFAHAT[nafIdx];
          fireOnce(
            `nafaha-${Math.floor(nowMs / 60000)}`,
            `نفحات قرآنية · ${v.source}`,
            `﴿ ${v.text} ﴾ — ${v.reflection}`,
            false,
            { kind: 'nafaha', surah: v.surah, ayah: v.ayah }
          );
        }
      }

      // 1d. Morning / Evening Adhkar & Quran Wird reminders
      if (notifSettings.morningAdhkarEnabled && hhmm === notifSettings.morningAdhkarTime) {
        fireOnce('adhkar-morning', 'أذكار الصباح', 'حصّن يومك الآن بقراءة أذكار الصباح والسكينة.');
      }
      if (notifSettings.eveningAdhkarEnabled) {
        const [eh, em] = (notifSettings.eveningAdhkarTime || '17:30').split(':').map(Number);
        const configuredMin =
          Number.isFinite(eh) && Number.isFinite(em) ? eh * 60 + em : 17 * 60 + 30;
        const maghribMin = todayTimes.maghrib.getHours() * 60 + todayTimes.maghrib.getMinutes();
        const effectiveEveningMin = Math.max(configuredMin, maghribMin);
        // Never fire evening adhkar before Maghrib; if configured earlier, wait until Maghrib
        if (
          nowMs >= todayTimes.maghrib.getTime() &&
          minsNow >= effectiveEveningMin &&
          minsNow <= effectiveEveningMin + 4
        ) {
          const eveningKey = `${dKey}-adhkar-evening`;
          if (!firedRef.current.has(eveningKey)) {
            persistFiredKey(eveningKey);
            pushAlert('أذكار المساء', 'حان وقت أذكار المساء لحفظك وطمأنينة قلبك.', false, {
              tag: `yaqeen-evening-${dKey}`,
            });
          }
        }
      }
      if (notifSettings.wirdReminderEnabled && hhmm === notifSettings.wirdReminderTime) {
        fireOnce('wird-daily', 'تذكير الورد القرآني', 'لا تنسَ وردك اليومي من كتاب الله ولو بصفحة واحدة.');
      }
      if (notifSettings.qiyamEnabled && hhmm === notifSettings.qiyamTime) {
        fireOnce('qiyam-night', 'قيام الليل والوتر', 'ركعتان في جوف الليل ودعوة صادقة قبل الفجر.');
      }

      // 2. Sadaqah reminder
      if (notifSettings.sadaqahEnabled && hhmm === notifSettings.sadaqahTime) {
        fireOnce('sadaqah', 'تذكير الصدقة اليومية', 'تصدّق اليوم ولو بالقليل، فالصدقة تطفئ الخطيئة وتبارك في الرزق.');
      }

      // 3. Water reminder
      if (
        notifSettings.waterEnabled &&
        current.getMinutes() === 0 &&
        current.getHours() >= notifSettings.waterStartHour &&
        current.getHours() <= notifSettings.waterEndHour &&
        current.getHours() % notifSettings.waterIntervalHours === 0
      ) {
        fireOnce(`water-${hh}`, 'تذكير شرب الماء', 'حان وقت شرب كوب من الماء للحفاظ على نشاطك وصحتك.');
      }

      // 4. Medications (strictly user-entered)
      if (notifSettings.medicationsEnabled) {
        medications.forEach((med) => {
          if (!med.enabled) return;
          if (med.times.includes(hhmm)) {
            fireOnce(
              `med-${med.id}-${hhmm}`,
              `موعد الدواء: ${med.name}`,
              med.dosage ? `الجرعة: ${med.dosage}${med.notes ? ` · ${med.notes}` : ''}` : 'حان موعد تناول دوائك.'
            );
          }
        });
      }

      // 5. Custom habits
      if (notifSettings.customHabitsEnabled) {
        customHabits.forEach((h) => {
          if (h.reminderEnabled && h.reminderTime === hhmm) {
            fireOnce(`habit-${h.id}`, `تذكير عادتك: ${h.title}`, 'لا تنسَ إنجاز عادتك اليومية.');
          }
        });
      }

      // 6. Friday reminders
      if (notifSettings.fridayEnabled && current.getDay() === 5) {
        if (hhmm === notifSettings.fridayKahfTime) {
          fireOnce('friday-kahf', 'يوم الجمعة المبارك', 'لا تنسَ قراءة سورة الكهف، نور ما بين الجمعتين.');
        }
        if (hhmm === notifSettings.fridaySalawatTime) {
          fireOnce('friday-salawat', 'الصلاة على النبي ﷺ', 'أكثروا من الصلاة على النبي ﷺ في يوم الجمعة وليلتها.');
        }
      }

      // 7. Fasting tomorrow reminder
      if (notifSettings.fastingEnabled && hhmm === notifSettings.fastingReminderTime) {
        const fastLabel = isFastingDayTomorrow(current, hijriOffset);
        if (fastLabel) {
          fireOnce('fasting', `تذكير بصيام غداً`, `غداً بمشيئة الله: ${fastLabel}. لا تنسَ النية والسحور.`);
        }
      }
    };

    const onResume = () => {
      if (document.visibilityState === 'visible') {
        checkReminders();
      }
    };
    const initialTimeout = window.setTimeout(checkReminders, 1500);
    const id = window.setInterval(checkReminders, 20000);
    window.addEventListener('focus', checkReminders);
    window.addEventListener('pageshow', checkReminders);
    document.addEventListener('visibilitychange', onResume);
    return () => {
      window.clearTimeout(initialTimeout);
      window.clearInterval(id);
      window.removeEventListener('focus', checkReminders);
      window.removeEventListener('pageshow', checkReminders);
      document.removeEventListener('visibilitychange', onResume);
    };
  }, [notifSettings, todayTimes, medications, customHabits, hijriOffset]);

  // Full Reciters Catalog (Sheikh Muhammad Obada + 32 curated + 200+ loaded live from mp3quran.net API v3)
  const [allReciters, setAllReciters] = useState<ReciterInfo[]>([
    SHEIKH_MUHAMMAD_OBADA_RECITER,
    ...RECITERS,
  ]);
  const [recitersLoading, setRecitersLoading] = useState(false);
  const [recitersError, setRecitersError] = useState<string | null>(null);
  const [selectedReciterId, setSelectedReciterId] = useState<string>(() =>
    loadLS<string>('yaqeen_selected_reciter_id', RECITERS[0].id)
  );

  const selectedReciter = useMemo(
    () => allReciters.find((r) => r.id === selectedReciterId) ?? RECITERS[0],
    [allReciters, selectedReciterId]
  );

  useEffect(() => {
    try {
      localStorage.setItem('yaqeen_selected_reciter_id', JSON.stringify(selectedReciterId));
    } catch {
      // ignore
    }
  }, [selectedReciterId]);

  const loadFullReciters = async (forceRefresh = false) => {
    setRecitersLoading(true);
    setRecitersError(null);
    try {
      const result = await fetchAllReciters(forceRefresh);
      const withoutDup = result.reciters.filter((r) => r.id !== SHEIKH_MUHAMMAD_OBADA_RECITER.id);
      setAllReciters([SHEIKH_MUHAMMAD_OBADA_RECITER, ...withoutDup]);
    } catch {
      setRecitersError('تعذّر تحميل باقي القراء الآن (يظهر حالياً القراء المعتمدون مع الشيخ محمد عبادة).');
    } finally {
      setRecitersLoading(false);
    }
  };

  useEffect(() => {
    loadFullReciters(false);
  }, []);

  // Persistent Global Audio Recitation Player (Full Surah + Verse-by-Verse Queue)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrack, setCurrentTrack] = useState<AudioTrackState | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [globalVolume, setGlobalVolume] = useState<number>(0.9);
  const [repeatAyah, setRepeatAyah] = useState(false);
  const repeatAyahRef = useRef(false);
  repeatAyahRef.current = repeatAyah;

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = globalVolume;
    }
  }, [globalVolume]);

  // Persistent Hoisted Quran Radio Player (keeps playing across scroll and Back navigation!)
  const radioAudioRef = useRef<HTMLAudioElement | null>(null);
  const radioStreamIdxRef = useRef(0);
  const [radioStation, setRadioStation] = useState<RadioStation | null>(null);
  const [radioStatus, setRadioStatus] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const [radioErrorMsg, setRadioErrorMsg] = useState<string | null>(null);
  const [radioVolume, setRadioVolume] = useState<number>(0.85);
  const [radioMuted, setRadioMuted] = useState(false);

  useEffect(() => {
    if (radioAudioRef.current) {
      radioAudioRef.current.volume = radioMuted ? 0 : radioVolume;
    }
  }, [radioVolume, radioMuted]);

  const stopRadioPlayback = () => {
    if (radioAudioRef.current) {
      radioAudioRef.current.pause();
      radioAudioRef.current.removeAttribute('src');
      radioAudioRef.current.load();
    }
    setRadioStation(null);
    setRadioStatus('idle');
    setRadioErrorMsg(null);
  };

  const startRadioStream = (station: RadioStation, streamIdx = 0) => {
    const audio = radioAudioRef.current;
    if (!audio) return;
    stopAllAppAudio('global-audio');
    // Pause Quran reciter track so both don't overlap
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsAudioPlaying(false);
    }
    radioStreamIdxRef.current = streamIdx;
    setRadioStation(station);
    setRadioStatus('loading');
    setRadioErrorMsg(null);
    const url = station.streams[streamIdx] ?? station.streams[0];
    audio.src = url;
    audio.volume = radioMuted ? 0 : radioVolume;
    audio.load();
    audio.play().catch((err) => {
      if (err?.name === 'AbortError') return;
      if (streamIdx + 1 < station.streams.length) {
        startRadioStream(station, streamIdx + 1);
      } else {
        setRadioStatus('error');
        setRadioErrorMsg('تعذّر الاتصال بالبث المباشر الآن — تأكد من الإنترنت أو اضغط إعادة المحاولة.');
      }
    });
  };

  const handleToggleRadioStation = (station: RadioStation) => {
    unlockAudioEngine();
    if (radioStation?.id === station.id) {
      if (radioStatus === 'playing' || radioStatus === 'loading') {
        radioAudioRef.current?.pause();
        setRadioStatus('idle');
      } else {
        startRadioStream(station, radioStreamIdxRef.current);
      }
      return;
    }
    startRadioStream(station, 0);
  };

  const handleRetryRadioStation = (station: RadioStation) => {
    startRadioStream(station, 0);
  };

  const ayahQueueRef = useRef<{
    reciter: ReciterInfo;
    surahNumber: number;
    surahName: string;
    ayahs: QuranAyah[];
    currentIndex: number;
    usedFallback: boolean;
    usedProxy: boolean;
  } | null>(null);

  const playAyahAtIndex = (index: number, useFallback = false, useProxy = false) => {
    const queue = ayahQueueRef.current;
    const audio = audioRef.current;
    if (!queue || !audio) return;
    if (index < 0 || index >= queue.ayahs.length) {
      setIsAudioPlaying(false);
      return;
    }

    const ayah = queue.ayahs[index];
    const rawUrl = buildAyahAudioUrl(queue.reciter, queue.surahNumber, ayah.numberInSurah, useFallback);
    if (!rawUrl) {
      setIsAudioPlaying(false);
      setAudioError('هذا القارئ يدعم بث السور كاملة فقط — اختر قارئاً يدعم تلاوة الآيات.');
      return;
    }
    const url = useProxy ? toAudioProxyUrl(rawUrl) : rawUrl;

    queue.currentIndex = index;
    queue.usedFallback = useFallback;
    queue.usedProxy = useProxy;
    surahPlaybackRef.current = null;
    setAudioError(null);
    setAudioCurrentTime(0);
    setAudioDuration(0);
    setCurrentTrack({
      reciterId: queue.reciter.id,
      reciterName: queue.reciter.name,
      surahNumber: queue.surahNumber,
      realSurahNumber: resolveRealSurahNumber(queue.surahNumber),
      surahName: queue.surahName,
      url: rawUrl,
      mode: 'ayah',
      ayahNumber: ayah.numberInSurah,
      ayahText: ayah.text,
    });

    audio.src = url;
    audio.load();
    audio
      .play()
      .then(() => setIsAudioPlaying(true))
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        if (!useProxy) {
          playAyahAtIndex(index, useFallback, true);
          return;
        }
        if (!useFallback && queue.reciter.everyAyahFallbackFolder) {
          playAyahAtIndex(index, true, false);
          return;
        }
        setIsAudioPlaying(false);
        setAudioError('تعذّر تشغيل صوت الآية الآن (تأكد من الاتصال بالإنترنت للبث الصوتي).');
      });
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setAudioCurrentTime(audio.currentTime || 0);
    const onMeta = () => setAudioDuration(audio.duration || 0);
    const onEnd = () => {
      const queue = ayahQueueRef.current;
      if (queue) {
        if (repeatAyahRef.current) {
          playAyahAtIndex(queue.currentIndex, queue.usedFallback, queue.usedProxy);
          return;
        }
        if (queue.currentIndex + 1 < queue.ayahs.length) {
          playAyahAtIndex(queue.currentIndex + 1, false, false);
          return;
        }
      }
      setIsAudioPlaying(false);
    };
    const onErr = () => {
      const queue = ayahQueueRef.current;
      if (queue) {
        if (!queue.usedProxy) {
          playAyahAtIndex(queue.currentIndex, queue.usedFallback, true);
          return;
        }
        if (!queue.usedFallback && queue.reciter.everyAyahFallbackFolder) {
          playAyahAtIndex(queue.currentIndex, true, false);
          return;
        }
      }
      const surahState = surahPlaybackRef.current;
      if (surahState && surahState.idx + 1 < surahState.candidates.length) {
        const tryNext = (nextIdx: number) => {
          if (surahPlaybackRef.current !== surahState) return;
          if (nextIdx >= surahState.candidates.length) {
            setIsAudioPlaying(false);
            setIsAudioLoading(false);
            setAudioError('تعذّر تشغيل التلاوة الآن — تأكد من الاتصال بالإنترنت أو اختر سورة محفوظة بدون نت.');
            return;
          }
          surahState.idx = nextIdx;
          audio.preload = 'auto';
          audio.src = surahState.candidates[nextIdx];
          audio
            .play()
            .then(() => {
              if (surahPlaybackRef.current !== surahState) return;
              setIsAudioPlaying(true);
              setIsAudioLoading(false);
              setAudioError(null);
            })
            .catch((err) => {
              if (err?.name === 'AbortError' || surahPlaybackRef.current !== surahState) return;
              tryNext(nextIdx + 1);
            });
        };
        tryNext(surahState.idx + 1);
        return;
      }
      setIsAudioPlaying(false);
      setIsAudioLoading(false);
      setAudioError('تعذّر تشغيل التلاوة الآن — تأكد من الاتصال بالإنترنت أو اختر سورة محفوظة بدون نت.');
    };
    const onWaiting = () => setIsAudioLoading(true);
    const onPlaying = () => {
      setIsAudioLoading(false);
      setIsAudioPlaying(true);
      setAudioError(null);
    };
    const onCanPlay = () => setIsAudioLoading(false);
    const onPause = () => {
      setIsAudioPlaying(false);
      setIsAudioLoading(false);
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('ended', onEnd);
    audio.addEventListener('error', onErr);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('pause', onPause);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('ended', onEnd);
      audio.removeEventListener('error', onErr);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('pause', onPause);
    };
  }, []);

  const refreshTawasheehOffline = async () => {
    const map = await listOfflineTawasheeh();
    setTawasheehOfflineMap(map);
  };

  useEffect(() => {
    void refreshTawasheehOffline();
  }, []);

  const revokeTawasheehBlob = () => {
    if (tawasheehBlobUrlRef.current) {
      try {
        URL.revokeObjectURL(tawasheehBlobUrlRef.current);
      } catch {
        // ignore
      }
      tawasheehBlobUrlRef.current = null;
    }
  };

  const handlePlayTawasheeh = (track: TawasheehTrack, playlist?: TawasheehTrack[]) => {
    const audio = tawasheehAudioRef.current;
    if (!audio) return;
    stopAllAppAudio('tawasheeh');
    if (playlist && playlist.length > 0) {
      setTawasheehQueue(playlist);
    }
    setTawasheehTrack(track);
    setTawasheehError(null);
    setTawasheehLoading(true);
    setTawasheehCurrentTime(0);
    setTawasheehDuration(track.durationSec || 0);
    revokeTawasheehBlob();

    const onlineCandidates = [track.url, toAudioProxyUrl(track.url)];
    const attempt = { trackId: track.id, candidates: onlineCandidates, idx: 0 };
    tawasheehAttemptRef.current = attempt;

    const playCandidate = (startIdx: number) => {
      if (tawasheehAttemptRef.current !== attempt) return;
      if (startIdx >= attempt.candidates.length) {
        setTawasheehPlaying(false);
        setTawasheehLoading(false);
        setTawasheehError('تعذّر تشغيل المقطع الآن — تحقق من الإنترنت أو حمّله للاستماع بدون نت.');
        return;
      }
      attempt.idx = startIdx;
      audio.preload = 'auto';
      audio.src = attempt.candidates[startIdx];
      audio
        .play()
        .then(() => {
          if (tawasheehAttemptRef.current !== attempt) return;
          setTawasheehPlaying(true);
          setTawasheehLoading(false);
          setTawasheehError(null);
        })
        .catch((err) => {
          if (err?.name === 'AbortError' || tawasheehAttemptRef.current !== attempt) return;
          playCandidate(startIdx + 1);
        });
    };

    const isSavedOffline = Boolean(tawasheehOfflineMap[track.id]);
    if (isSavedOffline || !navigator.onLine) {
      void (async () => {
        const blobUrl = await getOfflineTawasheehBlobUrl(track.url);
        if (tawasheehAttemptRef.current !== attempt) {
          if (blobUrl) URL.revokeObjectURL(blobUrl);
          return;
        }
        if (blobUrl) {
          tawasheehBlobUrlRef.current = blobUrl;
          attempt.idx = attempt.candidates.length;
          audio.src = blobUrl;
          audio.load();
          audio
            .play()
            .then(() => {
              if (tawasheehAttemptRef.current !== attempt) return;
              setTawasheehPlaying(true);
              setTawasheehLoading(false);
              setTawasheehError(null);
            })
            .catch(() => {
              setTawasheehPlaying(false);
              setTawasheehLoading(false);
              setTawasheehError('تعذّر تشغيل النسخة المحفوظة.');
            });
          return;
        }
        if (!navigator.onLine) {
          setTawasheehPlaying(false);
          setTawasheehLoading(false);
          setTawasheehError('أنت غير متصل بالإنترنت وهذا المقطع غير محفوظ بدون نت.');
          return;
        }
        playCandidate(0);
      })();
      return;
    }

    playCandidate(0);
  };

  const handleToggleTawasheehPlay = () => {
    const audio = tawasheehAudioRef.current;
    if (!audio || !tawasheehTrack) return;
    if (tawasheehPlaying) {
      audio.pause();
      setTawasheehPlaying(false);
    } else {
      stopAllAppAudio('tawasheeh');
      setTawasheehLoading(true);
      audio
        .play()
        .then(() => {
          setTawasheehPlaying(true);
          setTawasheehLoading(false);
          setTawasheehError(null);
        })
        .catch(() => {
          setTawasheehPlaying(false);
          setTawasheehLoading(false);
          setTawasheehError('تعذّر تشغيل المقطع الآن.');
        });
    }
  };

  const handleStepTawasheeh = (delta: number) => {
    const list = tawasheehQueue.length > 0 ? tawasheehQueue : TAWASHEEH_TRACKS;
    if (!tawasheehTrack || list.length === 0) return;
    const idx = list.findIndex((t) => t.id === tawasheehTrack.id);
    const nextIdx = (idx + delta + list.length) % list.length;
    handlePlayTawasheeh(list[nextIdx], list);
  };

  const handleSeekTawasheeh = (sec: number) => {
    const audio = tawasheehAudioRef.current;
    if (!audio || !Number.isFinite(sec)) return;
    audio.currentTime = Math.max(0, sec);
    setTawasheehCurrentTime(Math.max(0, sec));
  };

  const handleCloseTawasheeh = () => {
    tawasheehAttemptRef.current = null;
    if (tawasheehAudioRef.current) {
      tawasheehAudioRef.current.pause();
      tawasheehAudioRef.current.removeAttribute('src');
      tawasheehAudioRef.current.load();
    }
    revokeTawasheehBlob();
    setTawasheehPlaying(false);
    setTawasheehLoading(false);
    setTawasheehError(null);
    setTawasheehTrack(null);
  };

  // Sync MediaSession metadata & lock-screen controls for Tawasheeh background playback
  useEffect(() => {
    if (!tawasheehTrack || typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: tawasheehTrack.title,
        artist: tawasheehTrack.artistName,
        album: 'يقين — تواشيح وابتهالات',
        artwork: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
      navigator.mediaSession.playbackState = tawasheehPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => {
        tawasheehAudioRef.current?.play().catch(() => undefined);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        tawasheehAudioRef.current?.pause();
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => handleStepTawasheeh(-1));
      navigator.mediaSession.setActionHandler('nexttrack', () => handleStepTawasheeh(1));
      navigator.mediaSession.setActionHandler('stop', () => handleCloseTawasheeh());
    } catch {
      // ignore unsupported MediaSession handlers
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tawasheehTrack, tawasheehPlaying]);

  useEffect(() => {
    const onStopOtherAudio = (e: Event) => {
      const source = (e as CustomEvent<{ source?: string }>).detail?.source;
      if (source !== 'global-audio' && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setIsAudioPlaying(false);
      }
      if (source !== 'radio' && radioAudioRef.current && !radioAudioRef.current.paused) {
        radioAudioRef.current.pause();
        setRadioStatus('idle');
      }
      if (source !== 'tawasheeh' && tawasheehAudioRef.current && !tawasheehAudioRef.current.paused) {
        tawasheehAudioRef.current.pause();
        setTawasheehPlaying(false);
      }
    };
    window.addEventListener(YA_STOP_AUDIO_EVENT, onStopOtherAudio);
    return () => window.removeEventListener(YA_STOP_AUDIO_EVENT, onStopOtherAudio);
  }, []);

  const handlePlayTrack = (reciter: ReciterInfo, surahNumber: number, surahName: string) => {
    stopAllAppAudio('global-audio');
    // Pause live radio if playing
    if (radioAudioRef.current && !radioAudioRef.current.paused) {
      radioAudioRef.current.pause();
      setRadioStatus('idle');
    }
    ayahQueueRef.current = null;
    const rawUrl = buildSurahAudioUrl(reciter, surahNumber);
    const paddedSurah = String(resolveRealSurahNumber(surahNumber)).padStart(3, '0');
    const isObada = reciter.id === 'muhammad-obada' || rawUrl.includes('mohammed-abada');

    // Direct CDN mirrors FIRST (fastest byte-range streaming without proxy round-trip),
    // then same-origin /api/audio-proxy fallback (same reciter only — never another reciter!)
    const candidates: string[] = [];
    if (isObada) {
      const mirror1 = `https://ia601403.us.archive.org/24/items/mohammed-abada/${paddedSurah}.mp3`;
      const mirror2 = `https://ia801403.us.archive.org/24/items/mohammed-abada/${paddedSurah}.mp3`;
      candidates.push(mirror1, mirror2, toAudioProxyUrl(mirror1), toAudioProxyUrl(mirror2));
    } else {
      candidates.push(rawUrl, toAudioProxyUrl(rawUrl));
    }

    const playbackState = { rawUrl, candidates, idx: 0 };
    surahPlaybackRef.current = playbackState;
    setAudioError(null);
    setIsAudioLoading(true);
    setAudioCurrentTime(0);
    setAudioDuration(0);
    setCurrentTrack({
      reciterId: reciter.id,
      reciterName: reciter.name,
      surahNumber,
      realSurahNumber: resolveRealSurahNumber(surahNumber),
      surahName,
      url: rawUrl,
      mode: 'surah',
    });
    const audio = audioRef.current;
    if (!audio) return;

    if (activeQuranBlobRef.current) {
      try {
        URL.revokeObjectURL(activeQuranBlobRef.current);
      } catch {
        // ignore
      }
      activeQuranBlobRef.current = null;
    }

    const tryCandidate = (startIdx: number) => {
      if (surahPlaybackRef.current !== playbackState) return;
      if (startIdx >= playbackState.candidates.length) {
        setIsAudioPlaying(false);
        setIsAudioLoading(false);
        setAudioError('تعذّر تشغيل التلاوة الآن — تأكد من الاتصال بالإنترنت أو احفظ السورة للعمل بدون نت.');
        return;
      }
      playbackState.idx = startIdx;
      audio.preload = 'auto';
      audio.src = playbackState.candidates[startIdx];
      audio
        .play()
        .then(() => {
          if (surahPlaybackRef.current !== playbackState) return;
          setIsAudioPlaying(true);
          setAudioError(null);
        })
        .catch((err) => {
          if (err?.name === 'AbortError' || surahPlaybackRef.current !== playbackState) return;
          tryCandidate(startIdx + 1);
        });
    };

    // Offline first when disconnected (checks both new direct node and legacy Archive download URL)
    if (!navigator.onLine) {
      const legacyUrl = isObada
        ? `https://archive.org/download/mohammed-abada/${paddedSurah}.mp3`
        : null;
      void (async () => {
        const blobUrl =
          (await getCachedAudioObjectUrl('yaqeen-offline-quran-v1', rawUrl)) ||
          (legacyUrl ? await getCachedAudioObjectUrl('yaqeen-offline-quran-v1', legacyUrl) : null);
        if (surahPlaybackRef.current !== playbackState) return;
        if (blobUrl) {
          activeQuranBlobRef.current = blobUrl;
          playbackState.idx = playbackState.candidates.length; // do not retry online when offline
          audio.src = blobUrl;
          audio.load();
          audio
            .play()
            .then(() => {
              setIsAudioPlaying(true);
              setIsAudioLoading(false);
              setAudioError(null);
            })
            .catch(() => {
              setIsAudioPlaying(false);
              setIsAudioLoading(false);
              setAudioError('تعذّر تشغيل الملف المحفوظ للسورة.');
            });
          return;
        }
        setIsAudioPlaying(false);
        setIsAudioLoading(false);
        setAudioError('أنت غير متصل بالإنترنت وهذه السورة غير محفوظة للاستماع بدون نت.');
      })();
      return;
    }

    // Call play() SYNCHRONOUSLY inside user tap gesture to keep mobile Safari/Chrome playback unlocked!
    tryCandidate(0);
  };

  const handlePlayAyahQueue = (
    reciter: ReciterInfo,
    surahNumber: number,
    surahName: string,
    ayahs: QuranAyah[],
    startIndex: number
  ) => {
    const playableReciter = reciter.everyAyahFolder ? reciter : RECITERS[0];
    if (!reciter.everyAyahFolder) {
      setSelectedReciterId(playableReciter.id);
    }
    ayahQueueRef.current = {
      reciter: playableReciter,
      surahNumber,
      surahName,
      ayahs,
      currentIndex: startIndex,
      usedFallback: false,
      usedProxy: false,
    };
    playAyahAtIndex(startIndex, false, false);
  };

  const handleStepAyah = (delta: number) => {
    const queue = ayahQueueRef.current;
    if (!queue) return;
    const nextIdx = queue.currentIndex + delta;
    if (nextIdx >= 0 && nextIdx < queue.ayahs.length) {
      playAyahAtIndex(nextIdx, false);
    }
  };

  const handleToggleAudioPlay = () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (isAudioPlaying) {
      audio.pause();
      setIsAudioPlaying(false);
    } else {
      audio
        .play()
        .then(() => {
          setIsAudioPlaying(true);
          setAudioError(null);
        })
        .catch(() => setAudioError('تعذّر تشغيل البث الصوتي الآن.'));
    }
  };

  const restoreNavEntry = (entry: {
    route: AppRoute;
    scrollY: number;
    prayerGuideTab: PrayerGuideSubTab;
    habitsTab: HabitsSubTab;
    calendarTab: CalendarSubTab;
    hadithTab: HadithSubTab;
  }) => {
    setRoute(entry.route);
    setPrayerGuideTab(entry.prayerGuideTab);
    setHabitsTab(entry.habitsTab);
    setCalendarTab(entry.calendarTab);
    setHadithTab(entry.hadithTab);
    setMobileMenuOpen(false);
    requestAnimationFrame(() => {
      window.setTimeout(() => {
        window.scrollTo({ top: entry.scrollY, behavior: 'auto' });
      }, 60);
    });
  };

  useEffect(() => {
    const onPopState = () => {
      const list = routeHistoryRef.current;
      if (list.length === 0) return;
      const lastEntry = list[list.length - 1];
      setRouteHistory((prev) => prev.slice(0, -1));
      restoreNavEntry(lastEntry);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = (
    target: AppRoute,
    options?: {
      prayerGuideTab?: PrayerGuideSubTab;
      habitsTab?: HabitsSubTab;
      calendarTab?: CalendarSubTab;
      hadithTab?: HadithSubTab;
      cardPreset?: CardMakerPreset;
      surahNumber?: number;
    }
  ) => {
    if (target === 'settings') {
      openSettingsDrawer();
      setMobileMenuOpen(false);
      return;
    }
    markBadgeSeen(target);
    if (target !== route) {
      const snapshot = {
        route,
        scrollY: window.scrollY,
        prayerGuideTab,
        habitsTab,
        calendarTab,
        hadithTab,
      };
      setRouteHistory((prev) => [...prev.slice(-24), snapshot]);
      try {
        window.history.pushState({ yaqeenNav: true }, '');
      } catch {
        // ignore
      }
    }
    setRoute(target);
    if (options?.prayerGuideTab) setPrayerGuideTab(options.prayerGuideTab);
    if (options?.habitsTab) setHabitsTab(options.habitsTab);
    if (options?.calendarTab) setCalendarTab(options.calendarTab);
    if (options?.hadithTab) setHadithTab(options.hadithTab);
    if (options?.cardPreset) setCardPreset(options.cardPreset);
    if (options?.surahNumber) setMushafTargetSurah(options.surahNumber);
    else if (target === 'mushaf') setMushafTargetSurah(undefined);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoBack = () => {
    if (routeHistoryRef.current.length === 0) {
      setRoute('home');
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
      return;
    }
    if ((window.history.state as { yaqeenNav?: boolean } | null)?.yaqeenNav) {
      window.history.back();
      return;
    }
    const lastEntry = routeHistoryRef.current[routeHistoryRef.current.length - 1];
    setRouteHistory((prev) => prev.slice(0, -1));
    restoreNavEntry(lastEntry);
  };

  // Android Hardware Back Button: close open modals/drawers/menus first, then navigate back
  const backButtonStateRef = useRef({
    adhanVideoOpen: false,
    pendingSpeechOpen: false,
    searchOpen: false,
    serenityOpen: false,
    notifBarOpen: false,
    notifOpen: false,
    mobileMenuOpen: false,
    whatsNewOpen: false,
    dailyWelcomeOpen: false,
    route: 'home' as AppRoute,
    handleGoBack: () => {},
  });
  backButtonStateRef.current = {
    adhanVideoOpen: Boolean(adhanVideo?.open),
    pendingSpeechOpen: Boolean(pendingSpeech),
    searchOpen,
    serenityOpen,
    notifBarOpen,
    notifOpen,
    mobileMenuOpen,
    whatsNewOpen,
    dailyWelcomeOpen,
    route,
    handleGoBack,
  };

  useEffect(() => {
    return registerAndroidBackButtonListener(() => {
      const s = backButtonStateRef.current;
      if (s.adhanVideoOpen) {
        setAdhanVideo(null);
        return true;
      }
      if (s.pendingSpeechOpen) {
        setPendingSpeech(null);
        return true;
      }
      if (s.searchOpen) {
        setSearchOpen(false);
        return true;
      }
      if (s.serenityOpen) {
        setSerenityOpen(false);
        return true;
      }
      if (s.notifBarOpen) {
        setNotifBarOpen(false);
        return true;
      }
      if (s.notifOpen) {
        setNotifOpen(false);
        return true;
      }
      if (s.mobileMenuOpen) {
        setMobileMenuOpen(false);
        return true;
      }
      if (s.whatsNewOpen) {
        setWhatsNewOpen(false);
        return true;
      }
      if (s.dailyWelcomeOpen) {
        setDailyWelcomeOpen(false);
        return true;
      }
      if (s.route !== 'home' || routeHistoryRef.current.length > 0) {
        s.handleGoBack();
        return true;
      }
      return false;
    });
  }, []);

  const isWirdMissedToday = useMemo(() => {
    const state = loadKhatmahState();
    return state.currentPage <= 604 && state.lastCompletedDate !== dateKey;
  }, [dateKey, route]);

  const navItems: { id: AppRoute; label: string }[] = [
    { id: 'home', label: 'الرئيسية' },
    { id: 'listen', label: 'استمع' },
    { id: 'tawasheeh', label: 'تواشيح' },
    { id: 'mushaf', label: 'المصحف' },
    { id: 'sunnah', label: 'السنن' },
    { id: 'occasions', label: 'المناسبات' },
    { id: 'hadith-adhkar', label: 'الأذكار' },
    { id: 'nawawi', label: 'الأربعين' },
  ];

  const activeReciterName =
    currentTrack?.reciterName ??
    allReciters.find((r) => r.id === currentTrack?.reciterId)?.name ??
    '';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#181A18] dark:bg-[#0B110F] dark:text-[#EFECE6] transition-colors">
      {/* Lightweight Tap-to-Skip Splash Screen */}
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      {/* Hidden Global Audio Element */}
      <audio ref={audioRef} preload="none" />
      {/* Hidden Persistent Live Quran Radio Audio Element */}
      <audio
        ref={radioAudioRef}
        preload="none"
        onPlaying={() => {
          setRadioStatus('playing');
          setRadioErrorMsg(null);
        }}
        onWaiting={() => setRadioStatus('loading')}
        onLoadStart={() => {
          if (radioStation) setRadioStatus('loading');
        }}
        onCanPlay={() => {
          if (radioAudioRef.current && !radioAudioRef.current.paused) setRadioStatus('playing');
        }}
        onError={() => {
          if (!radioStation) return;
          const nextIdx = radioStreamIdxRef.current + 1;
          if (nextIdx < radioStation.streams.length) {
            startRadioStream(radioStation, nextIdx);
          } else {
            setRadioStatus('error');
            setRadioErrorMsg('تعذّر تشغيل البث المباشر الآن — تأكد من الإنترنت أو اضغط إعادة المحاولة.');
          }
        }}
      />
      {/* Hidden Persistent Tawasheeh & Ibtihalat Audio Element */}
      <audio
        ref={tawasheehAudioRef}
        preload="none"
        onPlaying={() => {
          setTawasheehPlaying(true);
          setTawasheehLoading(false);
          setTawasheehError(null);
        }}
        onPause={() => setTawasheehPlaying(false)}
        onWaiting={() => setTawasheehLoading(true)}
        onCanPlay={() => setTawasheehLoading(false)}
        onTimeUpdate={(e) => setTawasheehCurrentTime(e.currentTarget.currentTime || 0)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setTawasheehDuration(e.currentTarget.duration);
          }
        }}
        onEnded={() => {
          if (tawasheehLoopRef.current && tawasheehAudioRef.current) {
            tawasheehAudioRef.current.currentTime = 0;
            tawasheehAudioRef.current.play().catch(() => setTawasheehPlaying(false));
          } else {
            handleStepTawasheeh(1);
          }
        }}
        onError={() => {
          const attempt = tawasheehAttemptRef.current;
          const audio = tawasheehAudioRef.current;
          if (!attempt || !audio) return;
          const nextIdx = attempt.idx + 1;
          if (nextIdx < attempt.candidates.length) {
            attempt.idx = nextIdx;
            audio.src = attempt.candidates[nextIdx];
            audio.play().catch(() => {
              setTawasheehPlaying(false);
              setTawasheehLoading(false);
              setTawasheehError('تعذّر تشغيل المقطع الآن.');
            });
          } else {
            setTawasheehPlaying(false);
            setTawasheehLoading(false);
            setTawasheehError('تعذّر تشغيل المقطع الآن — تحقق من الإنترنت أو احفظه بدون نت.');
          }
        }}
      />

      {/* Google Maps Demo Key Quota Banner (Case A) */}
      {gmpQuotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-50 border-b border-amber-300 text-amber-950 px-4 py-2.5 text-xs sm:text-sm"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              The demo Google Maps API key has reached its quota limit. Please provide your own API key in Settings &gt; Secrets to continue using the map, or{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold"
              >
                learn more about quota limits
              </a>
              .
            </span>
            <button
              type="button"
              onClick={() => setGmpQuotaExceeded(false)}
              className="p-1 rounded hover:bg-amber-200/60"
              aria-label="إغلاق التنبيه"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation Bar — strict 3-zone single-line contract */}
      <header className="yaqeen-header sticky top-0 z-40 bg-[#F8F6F1]/92 dark:bg-[#0B110F]/92 backdrop-blur-md border-b border-[#181A18]/10 dark:border-white/10">
        <div className="yaqeen-header-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Custom Yaqeen Emblem + Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="yaqeen-header-brand inline-flex items-center gap-2 whitespace-nowrap shrink-0 group"
          >
            <span className="yaqeen-header-logo-wrap relative inline-flex items-center justify-center w-11 h-9 overflow-hidden shrink-0">
              <img
                src="/assets/aistudio/1798094135503_624735d2.png"
                alt="شعار يقين"
                className="w-11 h-11 object-contain scale-[2.2] translate-y-[4%] pointer-events-none select-none dark:brightness-[3.1] transition-transform group-hover:scale-[2.28]"
              />
            </span>
            <span className="yaqeen-header-wordmark font-editorial text-lg sm:text-[22px] font-bold tracking-normal text-[#14533C] dark:text-[#66C7A3] leading-none">
              يقين / Yaqeen
            </span>
          </button>

          {/* Zone 2: Clean single-line navigation links with NEW badges */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium">
            {navItems.map((item) => {
              const active = route === item.id;
              const isNew = isBadgeNew(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 inline-flex items-center gap-1 ${
                    active
                      ? 'text-[#14533C] dark:text-[#66C7A3] border-[#14533C] dark:border-[#66C7A3]'
                      : 'text-[#4F534E] dark:text-[#B4B9B3] border-transparent hover:text-[#181A18] dark:hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {isNew && (
                    <span className="px-1 py-0.2 rounded bg-[#D4B46E] text-[#111A16] text-[8px] font-extrabold leading-tight">
                      NEW
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary action + crisp search/welcome/install/theme/notification icons */}
          <div className="yaqeen-header-actions flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDailyWelcomeOpen(true)}
              className="w-9 h-9 rounded-lg border border-[#C9B382]/45 flex items-center justify-center text-[#9A7B3E] dark:text-[#E2C27A] hover:bg-[#FBF6EA] dark:hover:bg-white/10 transition-colors"
              aria-label="آية ودعاء اليوم"
              title="آية ودعاء اليوم"
            >
              <Sparkles className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="w-9 h-9 rounded-lg border border-[#181A18]/12 dark:border-white/12 flex items-center justify-center text-[#3F433E] dark:text-[#DCE0DB] hover:bg-[#EFECE5] dark:hover:bg-white/10 transition-colors"
              aria-label="بحث سريع في يقين"
              title="بحث سريع (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="w-9 h-9 rounded-lg border border-[#181A18]/12 dark:border-white/12 flex items-center justify-center text-[#3F433E] dark:text-[#DCE0DB] hover:bg-[#EFECE5] dark:hover:bg-white/10 transition-colors"
              aria-label={isDark ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
              title={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setNotifBarOpen(true);
                setUnreadNotifs(0);
              }}
              className="relative w-9 h-9 rounded-lg border border-[#181A18]/12 dark:border-white/12 flex items-center justify-center text-[#3F433E] dark:text-[#DCE0DB] hover:bg-[#EFECE5] dark:hover:bg-white/10 transition-colors"
              aria-label="شريط الإشعارات التفاعلي"
              title="شريط وسجل الإشعارات التفاعلي"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs > 0 ? (
                <span className="absolute -top-1 -left-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              ) : notifPermission !== 'granted' && notifPermission !== 'unsupported' ? (
                <span className="absolute top-1 left-1 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-[#FAF9F6] dark:ring-[#0C1411]" />
              ) : null}
            </button>

            <button
              type="button"
              onClick={openSettingsDrawer}
              className="relative w-9 h-9 rounded-lg border border-[#181A18]/12 dark:border-white/12 flex items-center justify-center text-[#3F433E] dark:text-[#DCE0DB] hover:bg-[#EFECE5] dark:hover:bg-white/10 transition-colors"
              aria-label="الإعدادات والتنبيهات"
              title="الإعدادات (الأذان · صلِّ على محمد · المواقيت)"
            >
              <Settings className="w-4 h-4" />
              {hasNewSettings && (
                <span className="absolute -top-1.5 -left-1.5 px-1 py-0.2 rounded-full bg-[#E2C27A] text-[#1A160B] text-[8px] font-bold leading-tight shadow-sm">
                  جديد
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('cards')}
              className="relative hidden sm:inline-flex items-center px-4 py-2 rounded-lg bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] transition-colors whitespace-nowrap shrink-0"
            >
              صانع البطاقات
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden w-9 h-9 rounded-lg border border-[#181A18]/12 dark:border-white/12 flex items-center justify-center"
              aria-label="القائمة"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#181A18]/10 dark:border-white/10 bg-[#F8F6F1] dark:bg-[#0F1714] px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between ${
                  route === item.id
                    ? 'bg-[#14533C] text-white'
                    : 'hover:bg-[#EFECE5] dark:hover:bg-white/5'
                }`}
              >
                <span>{item.label}</span>
                {isBadgeNew(item.id) && (
                  <span className="px-1.5 py-0.5 rounded bg-[#D4B46E] text-[#111A16] text-[9px] font-bold">
                    NEW
                  </span>
                )}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNavigate('cards')}
              className="w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-[#14533C] dark:text-[#66C7A3] hover:bg-[#EFECE5] dark:hover:bg-white/5 flex items-center justify-between"
            >
              <span>صانع البطاقات والفيديو الديني</span>
              {isBadgeNew('cards') && (
                <span className="px-1.5 py-0.5 rounded bg-[#D4B46E] text-[#111A16] text-[9px] font-bold">NEW</span>
              )}
            </button>
            <div className="pt-2 mt-2 border-t border-[#181A18]/10 dark:border-white/10 grid grid-cols-2 gap-1.5 text-xs">
              <button type="button" onClick={() => handleNavigate('listen')} className="text-right px-3 py-2 rounded-lg bg-[#14533C]/10 text-[#14533C] dark:text-[#66C7A3] font-medium flex items-center justify-between">
                <span>استمع للقرآن</span>
                {isBadgeNew('listen') && (
                  <span className="text-[8px] font-bold px-1 rounded bg-[#D4B46E] text-[#111A16]">NEW</span>
                )}
              </button>
              <button type="button" onClick={() => handleNavigate('tawasheeh')} className="text-right px-3 py-2 rounded-lg bg-[#14533C]/10 text-[#14533C] dark:text-[#66C7A3] font-medium flex items-center justify-between">
                <span>تواشيح وابتهالات</span>
              </button>
              <button type="button" onClick={() => handleNavigate('sunnah')} className="text-right px-3 py-2 rounded-lg bg-[#14533C]/10 text-[#14533C] dark:text-[#66C7A3] font-medium flex items-center justify-between">
                <span>كتب السنن التسعة</span>
                {isBadgeNew('sunnah') && (
                  <span className="text-[8px] font-bold px-1 rounded bg-[#D4B46E] text-[#111A16]">NEW</span>
                )}
              </button>
              <button type="button" onClick={() => handleNavigate('occasions')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5 flex items-center justify-between">
                <span>المناسبات القادمة</span>
                {isBadgeNew('occasions') && (
                  <span className="text-[8px] font-bold px-1 rounded bg-[#D4B46E] text-[#111A16]">NEW</span>
                )}
              </button>
              <button type="button" onClick={() => handleNavigate('quran-quiz')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5 flex items-center justify-between">
                <span>اختبار القرآن</span>
                {isBadgeNew('quran-quiz') && (
                  <span className="text-[8px] font-bold px-1 rounded bg-[#D4B46E] text-[#111A16]">NEW</span>
                )}
              </button>
              <button type="button" onClick={() => handleNavigate('widget')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5 flex items-center justify-between">
                <span>ويدجت الشاشة</span>
                {isBadgeNew('widget') && (
                  <span className="text-[8px] font-bold px-1 rounded bg-[#D4B46E] text-[#111A16]">NEW</span>
                )}
              </button>
              <button type="button" onClick={() => handleNavigate('prayer-guide')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5">
                الصلاة والقبلة
              </button>
              <button type="button" onClick={() => handleNavigate('stories')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5">
                القصص الدينية
              </button>
              <button type="button" onClick={() => handleNavigate('habits')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5">
                عاداتي والزكاة
              </button>
              <button type="button" onClick={() => handleNavigate('calendar')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5">
                التقويم والأئمة
              </button>
              <button type="button" onClick={() => handleNavigate('ask-ai')} className="text-right px-3 py-2 rounded-lg bg-[#14533C]/8 text-[#14533C] dark:text-[#66C7A3] font-medium">
                اسأل يقين
              </button>
              <button type="button" onClick={() => handleNavigate('mosques')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5">
                مساجد قريبة
              </button>
              <button type="button" onClick={() => handleNavigate('radio')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5">
                راديو القرآن
              </button>
              <button type="button" onClick={() => handleNavigate('tasbih')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5">
                المسبحة الإلكترونية
              </button>
              <button type="button" onClick={() => handleNavigate('ramadan-quiz')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5">
                مسابقة رمضان
              </button>
              <button type="button" onClick={() => handleNavigate('khatmah')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5">
                تحدي الختمة
              </button>
              <button type="button" onClick={() => handleNavigate('contact')} className="text-right px-3 py-2 rounded-lg bg-[#F8F6F1] dark:bg-white/5">
                تواصل معنا
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setWhatsNewOpen(true);
                }}
                className="col-span-2 text-right px-3 py-2 rounded-lg bg-[#D1BC94]/22 border border-[#9A7D43]/35 text-[#184534] dark:text-[#E8D8B5] font-semibold inline-flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>أضفنا إيه جديد · إصدار {APP_VERSION}</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#184534] text-[#F5F1E6] dark:bg-[#D1BC94] dark:text-[#0F241B]">
                  جديد
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openSettingsDrawer();
                }}
                className="col-span-2 text-right px-3 py-2.5 rounded-lg bg-[#14533C]/10 text-[#14533C] dark:text-[#66C7A3] font-semibold inline-flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  <span>الإعدادات (تفعيل الأذان · صلِّ على محمد · أخرى)</span>
                </span>
                {hasNewSettings && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E2C27A] text-[#1A160B]">
                    جديد
                  </span>
                )}
              </button>
            </div>
          </div>
        )}
      </header>

      {updateBannerOpen && (
        <div className="border-b border-[#14533C]/20 bg-[#EDF6F2]/95 dark:bg-[#10201A]/95 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-start gap-2 text-[#18382C] dark:text-[#D5ECE2]">
              <RefreshCw className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  يتوفر إصدار أحدث من يقين / Yaqeen ({APP_VERSION}) بالهوية المحدّثة.
                </p>
                <p className="text-[11px] text-[#355549] dark:text-[#A9C9BB]">
                  إذا بقيت أيقونة قديمة مثبتة مسبقاً على أندرويد أو آيفون فقد يتطلب تحديثها حذف الأيقونة وإعادة التثبيت لأن نظام التشغيل يعلّقها.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={updateApplying}
                onClick={() => void handleApplyAppUpdate()}
                className="px-3 py-1.5 rounded-lg bg-[#14533C] text-white font-semibold hover:bg-[#0f422f] transition-colors disabled:opacity-60"
              >
                {updateApplying ? 'جارٍ التحديث...' : 'تحديث الآن'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setUpdateBannerOpen(false);
                  try {
                    localStorage.setItem(SEEN_VERSION_LS_KEY, APP_VERSION);
                  } catch {
                    // ignore
                  }
                }}
                aria-label="إغلاق إشعار التحديث"
                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#355549] dark:text-[#A9C9BB]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {(notifPermission === 'default' && !notifPromptDismissed) || pushFeedback?.type === 'error' ? (
        <div className="border-b border-[#C9B382]/35 bg-[#FBF6EA]/95 dark:bg-[#151E1A]/95 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-[#4A402A] dark:text-[#E8DCC0]">
              <Bell className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3] shrink-0" />
              <span>
                {pushFeedback?.type === 'error'
                  ? pushFeedback.text
                  : 'فعّل إشعارات شريط الهاتف لتصلك تنبيهات الأذان و«صلِّ على محمد ﷺ» والاستغفار بصوت حتى خارج التطبيق.'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {notifPermission !== 'denied' && notifPermission !== 'unsupported' && (
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={handleRequestPermission}
                  className="px-3 py-1.5 rounded-lg bg-[#14533C] text-white font-semibold hover:bg-[#0f422f] transition-colors disabled:opacity-60"
                >
                  {pushBusy ? 'جارٍ التفعيل...' : 'تفعيل الآن'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPushFeedback(null);
                  setNotifPromptDismissed(true);
                  try {
                    sessionStorage.setItem('yaqeen_notif_prompt_dismissed', '1');
                  } catch {
                    // ignore
                  }
                }}
                aria-label="إخفاء"
                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#6B6E68] dark:text-[#9CA5A0]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <main
        className={`yaqeen-main flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 ${
          currentTrack || radioStation || tawasheehTrack ? 'pb-28' : ''
        }`}
      >
        {/* Persistent Sticky Floating Back Arrow — moves with you while scrolling */}
        {route !== 'home' && (
          <div className="yaqeen-sticky-back sticky top-[74px] z-30 h-0 overflow-visible pointer-events-none mb-14 sm:mb-12">
            <button
              type="button"
              onClick={handleGoBack}
              className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/95 dark:bg-[#14201C]/95 backdrop-blur-md border border-[#14533C]/25 dark:border-[#66C7A3]/30 shadow-lg text-xs sm:text-sm font-semibold text-[#14533C] dark:text-[#66C7A3] hover:bg-[#14533C] hover:text-white dark:hover:bg-[#1E5C46] transition-all"
              aria-label="رجوع للصفحة السابقة"
            >
              <ArrowRight className="w-4 h-4" />
              <span>رجوع</span>
            </button>
          </div>
        )}

        {/* Missed Daily Wird Gentle Alert on Home */}
        {route === 'home' && isWirdMissedToday && !wirdBannerDismissed && (
          <div className="mb-6 rounded-2xl bg-[#FBF6EA] dark:bg-[#19160E] border border-[#C9B382]/55 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#4F4736] dark:text-[#E8DFC8]">
              <AlertTriangle className="w-4 h-4 text-[#9A7B3E] dark:text-[#E2C27A] shrink-0" />
              <span>
                تذكير لطيف: لم تُتم ورد القرآن اليومي بعد — خصّص دقائق هادئة لتلاوته اليوم.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleNavigate('khatmah')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f]"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>تحدي الختمة</span>
              </button>
              <button
                type="button"
                onClick={() => setWirdBannerDismissed(true)}
                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#6B5A32] dark:text-[#C5B488]"
                aria-label="إخفاء التذكير"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {route === 'home' && (
          <HomeView
            now={now}
            selectedCity={selectedCity}
            onSelectCity={setSelectedCity}
            methodId={methodId}
            onSelectMethod={setMethodId}
            todayTimes={todayTimes}
            nextPrayer={nextPrayer}
            hijriOffset={hijriOffset}
            reciters={allReciters}
            selectedReciter={selectedReciter}
            onSelectReciter={(r) => setSelectedReciterId(r.id)}
            globalAudioPlaying={isAudioPlaying}
            todayPrayerLog={prayerLogByDate[dateKey] ?? {}}
            onSetPrayerStatus={(prayer, status) => handleSetPrayerStatus(dateKey, prayer, status)}
            onNavigate={handleNavigate}
            onOpenSerenity={() => setSerenityOpen(true)}
            onOpenSettings={openSettingsDrawer}
            isBadgeNew={isBadgeNew}
            onMarkBadgeSeen={markBadgeSeen}
          />
        )}

        <Suspense
          fallback={
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
              <Loader2 className="w-6 h-6 animate-spin text-[#14533C] dark:text-[#66C7A3]" />
              <span>جارٍ التحميل...</span>
            </div>
          }
        >

        {route === 'prayer-guide' && (
          <PrayerGuideView
            selectedCity={selectedCity}
            onSelectCity={setSelectedCity}
            initialTab={prayerGuideTab}
          />
        )}

        {route === 'mushaf' && (
          <MushafAudioView
            reciters={allReciters}
            selectedReciter={selectedReciter}
            onSelectReciter={(r) => setSelectedReciterId(r.id)}
            recitersLoading={recitersLoading}
            recitersError={recitersError}
            onRefreshReciters={() => loadFullReciters(true)}
            currentTrack={currentTrack}
            isAudioPlaying={isAudioPlaying}
            repeatAyah={repeatAyah}
            onToggleRepeatAyah={() => setRepeatAyah((v) => !v)}
            onPlayTrack={handlePlayTrack}
            onPlayAyahQueue={handlePlayAyahQueue}
            onTogglePlay={handleToggleAudioPlay}
            onOpenCardMaker={(text, source, meta) =>
              handleNavigate('cards', {
                cardPreset: {
                  text,
                  source,
                  surahNumber: meta?.surahNumber,
                  ayahNumbers: meta?.ayahNumbers,
                },
              })
            }
            initialSurahNumber={mushafTargetSurah}
          />
        )}

        {route === 'hadith-adhkar' && (
          <HadithAdhkarView
            activeTab={hadithTab}
            onChangeTab={setHadithTab}
            onOpenCardMaker={(text, source) => handleNavigate('cards', { cardPreset: { text, source } })}
            onOpenSurah={(surahNumber) => handleNavigate('mushaf', { surahNumber })}
          />
        )}

        {route === 'stories' && (
          <StoriesView
            onOpenCardMaker={(text, source) => handleNavigate('cards', { cardPreset: { text, source } })}
          />
        )}

        {route === 'habits' && (
          <HabitsFridayView
            now={now}
            activeTab={habitsTab}
            onChangeTab={setHabitsTab}
            todayTimes={todayTimes}
            onOpenKahf={() => handleNavigate('mushaf', { surahNumber: 18 })}
            sadaqahEntries={sadaqahEntries}
            onAddSadaqah={(entry) =>
              setSadaqahEntries((prev) => [
                { ...entry, id: `${Date.now()}`, createdAt: Date.now() },
                ...prev,
              ])
            }
            onDeleteSadaqah={(id) =>
              setSadaqahEntries((prev) => prev.filter((e) => e.id !== id))
            }
            waterCups={waterCups}
            waterGoal={waterGoal}
            onSetWaterCups={(cups) =>
              setWaterByDate((prev) => ({ ...prev, [dateKey]: cups }))
            }
            onSetWaterGoal={setWaterGoal}
            medications={medications}
            onAddMedication={(med) =>
              setMedications((prev) => [
                { ...med, id: `med-${Date.now()}`, takenByDate: {} },
                ...prev,
              ])
            }
            onDeleteMedication={(id) =>
              setMedications((prev) => prev.filter((m) => m.id !== id))
            }
            onToggleMedicationEnabled={(id) =>
              setMedications((prev) =>
                prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m))
              )
            }
            onToggleMedicationDose={(id, time) =>
              setMedications((prev) =>
                prev.map((m) => {
                  if (m.id !== id) return m;
                  const currentList = m.takenByDate[dateKey] ?? [];
                  const updated = currentList.includes(time)
                    ? currentList.filter((t) => t !== time)
                    : [...currentList, time];
                  return {
                    ...m,
                    takenByDate: { ...m.takenByDate, [dateKey]: updated },
                  };
                })
              )
            }
            customHabits={customHabits}
            onAddHabit={(habit) =>
              setCustomHabits((prev) => [
                { ...habit, id: `hab-${Date.now()}`, completedDates: [] },
                ...prev,
              ])
            }
            onToggleHabitDone={(id) =>
              setCustomHabits((prev) =>
                prev.map((h) => {
                  if (h.id !== id) return h;
                  const done = h.completedDates.includes(dateKey);
                  return {
                    ...h,
                    completedDates: done
                      ? h.completedDates.filter((d) => d !== dateKey)
                      : [...h.completedDates, dateKey],
                  };
                })
              )
            }
            onToggleHabitReminder={(id) =>
              setCustomHabits((prev) =>
                prev.map((h) =>
                  h.id === id ? { ...h, reminderEnabled: !h.reminderEnabled } : h
                )
              )
            }
            onDeleteHabit={(id) =>
              setCustomHabits((prev) => prev.filter((h) => h.id !== id))
            }
            fridayChecklist={fridayChecklist}
            onToggleFridayItem={(id) =>
              setFridayStore((prev) => {
                const base = prev.week === weekStamp ? prev.checks : {};
                return { week: weekStamp, checks: { ...base, [id]: !base[id] } };
              })
            }
            salawatCount={salawatCount}
            onIncrementSalawat={() => setSalawatCount((c) => c + 1)}
            onResetSalawat={() => setSalawatCount(0)}
            prayerLogByDate={prayerLogByDate}
            onSetPrayerStatus={handleSetPrayerStatus}
            notifSettings={notifSettings}
            onUpdateNotifSettings={(patch) =>
              setNotifSettings((prev) => ({ ...prev, ...patch }))
            }
          />
        )}

        {route === 'listen' && (
          <ListenQuranView
            reciters={allReciters}
            recitersLoading={recitersLoading}
            onRefreshReciters={() => void loadFullReciters(true)}
            selectedReciter={selectedReciter}
            onSelectReciter={(r) => setSelectedReciterId(r.id)}
            currentTrack={currentTrack}
            isAudioPlaying={isAudioPlaying}
            isAudioLoading={isAudioLoading}
            audioError={audioError}
            onPlayTrack={(reciter, surahNumber, surahName) =>
              handlePlayTrack(reciter, surahNumber, surahName)
            }
            onTogglePlay={() => {
              const audio = audioRef.current;
              if (!audio) return;
              if (audio.paused) {
                setIsAudioLoading(true);
                audio
                  .play()
                  .then(() => setIsAudioPlaying(true))
                  .catch(() => {
                    setIsAudioPlaying(false);
                    setIsAudioLoading(false);
                  });
              } else {
                audio.pause();
                setIsAudioPlaying(false);
                setIsAudioLoading(false);
              }
            }}
          />
        )}

        {route === 'tawasheeh' && (
          <TawasheehView
            currentTrack={tawasheehTrack}
            isPlaying={tawasheehPlaying}
            isLoading={tawasheehLoading}
            offlineMap={tawasheehOfflineMap}
            onRefreshOffline={refreshTawasheehOffline}
            onPlayTrack={handlePlayTawasheeh}
            onTogglePlay={handleToggleTawasheehPlay}
          />
        )}

        {route === 'occasions' && (
          <UpcomingOccasionsView
            now={now}
            hijriOffset={hijriOffset}
            onChangeHijriOffset={setHijriOffset}
          />
        )}

        {route === 'sunnah' && <SunnahLibraryView />}

        {route === 'calendar' && (
          <CalendarImamsView
            now={now}
            hijriOffset={hijriOffset}
            onChangeHijriOffset={setHijriOffset}
            activeTab={calendarTab}
            onChangeTab={setCalendarTab}
            onOpenOccasions={() => handleNavigate('occasions')}
          />
        )}

        {route === 'cards' && (
          <CardMakerView
            initialPreset={cardPreset}
            reciters={allReciters}
            selectedReciter={selectedReciter}
            onSelectReciter={(r) => setSelectedReciterId(r.id)}
            globalAudioPlaying={isAudioPlaying}
          />
        )}

        {route === 'ask-ai' && <AskYaqeenAIView />}

        {route === 'mosques' && <NearbyMosquesView selectedCity={selectedCity} />}

        {route === 'radio' && (
          <QuranRadioPanel
            activeStation={radioStation}
            status={radioStatus}
            errorMsg={radioErrorMsg}
            volume={radioVolume}
            muted={radioMuted}
            onToggleStation={handleToggleRadioStation}
            onRetryStation={handleRetryRadioStation}
            onSetVolume={(v) => {
              setRadioVolume(v);
              if (v > 0 && radioMuted) setRadioMuted(false);
            }}
            onToggleMute={() => setRadioMuted((m) => !m)}
          />
        )}

        {route === 'tasbih' && <ElectronicTasbihPanel />}

        {route === 'ramadan-quiz' && <RamadanQuizPanel />}

        {route === 'khatmah' && (
          <KhatmahChallengePanel onJumpToMushaf={() => handleNavigate('mushaf')} />
        )}

        {route === 'learn' && (
          <LearnQuranView
            onOpenSurah={(surahNumber) => handleNavigate('mushaf', { surahNumber })}
          />
        )}

        {route === 'nawawi' && <NawawiFortyView />}

        {route === 'tools' && (
          <ToolsHubView
            onOpenQuranQuiz={() => handleNavigate('quran-quiz')}
            onOpenSurah={(surahNumber) => handleNavigate('mushaf', { surahNumber })}
          />
        )}

        {route === 'quran-quiz' && <QuranKnowledgeQuizView />}

        {route === 'deceased' && <DeceasedSadaqahView />}

        {route === 'widget' && (
          <WidgetShowcaseView
            floatingWidgetEnabled={floatingWidgetEnabled}
            onToggleFloatingWidget={() => setFloatingWidgetEnabled((v) => !v)}
            widgetMode={floatingWidgetTab}
            onChangeWidgetMode={(m) => {
              setFloatingWidgetTab(m);
              setFloatingWidgetIdx((i) => i + 1);
            }}
            nextPrayerLabel={`الصلاة القادمة: ${nextPrayer.name}${nextPrayer.isTomorrow ? ' (غداً)' : ''}`}
            nextPrayerCountdown={formatCountdown(nextPrayer.remainingMs)}
          />
        )}

        {(route === 'sitemap' || route === 'privacy' || route === 'terms') && (
          <StaticInfoViews page={route} onNavigate={handleNavigate} />
        )}

        {route === 'contact' && <ContactView />}
        </Suspense>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-[#181A18]/10 dark:border-white/10 py-6 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
          <div className="flex items-center gap-2">
            <span className="relative inline-flex items-center justify-center w-8 h-7 overflow-hidden shrink-0">
              <img
                src="/assets/aistudio/1798094135503_624735d2.png"
                alt="شعار يقين / Yaqeen"
                className="w-8 h-8 object-contain scale-[2.2] translate-y-[4%] pointer-events-none select-none dark:brightness-[3.1]"
              />
            </span>
            <span className="font-editorial text-base font-bold text-[#14533C] dark:text-[#66C7A3]">
              يقين / Yaqeen
            </span>
            <span aria-hidden="true">·</span>
            <span>رفيقك اليومي في الصلاة والعادات الصالحة</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <button type="button" onClick={() => handleNavigate('prayer-guide', { prayerGuideTab: 'steps' })} className="hover:underline">
              تعليم الصلاة
            </button>
            <button type="button" onClick={() => handleNavigate('prayer-guide', { prayerGuideTab: 'qibla' })} className="hover:underline">
              اتجاه القبلة
            </button>
            <button type="button" onClick={() => handleNavigate('habits', { habitsTab: 'prayers' })} className="hover:underline">
              متابعة الصلوات
            </button>
            <button type="button" onClick={() => handleNavigate('habits', { habitsTab: 'zakat' })} className="hover:underline">
              حاسبة الزكاة
            </button>
            <button type="button" onClick={() => handleNavigate('mushaf')} className="hover:underline">
              المصحف
            </button>
            <button type="button" onClick={() => handleNavigate('hadith-adhkar', { hadithTab: 'hadith' })} className="hover:underline">
              الأحاديث
            </button>
            <button type="button" onClick={() => handleNavigate('hadith-adhkar', { hadithTab: 'hisn' })} className="hover:underline">
              حصن المسلم والأذكار
            </button>
            <button type="button" onClick={() => handleNavigate('hadith-adhkar', { hadithTab: 'asma' })} className="hover:underline">
              أسماء الله الحسنى
            </button>
            <button type="button" onClick={() => handleNavigate('hadith-adhkar', { hadithTab: 'ruqyah' })} className="hover:underline">
              الرقية الشرعية
            </button>
            <button type="button" onClick={() => handleNavigate('habits', { habitsTab: 'friday' })} className="hover:underline">
              يوم الجمعة
            </button>
            <button type="button" onClick={() => handleNavigate('stories')} className="hover:underline">
              القصص الدينية
            </button>
            <button type="button" onClick={() => handleNavigate('calendar', { calendarTab: 'ten-promised' })} className="hover:underline">
              العشرة المبشرون
            </button>
            <button type="button" onClick={() => handleNavigate('calendar', { calendarTab: 'imams' })} className="hover:underline">
              الأئمة الأربعة
            </button>
            <button type="button" onClick={() => handleNavigate('prayer-guide', { prayerGuideTab: 'umrah' })} className="hover:underline">
              العمرة والطواف
            </button>
            <button type="button" onClick={() => handleNavigate('habits', { habitsTab: 'journal' })} className="hover:underline">
              دفتر الدعاء
            </button>
            <button type="button" onClick={() => setSerenityOpen(true)} className="hover:underline">
              غرفة السكينة
            </button>
            <button type="button" onClick={() => handleNavigate('ask-ai')} className="hover:underline font-medium text-[#14533C] dark:text-[#66C7A3]">
              اسأل يقين
            </button>
            <button type="button" onClick={() => handleNavigate('mosques')} className="hover:underline">
              مساجد قريبة
            </button>
            <button type="button" onClick={() => handleNavigate('radio')} className="hover:underline">
              راديو القرآن
            </button>
            <button type="button" onClick={() => handleNavigate('tasbih')} className="hover:underline">
              المسبحة الإلكترونية
            </button>
            <button type="button" onClick={() => handleNavigate('ramadan-quiz')} className="hover:underline">
              مسابقة رمضان
            </button>
            <button type="button" onClick={() => handleNavigate('khatmah')} className="hover:underline">
              تحدي الختمة
            </button>
            <button type="button" onClick={() => handleNavigate('learn')} className="hover:underline">
              تعلّم القرآن
            </button>
            <button type="button" onClick={() => handleNavigate('nawawi')} className="hover:underline">
              الأربعين النووية
            </button>
            <button type="button" onClick={() => handleNavigate('tools')} className="hover:underline">
              الأدوات القرآنية
            </button>
            <button type="button" onClick={() => handleNavigate('quran-quiz')} className="hover:underline">
              اختبار القرآن
            </button>
            <button type="button" onClick={() => handleNavigate('deceased')} className="hover:underline">
              الدعاء للمتوفي
            </button>
            <button type="button" onClick={() => handleNavigate('widget')} className="hover:underline">
              ويدجت الشاشة
            </button>
          </div>
        </div>

        {/* Bottom Legal & Sitemap Row */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5 pt-4 border-t border-[#181A18]/8 dark:border-white/8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button type="button" onClick={() => handleNavigate('sitemap')} className="hover:underline font-medium">
              خريطة الموقع
            </button>
            <button type="button" onClick={() => handleNavigate('privacy')} className="hover:underline font-medium">
              الخصوصية
            </button>
            <button type="button" onClick={() => handleNavigate('terms')} className="hover:underline font-medium">
              الشروط والأحكام
            </button>
            <button type="button" onClick={() => handleNavigate('contact')} className="hover:underline font-medium text-[#14533C] dark:text-[#66C7A3]">
              تواصل معنا
            </button>
          </div>
          <div>كل الحقوق محفوظة لموقع يقين / Yaqeen</div>
        </div>
      </footer>

      {/* Standalone Separated Non-Profit Charity Notice at the very bottom */}
      <div className="yaqeen-bottom-notice max-w-4xl mx-auto px-4 sm:px-6 mt-10 mb-10">
        <div className="rounded-2xl bg-white dark:bg-[#111916] border border-[#14533C]/18 dark:border-[#66C7A3]/20 px-5 py-4 text-center text-xs sm:text-sm leading-7 text-[#3E4A44] dark:text-[#C5D1CB] shadow-sm">
          هذا الموقع لوجه الله، لا نضع إعلانات مدفوعة أو إعلانات تجارية لطرف ثالث، لا نقبل التبرعات بأي شكل من الأشكال، نرجو منكم الدعاء للقائمين على الموقع
        </div>
      </div>

      {/* Persistent Bottom Audio Recitation Bar */}
      {currentTrack && (
        <div className="yaqeen-bottom-bar fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#101916]/95 backdrop-blur-md border-t border-[#181A18]/12 dark:border-white/12 px-4 py-3 shadow-lg">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center gap-3">
            <div className="flex items-center gap-2.5 w-full sm:w-auto sm:min-w-[260px]">
              {currentTrack.mode === 'ayah' && (
                <button
                  type="button"
                  onClick={() => handleStepAyah(-1)}
                  className="w-8 h-8 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center shrink-0 text-[#3F433E] dark:text-[#DCE0DB]"
                  aria-label="الآية السابقة"
                  title="الآية السابقة"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleAudioPlay}
                className="w-10 h-10 rounded-full bg-[#14533C] text-white flex items-center justify-center shrink-0 hover:bg-[#0f422f]"
                aria-label={isAudioLoading ? 'جارٍ التحميل' : isAudioPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              >
                {isAudioLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isAudioPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </button>
              {currentTrack.mode === 'ayah' && (
                <button
                  type="button"
                  onClick={() => handleStepAyah(1)}
                  className="w-8 h-8 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center shrink-0 text-[#3F433E] dark:text-[#DCE0DB]"
                  aria-label="الآية التالية"
                  title="الآية التالية"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9] truncate">
                  {currentTrack.surahName}
                  {currentTrack.mode === 'ayah' && currentTrack.ayahNumber ? (
                    <span className="text-xs font-medium text-[#14533C] dark:text-[#66C7A3] mr-2">
                      · الآية {toArabicIndic(currentTrack.ayahNumber)}
                    </span>
                  ) : null}
                </div>
                <div className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] truncate">
                  {isAudioLoading ? 'جارٍ التحميل...' : activeReciterName}
                </div>
              </div>
            </div>

            <div className="flex-1 w-full flex items-center gap-3">
              <span className="text-xs text-[#6B6E68] tabular-nums w-11 text-center">
                {formatSec(audioCurrentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(1, audioDuration)}
                value={audioCurrentTime}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (audioRef.current) audioRef.current.currentTime = val;
                  setAudioCurrentTime(val);
                }}
                className="flex-1 accent-[#14533C]"
                aria-label="تقديم أو تأخير التلاوة"
              />
              <span className="text-xs text-[#6B6E68] tabular-nums w-11 text-center">
                {formatSec(audioDuration)}
              </span>
              <div className="hidden md:flex items-center gap-1.5 mr-2 shrink-0">
                <Volume2 className="w-4 h-4 text-[#6B6E68]" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={globalVolume}
                  onChange={(e) => setGlobalVolume(Number(e.target.value))}
                  className="w-20 accent-[#14533C]"
                  aria-label="مستوى صوت التلاوة"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {currentTrack.mode === 'ayah' && (
                <button
                  type="button"
                  onClick={() => setRepeatAyah((v) => !v)}
                  className={`h-8 px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-medium transition-colors ${
                    repeatAyah
                      ? 'bg-[#14533C] text-white'
                      : 'hover:bg-black/5 dark:hover:bg-white/10 text-[#575A55] dark:text-[#B4B9B3]'
                  }`}
                  aria-label="تكرار الآية"
                  title="تكرار الآية للحفظ"
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">تكرار</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  ayahQueueRef.current = null;
                  audioRef.current?.pause();
                  setIsAudioPlaying(false);
                  setCurrentTrack(null);
                  setAudioError(null);
                }}
                className="w-8 h-8 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center shrink-0"
                aria-label="إغلاق مشغل الصوت"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {audioError && (
            <p className="max-w-7xl mx-auto mt-1 text-xs text-amber-700 dark:text-amber-300 text-center">
              {audioError}
            </p>
          )}
        </div>
      )}

      {/* Persistent Floating Background Radio Controller — visible while scrolling or leaving Radio page */}
      {radioStation && !currentTrack && (
        <div className="yaqeen-bottom-bar fixed bottom-0 inset-x-0 z-40 bg-[#0E281F]/96 text-white backdrop-blur-md border-t border-[#E2C27A]/35 px-4 py-3 shadow-2xl">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => handleToggleRadioStation(radioStation)}
                className="w-10 h-10 rounded-full bg-[#E2C27A] text-[#111A16] flex items-center justify-center shrink-0 hover:bg-[#edd292]"
                aria-label={radioStatus === 'playing' ? 'إيقاف مؤقت' : 'تشغيل الراديو'}
              >
                {radioStatus === 'loading' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : radioStatus === 'playing' ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('radio')}
                className="text-right min-w-0"
              >
                <div className="text-sm font-semibold truncate flex items-center gap-2">
                  <Radio className="w-3.5 h-3.5 text-[#E2C27A] shrink-0" />
                  <span className="truncate">{radioStation.name}</span>
                </div>
                <div className="text-[11px] text-white/75">
                  {radioStatus === 'loading'
                    ? 'جاري التحميل...'
                    : radioStatus === 'playing'
                    ? 'بث مباشر يعمل في الخلفية'
                    : radioStatus === 'error'
                    ? 'تعذّر الاتصال — اضغط لإعادة المحاولة'
                    : 'متوقف مؤقتاً'}
                </div>
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setRadioMuted((m) => !m)}
                className="p-1.5 rounded-lg hover:bg-white/10"
                aria-label={radioMuted ? 'إلغاء الكتم' : 'كتم الصوت'}
              >
                {radioMuted || radioVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={radioMuted ? 0 : radioVolume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setRadioVolume(v);
                  if (v > 0 && radioMuted) setRadioMuted(false);
                }}
                className="w-24 sm:w-28 accent-[#E2C27A]"
                aria-label="مستوى صوت الراديو"
              />
              <button
                type="button"
                onClick={stopRadioPlayback}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center"
                aria-label="إغلاق الراديو"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Bottom Tawasheeh & Ibtihalat Mini-Player */}
      {tawasheehTrack && !currentTrack && !radioStation && (
        <div className="yaqeen-bottom-bar fixed bottom-0 inset-x-0 z-40 bg-[#0E281F]/96 text-white backdrop-blur-md border-t border-[#E2C27A]/35 px-4 py-3 shadow-2xl">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => handleStepTawasheeh(-1)}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center shrink-0"
                aria-label="الابتهال السابق"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleTawasheehPlay}
                className="w-10 h-10 rounded-full bg-[#E2C27A] text-[#111A16] flex items-center justify-center shrink-0 hover:bg-[#edd292]"
                aria-label={tawasheehPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              >
                {tawasheehLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : tawasheehPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => handleStepTawasheeh(1)}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center shrink-0"
                aria-label="الابتهال التالي"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('tawasheeh')}
                className="text-right min-w-0 flex-1"
              >
                <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                  <Headphones className="w-3.5 h-3.5 text-[#E2C27A] shrink-0" />
                  <span className="truncate">{tawasheehTrack.title}</span>
                  {tawasheehOfflineMap[tawasheehTrack.id] && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 shrink-0">
                      <WifiOff className="w-2.5 h-2.5" />
                      بدون نت
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-white/75 truncate">
                  {tawasheehTrack.artistName}
                </div>
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <span className="text-[10px] tabular-nums text-white/75">
                {formatTrackDuration(tawasheehCurrentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(1, tawasheehDuration || tawasheehTrack.durationSec || 1)}
                step={1}
                value={Math.min(tawasheehCurrentTime, Math.max(1, tawasheehDuration || tawasheehTrack.durationSec || 1))}
                onChange={(e) => handleSeekTawasheeh(Number(e.target.value))}
                className="flex-1 sm:w-36 accent-[#E2C27A]"
                aria-label="موضع التشغيل"
              />
              <span className="text-[10px] tabular-nums text-white/75">
                {formatTrackDuration(tawasheehDuration || tawasheehTrack.durationSec)}
              </span>
              <button
                type="button"
                onClick={() => setTawasheehLoop((v) => !v)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  tawasheehLoop ? 'bg-[#E2C27A] text-[#111A16]' : 'hover:bg-white/10 text-white/80'
                }`}
                aria-label="تكرار الابتهال"
                title="تكرار الابتهال"
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCloseTawasheeh}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center shrink-0"
                aria-label="إغلاق مشغل التواشيح"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {tawasheehError && (
            <p className="max-w-7xl mx-auto mt-1 text-xs text-amber-200 text-center">
              {tawasheehError}
            </p>
          )}
        </div>
      )}

      {/* Hidden Live Adhan Audio Player */}
      <audio
        ref={adhanAudioRef}
        preload="none"
        onEnded={() => {
          setAdhanBannerTitle(null);
          if (notifSettings.postAdhanDuaEnabled) {
            pushAlert(
              'دعاء ما بعد الأذان',
              'اللهم رب هذه الدعوة التامة والصلاة القائمة، آتِ محمداً الوسيلة والفضيلة، وابعثه مقاماً محموداً الذي وعدته.',
              true
            );
          }
        }}
        onError={() => {
          if (adhanBannerTitle) {
            tryPlayNextRealAdhanUrl();
          }
        }}
      />

      {/* Settings & Notifications Drawer */}
      <NotificationsPanel
        isOpen={notifOpen}
        onClose={() => setNotifOpen(false)}
        settings={notifSettings}
        onUpdate={(patch) => setNotifSettings((prev) => ({ ...prev, ...patch }))}
        onResetDefaults={() => setNotifSettings(DEFAULT_NOTIF_SETTINGS)}
        permission={notifPermission}
        onRequestPermission={handleRequestPermission}
        onTestNotification={() => {
          void triggerBarTest(
            'general',
            'تنبيه تجريبي من يقين',
            'الإشعارات والتنبيهات تصل الآن إلى شريط الموبايل مع الصوت والاهتزاز.'
          );
        }}
        onTestSalawat={() => {
          const phrase = SALAWAT_PHRASES[Math.floor(Math.random() * SALAWAT_PHRASES.length)];
          void triggerBarTest('salawat', 'صلِّ على محمد ﷺ', phrase);
        }}
        onTestIstighfar={() => {
          const phrase = ISTIGHFAR_PHRASES[Math.floor(Math.random() * ISTIGHFAR_PHRASES.length)];
          void triggerBarTest('istighfar', 'ذكر واستغفار وتسبيح', phrase);
        }}
        onTestNafaha={() => {
          const v = QURANIC_NAFAHAT[Math.floor(Math.random() * QURANIC_NAFAHAT.length)];
          void triggerBarTest('nafaha', `نفحات قرآنية · ${v.source}`, `﴿ ${v.text} ﴾ — ${v.reflection}`);
        }}
        onTestAdhan={(voiceId) => {
          stopAdhanAudio();
          if (audioRef.current && !audioRef.current.paused) {
            audioRef.current.pause();
            setIsAudioPlaying(false);
          }
          if (radioAudioRef.current && !radioAudioRef.current.paused) {
            radioAudioRef.current.pause();
            setRadioStatus('idle');
          }
          setNotifOpen(false);
          setAdhanVideo({
            open: true,
            label: voiceId === 'fajr-alafasy' ? 'أذان الفجر المبارك' : 'تجربة فيديو الأذان والدعاء',
            isFajr: voiceId === 'fajr-alafasy',
            initialPhase: 'adhan',
            voiceId,
          });
        }}
        onTestAdhanNotification={(voiceId) => {
          const isFajr = voiceId === 'fajr-alafasy';
          void triggerBarTest(
            'adhan',
            isFajr ? 'حان الآن موعد أذان الفجر' : 'حان الآن موعد الأذان',
            'اضغط لتشغيل فيديو الأذان والدعاء بالمؤذن الذي اخترته',
            voiceId
          );
        }}
        pushActive={pushActive}
        pushBusy={pushBusy}
        pushFeedback={pushFeedback}
        swStatus={swStatus}
        onEnableBackgroundPush={() => {
          void handleEnableBackgroundPush();
        }}
        onRescheduleNativePrayers={() =>
          scheduleAndroidPrayerNotifications(notifSettings, selectedCity, methodId)
        }
        onCheckUpdate={() => {
          try {
            window.dispatchEvent(new CustomEvent('yaqeen-check-update'));
            if (navigator.serviceWorker) {
              navigator.serviceWorker
                .getRegistrations()
                .then((regs) => Promise.all(regs.map((r) => r.update())))
                .then(() => {
                  pushAlert(
                    'فحص التحديثات',
                    'تم فحص أحدث نسخة من «يقين». لو فيه تحديث جديد هينزل ويشتغل تلقائياً خلال ثوانٍ.',
                    true
                  );
                })
                .catch(() => undefined);
            } else {
              pushAlert('فحص التحديثات', 'أنت الآن تستخدم أحدث نسخة متاحة.', true);
            }
          } catch {
            // ignore
          }
        }}
        onOpenWhatsNew={() => {
          setNotifOpen(false);
          setWhatsNewOpen(true);
        }}
        isDark={isDark}
        onToggleDark={() => setIsDark((d) => !d)}
        selectedCity={selectedCity}
        onSelectCity={(city) => {
          setSelectedCity(city);
          setMethodId(city.method);
        }}
        methodId={methodId}
        onSelectMethod={setMethodId}
        hijriOffset={hijriOffset}
        onChangeHijriOffset={setHijriOffset}
      />

      {/* Active Adhan Stop Banner */}
      {adhanBannerTitle && !adhanVideo?.open && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-2xl bg-[#14533C] text-white border border-[#E2C27A]/50 shadow-2xl px-5 py-3 flex items-center gap-4 animate-fade-in">
          <div className="text-sm font-semibold">يُرفع الآن: {adhanBannerTitle}</div>
          <button
            type="button"
            onClick={stopAdhanAudio}
            className="px-3 py-1 rounded-lg bg-white text-[#14533C] text-xs font-semibold hover:bg-[#F8F6F1]"
          >
            إيقاف الأذان
          </button>
        </div>
      )}

      {/* Pending Speech / Autoplay-Blocked Direct Play Button */}
      {pendingSpeech && !adhanBannerTitle && !adhanVideo?.open && (
        <div
          dir="rtl"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] w-[min(92vw,420px)] rounded-2xl bg-[#14533C] text-white border border-[#E2C27A]/60 shadow-2xl px-4 py-3 flex items-center justify-between gap-3 animate-fade-in"
        >
          <div className="min-w-0 flex items-center gap-2.5">
            <Volume2 className="w-5 h-5 shrink-0 text-[#E2C27A]" />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{pendingSpeech.label}</div>
              {pendingSpeech.text && (
                <div className="text-xs text-white/85 truncate">{pendingSpeech.text}</div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => triggerSpokenNotification(pendingSpeech, true)}
              className="px-3.5 py-1.5 rounded-xl bg-[#E2C27A] text-[#0F3D2C] text-xs font-bold hover:bg-[#edd294] transition"
            >
              تشغيل الآن
            </button>
            <button
              type="button"
              aria-label="إغلاق"
              onClick={() => setPendingSpeech(null)}
              className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen Cinematic Adhan & Post-Adhan Dua Video Overlay */}
      <AdhanVideoOverlay
        isOpen={Boolean(adhanVideo?.open)}
        label={adhanVideo?.label ?? 'أذان الصلاة'}
        isFajr={adhanVideo?.isFajr ?? false}
        initialPhase={adhanVideo?.initialPhase ?? 'adhan'}
        voiceId={adhanVideo?.voiceId ?? notifSettings.adhanVoiceId}
        volume={notifSettings.adhanVolume}
        autoPostDua={notifSettings.postAdhanDuaEnabled}
        onSelectVoice={(nextVoice) => {
          setNotifSettings((prev) => ({ ...prev, adhanVoiceId: nextVoice }));
          setAdhanVideo((prev) => (prev ? { ...prev, voiceId: nextVoice } : prev));
        }}
        onChangeVolume={(nextVol) => setNotifSettings((prev) => ({ ...prev, adhanVolume: nextVol }))}
        onClose={() => setAdhanVideo(null)}
      />

      {/* Global Quick Search Modal (Ctrl+K) */}
      <GlobalSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={handleNavigate}
      />

      {/* Serenity Dhikr Sanctuary Modal */}
      <SerenitySanctuaryModal
        isOpen={serenityOpen}
        onClose={() => setSerenityOpen(false)}
      />

      {/* Daily Verse & Dua Welcome Modal (once per day) */}
      <DailyWelcomeModal
        isOpen={dailyWelcomeOpen}
        onClose={() => setDailyWelcomeOpen(false)}
        now={now}
        onOpenMushaf={() => handleNavigate('mushaf')}
      />

      {/* What's New Modal (auto-opens once when user loads a newer version) */}
      <WhatsNewModal
        isOpen={whatsNewOpen && !dailyWelcomeOpen}
        onClose={closeWhatsNew}
        onAction={(action) => {
          closeWhatsNew();
          if (action === 'settings') openSettingsDrawer();
          else if (action === 'mushaf') handleNavigate('mushaf');
          else if (action === 'cards') handleNavigate('cards');
          else if (action === 'radio') handleNavigate('radio');
          else handleNavigate(action);
        }}
      />

      {/* Optional In-App Floating Mini-Widget (click anywhere to advance) */}
      {floatingWidgetEnabled && (
        <aside
          aria-label="ويدجت يقين المصغر"
          onClick={() => setFloatingWidgetIdx((i) => i + 1)}
          title="اضغط للتبديل إلى المحتوى التالي"
          className={`fixed right-4 z-30 w-64 sm:w-72 rounded-2xl bg-[#0D271E]/94 text-white border border-[#E2C27A]/40 shadow-2xl backdrop-blur-md p-3.5 space-y-2 cursor-pointer select-none transition-transform active:scale-[0.98] ${
            currentTrack || radioStation ? 'bottom-24' : 'bottom-5'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] text-[#E2C27A]">
            <div className="flex items-center gap-1 flex-wrap">
              {(
                [
                  { id: 'adhan', label: 'أذان' },
                  { id: 'ayah', label: 'آية' },
                  { id: 'dua', label: 'دعاء' },
                  { id: 'adhkar', label: 'ذكر' },
                  { id: 'hadith', label: 'حديث' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFloatingWidgetTab(t.id);
                    setFloatingWidgetIdx((i) => i + 1);
                  }}
                  className={`px-1.5 py-0.5 rounded-md transition-colors ${
                    floatingWidgetTab === t.id ? 'bg-[#E2C27A] text-[#111A16] font-bold' : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFloatingWidgetIdx((i) => i + 1);
                }}
                className="p-1 rounded hover:bg-white/10"
                title="تحديث"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFloatingWidgetEnabled(false);
                }}
                className="p-1 rounded hover:bg-white/10"
                title="إخفاء الويدجت"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
          {(() => {
            const h = HADITH_LIST[floatingWidgetIdx % HADITH_LIST.length];
            const dhikr = ADHKAR_MORNING[floatingWidgetIdx % ADHKAR_MORNING.length];
            const item =
              floatingWidgetTab === 'adhan'
                ? {
                    text: `الصلاة القادمة: ${nextPrayer.name}${nextPrayer.isTomorrow ? ' (غداً)' : ''}`,
                    sub: `المتبقي: ${formatCountdown(nextPrayer.remainingMs)}`,
                    source: selectedCity.name,
                  }
                : floatingWidgetTab === 'ayah'
                ? {
                    text: `﴿ ${QURANIC_NAFAHAT[floatingWidgetIdx % QURANIC_NAFAHAT.length].text} ﴾`,
                    sub: '',
                    source: QURANIC_NAFAHAT[floatingWidgetIdx % QURANIC_NAFAHAT.length].source,
                  }
                : floatingWidgetTab === 'dua'
                ? {
                    text: COMPREHENSIVE_DUAS[floatingWidgetIdx % COMPREHENSIVE_DUAS.length].text,
                    sub: '',
                    source: COMPREHENSIVE_DUAS[floatingWidgetIdx % COMPREHENSIVE_DUAS.length].source,
                  }
                : floatingWidgetTab === 'adhkar'
                ? {
                    text: dhikr.text,
                    sub: '',
                    source: dhikr.source,
                  }
                : {
                    text: h.text,
                    sub: '',
                    source: `${h.collectionLabel} · حديث ${h.number}`,
                  };
            return (
              <>
                <p className="text-xs leading-6 line-clamp-3">{item.text}</p>
                {item.sub && (
                  <p className="text-xs font-mono font-bold text-[#9DE4C7] tabular-nums" dir="ltr">
                    {item.sub}
                  </p>
                )}
                <div className="flex items-center justify-between gap-2 text-[10px] text-white/70">
                  <span className="truncate">{item.source}</span>
                  <span className="shrink-0 text-[#E2C27A]/80">اضغط للتالي</span>
                </div>
              </>
            );
          })()}
        </aside>
      )}

      {/* In-app floating notification boxes intentionally removed per user request — alerts go strictly to the OS notification bar & bell history drawer */}

      {/* Interactive Notification Bar & History Drawer */}
      {notifBarOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="شريط الإشعارات التفاعلي"
            className="fixed inset-0 z-[100] bg-black/55 backdrop-blur-sm flex justify-end"
            onClick={() => setNotifBarOpen(false)}
          >
            <div
              className="yaqeen-notif-drawer w-full max-w-md h-full bg-[#FAF9F6] dark:bg-[#0E1613] border-r border-[#181A18]/12 dark:border-white/12 shadow-2xl flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-[#181A18]/10 dark:border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-[#14533C] dark:text-[#66C7A3]" />
                  <h2 className="text-base font-bold text-[#181A18] dark:text-[#F2EFE9]">
                    شريط الإشعارات التفاعلي
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifBarOpen(false)}
                  className="w-9 h-9 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center"
                  aria-label="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-5 py-3 bg-[#FBF6EA] dark:bg-[#17150F] border-b border-[#C9B382]/30 flex flex-col gap-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#5A4E33] dark:text-[#E2CFA3]">
                    {notifPermission === 'granted' && pushActive
                      ? 'إشعارات شريط الهاتف والخلفية مفعّلة بنجاح.'
                      : notifPermission === 'granted'
                      ? 'إذن الإشعارات ممنوح — اضغط لإكمال ربط إشعارات الخلفية.'
                      : notifPermission === 'denied'
                      ? isCapacitorNative()
                        ? 'تم رفض إذن الإشعارات من إعدادات التطبيق في الهاتف.'
                        : 'تم رفض إذن الإشعارات من إعدادات المتصفح.'
                      : notifPermission === 'unsupported'
                      ? isCapacitorNative()
                        ? 'فعّل إشعارات التطبيق من الإعدادات لتصلك مواقيت الصلاة والأذان.'
                        : 'المتصفح الحالي لا يدعم إشعارات الشريط.'
                      : 'فعّل إشعارات الشريط لتصلك على الهاتف حتى خارج التطبيق.'}
                  </span>
                  {notifPermission !== 'denied' &&
                    notifPermission !== 'unsupported' &&
                    !(notifPermission === 'granted' && pushActive) && (
                      <button
                        type="button"
                        onClick={handleRequestPermission}
                        disabled={pushBusy}
                        className="px-3 py-1.5 rounded-lg bg-[#14533C] text-white font-semibold hover:bg-[#0f422f] disabled:opacity-60"
                      >
                        {pushBusy ? 'جارٍ التفعيل...' : 'تفعيل إشعارات الشريط'}
                      </button>
                    )}
                </div>
                {pushFeedback && (
                  <p
                    role="alert"
                    className={`text-[11px] rounded-lg px-2.5 py-1.5 border ${
                      pushFeedback.type === 'success'
                        ? 'bg-[#14533C]/10 text-[#14533C] dark:text-[#84D4B5] border-[#14533C]/25'
                        : pushFeedback.type === 'error'
                        ? 'bg-rose-500/10 text-rose-700 dark:text-rose-200 border-rose-500/30'
                        : 'bg-amber-500/10 text-amber-800 dark:text-amber-200 border-amber-500/30'
                    }`}
                  >
                    {pushFeedback.text}
                  </p>
                )}
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                {notifHistory.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#181A18]/15 dark:border-white/15 p-8 text-center space-y-3">
                    <p className="text-sm text-[#5E625D] dark:text-[#A5AEA8]">
                      لا توجد إشعارات محفوظة بعد. جرّب إرسال تنبيه تجريبي لتجربة التفاعل المباشر!
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void triggerBarTest(
                          'salawat',
                          'صلِّ على محمد ﷺ',
                          'اللهم صلِّ وسلِّم على نبينا محمد — من صلى عليَّ صلاةً صلى الله عليه بها عشراً'
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-[#14533C] text-white text-xs font-semibold hover:bg-[#0f422f]"
                    >
                      تجربة إشعار «صلِّ على محمد ﷺ»
                    </button>
                  </div>
                ) : (
                  notifHistory.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl bg-white dark:bg-[#141E1A] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-[#14533C] dark:text-[#66C7A3]">
                          {item.title}
                        </p>
                        <span className="text-[10px] text-[#6B6E68] dark:text-[#9CA5A0] shrink-0 tabular-nums">
                          {new Date(item.timestamp).toLocaleTimeString('ar-EG', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-[#3F433E] dark:text-[#C5CBC6] leading-relaxed">
                        {item.body}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {item.kind === 'adhan' && (
                          <button
                            type="button"
                            onClick={() => {
                              setNotifBarOpen(false);
                              setAdhanVideo({
                                open: true,
                                label: item.label || item.title,
                                isFajr: Boolean(item.isFajr),
                                initialPhase: 'adhan',
                                voiceId: item.voiceId || notifSettings.adhanVoiceId,
                              });
                            }}
                            className="px-3 py-1 rounded-lg bg-[#14533C] text-white text-[11px] font-semibold"
                          >
                            تشغيل فيديو الأذان
                          </button>
                        )}
                        {item.kind === 'salawat' && (
                          <button
                            type="button"
                            onClick={() => setSalawatCount((c) => c + 1)}
                            className="px-3 py-1 rounded-lg bg-[#14533C] text-white text-[11px] font-semibold"
                          >
                            صلّيت ﷺ (+١)
                          </button>
                        )}
                        {item.kind === 'istighfar' && (
                          <button
                            type="button"
                            onClick={() => {
                              setNotifBarOpen(false);
                              handleNavigate('tasbih');
                            }}
                            className="px-3 py-1 rounded-lg bg-[#14533C] text-white text-[11px] font-semibold"
                          >
                            فتح المسبحة
                          </button>
                        )}
                        {(item.kind === 'nafaha' || item.kind === 'wird') && (
                          <button
                            type="button"
                            onClick={() => {
                              setNotifBarOpen(false);
                              handleNavigate('mushaf');
                            }}
                            className="px-3 py-1 rounded-lg bg-[#14533C] text-white text-[11px] font-semibold"
                          >
                            فتح المصحف
                          </button>
                        )}
                        {item.kind === 'adhkar' && (
                          <button
                            type="button"
                            onClick={() => {
                              setNotifBarOpen(false);
                              handleNavigate('hadith-adhkar');
                              setHadithTab('adhkar');
                            }}
                            className="px-3 py-1 rounded-lg bg-[#14533C] text-white text-[11px] font-semibold"
                          >
                            فتح الأذكار
                          </button>
                        )}
                      </div>
                    </article>
                  ))
                )}
              </div>

              <div className="px-5 py-3 border-t border-[#181A18]/10 dark:border-white/10 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNotifBarOpen(false);
                    openSettingsDrawer();
                  }}
                  className="text-xs font-semibold text-[#14533C] dark:text-[#66C7A3] hover:underline"
                >
                  إعدادات الأذان والتنبيهات
                </button>
                {notifHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setNotifHistory([]);
                      try {
                        localStorage.removeItem('yaqeen_notif_history_v1');
                      } catch {
                        // ignore
                      }
                    }}
                    className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] hover:text-rose-600"
                  >
                    مسح السجل
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
      <OfflineIndicator />
    </div>
  );
}
