import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  Download,
  Check,
  SkipForward,
  WifiOff,
} from 'lucide-react';
import { saveCardAsImage } from '../utils/saveCardImage';
import type { NotificationSettings } from '../types';
import { ADHAN_VOICES, IQAMAH_AUDIO_URL, POST_ADHAN_DUA_AUDIO_URL } from '../data/adhanVoices';
import {
  unlockAudioEngine,
} from '../utils/sound';
import {
  YA_STOP_AUDIO_EVENT,
  getCachedAudioObjectUrl,
  isAudioCachedOffline,
  saveAudioOffline,
  speakArabicMale,
  stopAllAppAudio,
  toAudioProxyUrl,
} from '../utils/audioSpeech';

const ADHAN_CACHE_NAME = 'yaqeen-adhan-audio-v2';

const ADHAN_SCENES = [
  '/src/assets/images/bg_mosque_grand_1797926591526.jpg',
  '/src/assets/images/card_bg_mosque_sunset_1797841386747.jpg',
  '/src/assets/images/card_eid_adha_kaaba_night_1797841936850.jpg',
  '/src/assets/images/card_bg_starry_mihrab_1797841387050.jpg',
];

const DUA_SCENES = [
  '/src/assets/images/verse_video_dawn_1797793091189.jpg',
  '/src/assets/images/card_bg_dawn_valley_1797841388072.jpg',
  '/src/assets/images/card_bg_starry_mihrab_1797841387050.jpg',
];

const ADHAN_PHRASES_REGULAR = [
  'اللَّهُ أَكْبَرُ ، اللَّهُ أَكْبَرُ',
  'اللَّهُ أَكْبَرُ ، اللَّهُ أَكْبَرُ',
  'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ',
  'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
  'حَيَّ عَلَى الصَّلَاةِ',
  'حَيَّ عَلَى الْفَلَاحِ',
  'اللَّهُ أَكْبَرُ ، اللَّهُ أَكْبَرُ',
  'لَا إِلَٰهَ إِلَّا اللَّهُ',
];

const ADHAN_PHRASES_FAJR = [
  'اللَّهُ أَكْبَرُ ، اللَّهُ أَكْبَرُ',
  'اللَّهُ أَكْبَرُ ، اللَّهُ أَكْبَرُ',
  'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ',
  'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
  'حَيَّ عَلَى الصَّلَاةِ',
  'حَيَّ عَلَى الْفَلَاحِ',
  'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ',
  'اللَّهُ أَكْبَرُ ، اللَّهُ أَكْبَرُ',
  'لَا إِلَٰهَ إِلَّا اللَّهُ',
];

const POST_ADHAN_DUA_LINES = [
  'اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ',
  'وَالصَّلَاةِ الْقَائِمَةِ',
  'آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ',
  'وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
  'إِنَّكَ لَا تُخْلِفُ الْمِيعَادَ',
];

const IQAMAH_PHRASES = [
  'اللَّهُ أَكْبَرُ ، اللَّهُ أَكْبَرُ',
  'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ',
  'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
  'حَيَّ عَلَى الصَّلَاةِ ، حَيَّ عَلَى الْفَلَاحِ',
  'قَدْ قَامَتِ الصَّلَاةُ ، قَدْ قَامَتِ الصَّلَاةُ',
  'اللَّهُ أَكْبَرُ ، اللَّهُ أَكْبَرُ',
  'لَا إِلَٰهَ إِلَّا اللَّهُ',
];

const FULL_DUA_TEXT =
  'اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ، إِنَّكَ لَا تُخْلِفُ الْمِيعَادَ.';

const PARTICLES = [
  { left: '12%', bottom: '8%', size: 4, dur: 9, delay: 0 },
  { left: '24%', bottom: '18%', size: 3, dur: 11, delay: 1.5 },
  { left: '38%', bottom: '10%', size: 5, dur: 10, delay: 0.8 },
  { left: '52%', bottom: '14%', size: 3, dur: 13, delay: 2.2 },
  { left: '65%', bottom: '6%', size: 4, dur: 9.5, delay: 3.1 },
  { left: '78%', bottom: '20%', size: 3, dur: 12, delay: 0.4 },
  { left: '88%', bottom: '12%', size: 5, dur: 10.5, delay: 2.6 },
  { left: '46%', bottom: '24%', size: 2.5, dur: 8.5, delay: 4.0 },
];

interface AdhanVideoOverlayProps {
  isOpen: boolean;
  label: string;
  isFajr?: boolean;
  initialPhase?: 'adhan' | 'dua';
  voiceId: NotificationSettings['adhanVoiceId'];
  volume: number;
  autoPostDua: boolean;
  onSelectVoice: (voiceId: NotificationSettings['adhanVoiceId']) => void;
  onChangeVolume: (vol: number) => void;
  onClose: () => void;
}

export function AdhanVideoOverlay({
  isOpen,
  label,
  isFajr = false,
  initialPhase = 'adhan',
  voiceId,
  volume,
  autoPostDua,
  onSelectVoice,
  onChangeVolume,
  onClose,
}: AdhanVideoOverlayProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const duaUsingAudioRef = useRef(false);
  const duaAttemptRef = useRef(0);
  const adhanChainRef = useRef<string[]>([]);
  const [phase, setPhase] = useState<'adhan' | 'iqamah' | 'dua'>(initialPhase);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [streamAttempt, setStreamAttempt] = useState(0);
  const [audioErrorMsg, setAudioErrorMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [duaSpeaking, setDuaSpeaking] = useState(false);
  const [isVoiceCached, setIsVoiceCached] = useState(false);
  const [cachingVoice, setCachingVoice] = useState(false);

  const selectedVoice = useMemo(
    () => ADHAN_VOICES.find((v) => v.id === voiceId) ?? ADHAN_VOICES[0],
    [voiceId]
  );

  // Check if selected muezzin audio is cached for offline playback
  useEffect(() => {
    let cancelled = false;
    void isAudioCachedOffline(ADHAN_CACHE_NAME, selectedVoice.url).then((ok) => {
      if (!cancelled) setIsVoiceCached(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedVoice.url]);

  // Listen to global audio stop events so no two sources overlap
  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ source?: string }>).detail;
      if (detail?.source === 'adhan') return;
      stopAllAudio();
      setIsPlaying(false);
    };
    window.addEventListener(YA_STOP_AUDIO_EVENT, handler);
    return () => window.removeEventListener(YA_STOP_AUDIO_EVENT, handler);
  }, []);

  const handleSaveMuezzinOffline = async () => {
    setCachingVoice(true);
    const [ok] = await Promise.all([
      saveAudioOffline(ADHAN_CACHE_NAME, selectedVoice.url),
      saveAudioOffline(ADHAN_CACHE_NAME, IQAMAH_AUDIO_URL),
      saveAudioOffline(ADHAN_CACHE_NAME, POST_ADHAN_DUA_AUDIO_URL),
    ]);
    setIsVoiceCached(ok);
    setCachingVoice(false);
  };

  const activePhrases =
    phase === 'dua'
      ? POST_ADHAN_DUA_LINES
      : phase === 'iqamah'
      ? IQAMAH_PHRASES
      : isFajr || selectedVoice.isFajr
      ? ADHAN_PHRASES_FAJR
      : ADHAN_PHRASES_REGULAR;

  const activeScenes = phase === 'dua' ? DUA_SCENES : ADHAN_SCENES;

  // Keep MediaSession updated so Android/iOS lock screen displays Adhan card & controls
  const updateMediaSession = (currentPhase: 'adhan' | 'iqamah' | 'dua', playing: boolean) => {
    try {
      if (!('mediaSession' in navigator)) return;
      navigator.mediaSession.metadata = new MediaMetadata({
        title:
          currentPhase === 'dua'
            ? 'دعاء ما بعد الأذان'
            : currentPhase === 'iqamah'
            ? 'إقامة الصلاة'
            : label,
        artist: `${selectedVoice.title} · يقين`,
        album: 'أذان الصلاة المرئي والصوتي',
        artwork: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => {
        if (currentPhase === 'adhan') startAdhanPlayback(voiceId);
        else if (currentPhase === 'iqamah') startIqamahPlayback(0);
        else startDuaNarration();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        stopAllAudio();
        setIsPlaying(false);
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        stopAllAudio();
        onClose();
      });
    } catch {
      // ignore unsupported MediaSession
    }
  };

  const revokeActiveBlob = () => {
    if (activeBlobUrlRef.current) {
      try {
        URL.revokeObjectURL(activeBlobUrlRef.current);
      } catch {
        // ignore
      }
      activeBlobUrlRef.current = null;
    }
  };

  const stopAllAudio = () => {
    duaUsingAudioRef.current = false;
    if (audioRef.current) {
      audioRef.current.pause();
      try {
        audioRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
    setDuaSpeaking(false);
  };

  const buildUrlChain = (urls: string[]): string[] => {
    const out: string[] = [];
    for (const u of urls) {
      if (!u) continue;
      if (!out.includes(u)) out.push(u);
      const proxied = toAudioProxyUrl(u);
      if (!out.includes(proxied)) out.push(proxied);
    }
    return out;
  };

  const startDuaSpeechFallback = () => {
    duaUsingAudioRef.current = false;
    if (muted) {
      setDuaSpeaking(false);
      return;
    }
    const utter = speakArabicMale(FULL_DUA_TEXT, {
      rate: 0.85,
      pitch: 0.86,
      volume: Math.max(0.1, Math.min(1, volume)),
      onStart: () => setDuaSpeaking(true),
      onEnd: () => {
        setDuaSpeaking(false);
        setProgress(100);
        setPhraseIdx(POST_ADHAN_DUA_LINES.length - 1);
      },
      onError: () => setDuaSpeaking(false),
      onBoundary: (charIdx) => {
        const ratio = Math.min(1, Math.max(0, charIdx / Math.max(1, FULL_DUA_TEXT.length)));
        setProgress(Math.round(ratio * 100));
        setPhraseIdx(Math.min(POST_ADHAN_DUA_LINES.length - 1, Math.floor(ratio * POST_ADHAN_DUA_LINES.length)));
      },
    });
    if (!utter) {
      setDuaSpeaking(false);
    }
  };

  const startDuaNarration = (attemptIdx = 0) => {
    stopAllAppAudio('adhan');
    stopAllAudio();
    setPhase('dua');
    if (attemptIdx === 0) {
      setSceneIdx(0);
      setPhraseIdx(0);
      setProgress(0);
    }
    setAudioErrorMsg(null);
    setIsPlaying(true);
    duaAttemptRef.current = attemptIdx;
    updateMediaSession('dua', true);

    const audio = audioRef.current;
    if (!audio || muted) {
      setDuaSpeaking(false);
      return;
    }

    const duaChain = buildUrlChain([POST_ADHAN_DUA_AUDIO_URL]);
    const playFromSrc = (src: string, isBlob = false) => {
      if (isBlob) {
        revokeActiveBlob();
        activeBlobUrlRef.current = src;
      }
      duaUsingAudioRef.current = true;
      audio.src = src;
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.load();
      audio
        .play()
        .then(() => {
          setDuaSpeaking(true);
          setIsPlaying(true);
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return;
          if (!isBlob && attemptIdx + 1 < duaChain.length) {
            startDuaNarration(attemptIdx + 1);
          } else {
            startDuaSpeechFallback();
          }
        });
    };

    if (attemptIdx === 0) {
      void getCachedAudioObjectUrl(ADHAN_CACHE_NAME, POST_ADHAN_DUA_AUDIO_URL).then((blobUrl) => {
        if (blobUrl) {
          playFromSrc(blobUrl, true);
        } else {
          playFromSrc(duaChain[0]);
        }
      });
    } else {
      const candidate = duaChain[attemptIdx];
      if (candidate) {
        playFromSrc(candidate);
      } else {
        startDuaSpeechFallback();
      }
    }
  };

  const startIqamahPlayback = (attemptIdx = 0) => {
    unlockAudioEngine();
    stopAllAppAudio('adhan');
    stopAllAudio();
    setPhase('iqamah');
    if (attemptIdx === 0) {
      setSceneIdx(0);
      setPhraseIdx(0);
      setProgress(0);
    }
    setAudioErrorMsg(null);
    updateMediaSession('iqamah', true);

    const audio = audioRef.current;
    if (!audio || muted) {
      setIsPlaying(false);
      return;
    }

    const chain = buildUrlChain([IQAMAH_AUDIO_URL]);
    const playFrom = (src: string, isBlob = false) => {
      if (isBlob) {
        revokeActiveBlob();
        activeBlobUrlRef.current = src;
      }
      audio.src = src;
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.load();
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setAudioErrorMsg(null);
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return;
          if (!isBlob && attemptIdx + 1 < chain.length) {
            startIqamahPlayback(attemptIdx + 1);
          } else {
            setIsPlaying(false);
            setAudioErrorMsg('تعذّر تشغيل صوت الإقامة الآن — تأكد من الاتصال بالإنترنت.');
          }
        });
    };

    if (attemptIdx === 0) {
      void getCachedAudioObjectUrl(ADHAN_CACHE_NAME, IQAMAH_AUDIO_URL).then((blobUrl) => {
        if (blobUrl) playFrom(blobUrl, true);
        else playFrom(chain[0]);
      });
    } else if (chain[attemptIdx]) {
      playFrom(chain[attemptIdx]);
    }
  };

  const startAdhanPlayback = (
    targetVoiceId: NotificationSettings['adhanVoiceId'],
    attemptIdx = 0
  ) => {
    unlockAudioEngine();
    stopAllAppAudio('adhan');
    stopAllAudio();
    setPhase('adhan');
    if (attemptIdx === 0) {
      setSceneIdx(0);
      setPhraseIdx(0);
      setProgress(0);
    }
    setAudioErrorMsg(null);
    setStreamAttempt(attemptIdx);
    const chosen = ADHAN_VOICES.find((v) => v.id === targetVoiceId) ?? ADHAN_VOICES[0];
    const chain = buildUrlChain([chosen.url, ...(chosen.fallbackUrls ?? [])]);
    adhanChainRef.current = chain;
    const effectiveVol = muted ? 0 : volume;

    const audio = audioRef.current;
    if (!audio || chain.length === 0) {
      setIsPlaying(false);
      setAudioErrorMsg('تعذّر تحميل صوت المؤذن الآن — تأكد من الاتصال بالإنترنت ثم اضغط تشغيل.');
      return;
    }

    const playSrc = (src: string, isBlob = false) => {
      if (isBlob) {
        revokeActiveBlob();
        activeBlobUrlRef.current = src;
      }
      audio.src = src;
      audio.volume = effectiveVol;
      audio.load();
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setAudioErrorMsg(null);
          updateMediaSession('adhan', true);
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return;
          if (!isBlob && attemptIdx + 1 < chain.length) {
            startAdhanPlayback(targetVoiceId, attemptIdx + 1);
          } else {
            setIsPlaying(false);
            setAudioErrorMsg('اضغط زر التشغيل بالأسفل لسماع صوت المؤذن الحقيقي (تأكد من الاتصال بالإنترنت لأول مرة).');
          }
        });
    };

    if (attemptIdx === 0) {
      void getCachedAudioObjectUrl(ADHAN_CACHE_NAME, chosen.url).then((blobUrl) => {
        if (blobUrl) {
          playSrc(blobUrl, true);
        } else {
          playSrc(chain[0]);
        }
      });
    } else {
      const currentUrl = chain[attemptIdx];
      if (!currentUrl) {
        setIsPlaying(false);
        setAudioErrorMsg('تعذّر تحميل صوت المؤذن الآن — تأكد من الاتصال بالإنترنت ثم اضغط تشغيل.');
        return;
      }
      playSrc(currentUrl);
    }
  };

  // Start video playback whenever opened or initialPhase changes
  useEffect(() => {
    if (!isOpen) {
      stopAllAudio();
      setIsPlaying(false);
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => undefined);
        wakeLockRef.current = null;
      }
      return;
    }

    // Request Screen Wake Lock so the video stays softly lit while watching
    try {
      const nav = navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      nav.wakeLock
        ?.request('screen')
        .then((sentinel) => {
          wakeLockRef.current = sentinel;
        })
        .catch(() => undefined);
    } catch {
      // ignore
    }

    if (initialPhase === 'dua') {
      startDuaNarration();
    } else {
      startAdhanPlayback(voiceId);
    }

    return () => {
      stopAllAudio();
      revokeActiveBlob();
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => undefined);
        wakeLockRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPhase, label]);

  // Sync live volume slider changes to real audio element
  useEffect(() => {
    const effectiveVol = muted ? 0 : volume;
    if (audioRef.current) audioRef.current.volume = effectiveVol;
  }, [volume, muted]);

  // Rotate cinematic video background scenes smoothly every 6.5s
  useEffect(() => {
    if (!isOpen) return;
    const t = window.setInterval(() => {
      setSceneIdx((i) => (i + 1) % activeScenes.length);
    }, 6500);
    return () => window.clearInterval(t);
  }, [isOpen, activeScenes.length]);

  // Smoothly advance captions during Dua narration ONLY when MP3 audio isn't driving timeupdate
  useEffect(() => {
    if (!isOpen || !isPlaying || phase !== 'dua' || duaUsingAudioRef.current) return;
    const stepMs = 3800;
    const startMs = Date.now();
    const totalMs = stepMs * activePhrases.length;
    const t = window.setInterval(() => {
      if (duaUsingAudioRef.current) return;
      const elapsed = Date.now() - startMs;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      setProgress(pct);
      const nextIdx = Math.min(activePhrases.length - 1, Math.floor(elapsed / stepMs));
      setPhraseIdx(nextIdx);
    }, 250);
    return () => window.clearInterval(t);
  }, [isOpen, isPlaying, phase, activePhrases.length]);

  if (!isOpen) return null;

  const handleTogglePlayPause = () => {
    if (phase === 'dua') {
      if (isPlaying && duaSpeaking) {
        stopAllAudio();
        setIsPlaying(false);
        updateMediaSession('dua', false);
      } else {
        startDuaNarration();
      }
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          updateMediaSession('adhan', true);
        })
        .catch(() => startAdhanPlayback(voiceId));
    } else {
      audio.pause();
      setIsPlaying(false);
      updateMediaSession('adhan', false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="فيديو الأذان ودعاء ما بعد الأذان"
      className="fixed inset-0 z-[110] bg-[#040B09] text-white flex flex-col overflow-hidden select-none"
    >
      {/* Hidden Adhan / Post-Adhan Dua Audio Element */}
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={() => {
          const audio = audioRef.current;
          if (!audio || !audio.duration || !Number.isFinite(audio.duration)) return;
          if (phase === 'dua' && !duaUsingAudioRef.current) return;
          const ratio = Math.min(1, Math.max(0, audio.currentTime / audio.duration));
          setProgress(ratio * 100);
          // Weight phrase timing by phrase character length for accurate caption sync
          const weights = activePhrases.map((p) => Math.max(10, p.length));
          const totalW = weights.reduce((a, b) => a + b, 0);
          let acc = 0;
          let matchedIdx = 0;
          for (let i = 0; i < weights.length; i++) {
            acc += weights[i] / totalW;
            if (ratio <= acc) {
              matchedIdx = i;
              break;
            }
            matchedIdx = i;
          }
          setPhraseIdx(matchedIdx);
        }}
        onEnded={() => {
          if (phase === 'adhan' && autoPostDua) {
            startDuaNarration(0);
          } else {
            setIsPlaying(false);
            setDuaSpeaking(false);
            setProgress(100);
            setPhraseIdx(activePhrases.length - 1);
          }
        }}
        onError={() => {
          if (!isOpen) return;
          if (phase === 'dua' && duaUsingAudioRef.current) {
            const duaChain = buildUrlChain([POST_ADHAN_DUA_AUDIO_URL]);
            if (duaAttemptRef.current + 1 < duaChain.length) {
              startDuaNarration(duaAttemptRef.current + 1);
            } else {
              startDuaSpeechFallback();
            }
            return;
          }
          if (phase === 'adhan') {
            const chain = adhanChainRef.current;
            if (streamAttempt + 1 < chain.length) {
              startAdhanPlayback(voiceId, streamAttempt + 1);
            } else {
              setIsPlaying(false);
              setAudioErrorMsg('تعذّر تحميل صوت المؤذن حالياً — تأكد من الاتصال بالإنترنت ثم أعد المحاولة.');
            }
          }
        }}
      />

      {/* Cross-fading Cinematic Ken Burns Video Scenes */}
      <div className="absolute inset-0 overflow-hidden">
        {activeScenes.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            aria-hidden="true"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[2000ms] animate-adhan-ken-burns ${
              i === sceneIdx ? 'opacity-70' : 'opacity-0'
            }`}
          />
        ))}
        {/* Atmospheric dark emerald-gold scrim */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#04110C]/80 via-[#04110C]/45 to-[#040B09]/92" />
        {/* Floating golden light dust particles */}
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-[#E8C97F] blur-[0.5px] animate-golden-float"
            style={{
              left: p.left,
              bottom: p.bottom,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 pt-5 pb-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/src/assets/images/yaqeen_logo_mark_1797841386479.jpg"
            alt="يقين"
            className="w-10 h-10 rounded-xl object-cover ring-1 ring-[#E2C27A]/60 shadow-md shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-bold text-[#F3D895] truncate">
                {phase === 'dua' ? 'دعاء ما بعد الأذان' : phase === 'iqamah' ? 'إقامة الصلاة' : label}
              </span>
              {audioErrorMsg && (phase === 'adhan' || phase === 'iqamah') && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/25 text-amber-100">
                  <WifiOff className="w-3 h-3" />
                  غير متاح
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-white/75 truncate">
              {phase === 'dua'
                ? 'بصوت هادئ وخشوع بعد النداء'
                : phase === 'iqamah'
                ? 'الإقامة الكاملة بصوت حقيقي'
                : selectedVoice.title}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            stopAllAudio();
            onClose();
          }}
          className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/25 backdrop-blur-md flex items-center justify-center border border-white/20 transition-colors shrink-0"
          aria-label="إغلاق فيديو الأذان"
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      {/* Center Video Caption Stage */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/35 border border-[#E2C27A]/45 text-[#E8C97F] text-xs font-semibold backdrop-blur-sm">
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {phase === 'dua'
              ? 'سنة مهجورة عظيمة الأجر'
              : phase === 'iqamah'
              ? 'إقامة الصلاة · استووا واعتدلوا'
              : 'نداء الحق · حيّ على الصلاة'}
          </span>
        </div>

        {/* Highlighted Live Caption Line */}
        <div className="max-w-3xl space-y-4">
          <p
            key={`${phase}-${phraseIdx}`}
            className="font-quran text-3xl sm:text-5xl md:text-[54px] leading-[1.85] text-[#FFFBF0] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] animate-fade-in"
          >
            {activePhrases[phraseIdx]}
          </p>

          {phase === 'dua' && (
            <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-2xl mx-auto">
              {FULL_DUA_TEXT}
            </p>
          )}
          {audioErrorMsg && (phase === 'adhan' || phase === 'iqamah') && (
            <p className="text-xs sm:text-sm text-amber-200 bg-black/45 border border-amber-300/35 rounded-xl px-4 py-2 max-w-md mx-auto">
              {audioErrorMsg}
            </p>
          )}
        </div>

        {/* Progress Bar */}
        <div className="w-full max-w-md space-y-2">
          <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full bg-gradient-to-l from-[#F6DF9F] to-[#1D9E6E] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-center gap-2">
            {activePhrases.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === phraseIdx ? 'w-6 bg-[#E8C97F]' : 'w-1.5 bg-white/30'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Interactive Controls & Muezzin Switcher */}
      <footer className="relative z-10 px-4 sm:px-6 pb-6 pt-3 space-y-3 max-w-3xl w-full mx-auto">
        {/* Live Muezzin Switcher */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {ADHAN_VOICES.map((v) => {
            const active = v.id === voiceId && phase === 'adhan';
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  onSelectVoice(v.id);
                  startAdhanPlayback(v.id);
                }}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-medium border backdrop-blur-md transition-all ${
                  active
                    ? 'bg-[#E2C27A] text-[#101A15] border-[#E2C27A] shadow-md'
                    : 'bg-black/40 text-white/90 border-white/20 hover:bg-white/15'
                }`}
              >
                {v.title.replace('أذان ', '')}
              </button>
            );
          })}
        </div>

        {/* Main Playback + Volume + Actions */}
        <div className="rounded-2xl bg-black/50 backdrop-blur-md border border-white/15 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlayPause}
              className="w-11 h-11 rounded-full bg-[#E2C27A] text-[#111A16] flex items-center justify-center hover:bg-[#f0d89d] transition-colors shrink-0"
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => startAdhanPlayback(voiceId)}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium inline-flex items-center gap-1.5"
              title="إعادة الأذان"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">الأذان</span>
            </button>

            <button
              type="button"
              onClick={() => startIqamahPlayback(0)}
              className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border ${
                phase === 'iqamah'
                  ? 'bg-[#14533C] border-[#66C7A3]/50 text-white'
                  : 'bg-white/10 border-transparent hover:bg-white/20 text-white'
              }`}
            >
              <Play className="w-3 h-3" />
              <span>الإقامة</span>
            </button>

            <button
              type="button"
              onClick={() => startDuaNarration(0)}
              className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border ${
                phase === 'dua'
                  ? 'bg-[#14533C] border-[#66C7A3]/50 text-white'
                  : 'bg-white/10 border-transparent hover:bg-white/20 text-white'
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>دعاء بعد الأذان</span>
            </button>

            {phase === 'adhan' && (
              <button
                type="button"
                onClick={() => void handleSaveMuezzinOffline()}
                disabled={cachingVoice || isVoiceCached}
                className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border transition-colors ${
                  isVoiceCached
                    ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-100'
                    : 'bg-white/10 border-white/15 hover:bg-white/20 text-white'
                }`}
                title="حفظ صوت هذا المؤذن ليعمل بدون إنترنت"
              >
                {isVoiceCached ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span>{isVoiceCached ? 'محفوظ بدون نت' : cachingVoice ? 'جارٍ الحفظ...' : 'حفظ بدون نت'}</span>
              </button>
            )}

            {phase === 'dua' && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await saveCardAsImage({
                    title: 'دعاء ما بعد الأذان',
                    text: FULL_DUA_TEXT,
                    source: 'رواه البخاري',
                    filename: 'dua-after-adhan',
                  });
                  if (ok) {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  }
                }}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
                title="حفظ الدعاء كصورة بشعار يقين"
              >
                {copied ? <Check className="w-4 h-4 text-[#66C7A3]" /> : <Download className="w-4 h-4" />}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="p-1.5 rounded-lg hover:bg-white/15"
              aria-label={muted ? 'إلغاء الكتم' : 'كتم الصوت'}
            >
              {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                onChangeVolume(v);
                if (v > 0 && muted) setMuted(false);
              }}
              className="w-24 sm:w-28 accent-[#E2C27A]"
              aria-label="مستوى صوت الأذان"
            />
          </div>
        </div>

        <p className="text-[11px] text-center text-white/65 leading-relaxed">
          عند قفل الهاتف أو إغلاق التطبيق يظهر إشعار الصلاة في الخلفية، وبمجرد الضغط عليه يفتح لك هذا الفيديو فوراً مع المؤذن الذي اخترته.
        </p>
      </footer>
    </div>,
    document.body
  );
}
