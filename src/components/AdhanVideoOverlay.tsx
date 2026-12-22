import { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  Copy,
  Check,
  SkipForward,
  WifiOff,
} from 'lucide-react';
import type { NotificationSettings } from '../types';
import { ADHAN_VOICES } from '../data/adhanVoices';
import {
  playGentleChime,
  playOfflineAdhanTone,
  setOfflineAdhanVolume,
  stopOfflineAdhanTone,
  unlockAudioEngine,
} from '../utils/sound';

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
  const [phase, setPhase] = useState<'adhan' | 'dua'>(initialPhase);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isOfflineTone, setIsOfflineTone] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [duaSpeaking, setDuaSpeaking] = useState(false);

  const selectedVoice = useMemo(
    () => ADHAN_VOICES.find((v) => v.id === voiceId) ?? ADHAN_VOICES[0],
    [voiceId]
  );

  const activePhrases = phase === 'dua'
    ? POST_ADHAN_DUA_LINES
    : isFajr || selectedVoice.isFajr
    ? ADHAN_PHRASES_FAJR
    : ADHAN_PHRASES_REGULAR;

  const activeScenes = phase === 'dua' ? DUA_SCENES : ADHAN_SCENES;

  // Keep MediaSession updated so Android/iOS lock screen displays Adhan card & controls
  const updateMediaSession = (currentPhase: 'adhan' | 'dua', playing: boolean) => {
    try {
      if (!('mediaSession' in navigator)) return;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentPhase === 'dua' ? 'دعاء ما بعد الأذان' : label,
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

  const stopAllAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    stopOfflineAdhanTone();
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
    setDuaSpeaking(false);
  };

  const startDuaNarration = () => {
    stopAllAudio();
    setPhase('dua');
    setSceneIdx(0);
    setPhraseIdx(0);
    setProgress(0);
    setIsOfflineTone(false);
    setIsPlaying(true);
    updateMediaSession('dua', true);
    if (!muted) {
      playGentleChime(volume * 0.8);
      try {
        if ('speechSynthesis' in window) {
          const utter = new SpeechSynthesisUtterance(FULL_DUA_TEXT);
          utter.lang = 'ar-SA';
          utter.rate = 0.86;
          utter.pitch = 0.96;
          utter.volume = Math.max(0.05, Math.min(1, volume));
          utter.onstart = () => setDuaSpeaking(true);
          utter.onend = () => {
            setDuaSpeaking(false);
            setProgress(100);
          };
          utter.onerror = () => setDuaSpeaking(false);
          window.speechSynthesis.speak(utter);
        }
      } catch {
        // ignore if speech synthesis is unavailable
      }
    }
  };

  const startAdhanPlayback = (targetVoiceId: NotificationSettings['adhanVoiceId']) => {
    unlockAudioEngine();
    stopAllAudio();
    setPhase('adhan');
    setSceneIdx(0);
    setPhraseIdx(0);
    setProgress(0);
    const chosen = ADHAN_VOICES.find((v) => v.id === targetVoiceId) ?? ADHAN_VOICES[0];
    const effectiveVol = muted ? 0 : volume;

    const triggerFallback = () => {
      setIsOfflineTone(true);
      setIsPlaying(true);
      updateMediaSession('adhan', true);
      playOfflineAdhanTone(targetVoiceId, effectiveVol, () => {
        if (autoPostDua) {
          startDuaNarration();
        } else {
          setIsPlaying(false);
          setProgress(100);
        }
      });
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      triggerFallback();
      return;
    }

    const audio = audioRef.current;
    if (!audio) {
      triggerFallback();
      return;
    }

    setIsOfflineTone(false);
    audio.src = chosen.url;
    audio.volume = effectiveVol;
    audio
      .play()
      .then(() => {
        setIsPlaying(true);
        updateMediaSession('adhan', true);
      })
      .catch(() => {
        triggerFallback();
      });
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
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => undefined);
        wakeLockRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPhase, label]);

  // Sync live volume slider changes to audio & offline synth
  useEffect(() => {
    const effectiveVol = muted ? 0 : volume;
    if (audioRef.current) audioRef.current.volume = effectiveVol;
    setOfflineAdhanVolume(effectiveVol);
  }, [volume, muted]);

  // Rotate cinematic video background scenes smoothly every 6.5s
  useEffect(() => {
    if (!isOpen) return;
    const t = window.setInterval(() => {
      setSceneIdx((i) => (i + 1) % activeScenes.length);
    }, 6500);
    return () => window.clearInterval(t);
  }, [isOpen, activeScenes.length]);

  // Smoothly advance captions during offline tone or Dua narration
  useEffect(() => {
    if (!isOpen || !isPlaying) return;
    if (phase === 'adhan' && !isOfflineTone) return; // driven by audio timeupdate when online
    const stepMs = phase === 'dua' ? 3800 : 2800;
    const startMs = Date.now();
    const totalMs = stepMs * activePhrases.length;
    const t = window.setInterval(() => {
      const elapsed = Date.now() - startMs;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      setProgress(pct);
      const nextIdx = Math.min(activePhrases.length - 1, Math.floor(elapsed / stepMs));
      setPhraseIdx(nextIdx);
    }, 250);
    return () => window.clearInterval(t);
  }, [isOpen, isPlaying, phase, isOfflineTone, activePhrases.length]);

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

    if (isOfflineTone) {
      if (isPlaying) {
        stopOfflineAdhanTone();
        setIsPlaying(false);
        updateMediaSession('adhan', false);
      } else {
        startAdhanPlayback(voiceId);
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="فيديو الأذان ودعاء ما بعد الأذان"
      className="fixed inset-0 z-[90] bg-[#040B09] text-white flex flex-col overflow-hidden select-none"
    >
      {/* Hidden Adhan Audio Element */}
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={() => {
          const audio = audioRef.current;
          if (!audio || !audio.duration || !Number.isFinite(audio.duration)) return;
          const pct = Math.min(100, (audio.currentTime / audio.duration) * 100);
          setProgress(pct);
          const idx = Math.min(
            activePhrases.length - 1,
            Math.floor((audio.currentTime / audio.duration) * activePhrases.length)
          );
          setPhraseIdx(idx);
        }}
        onEnded={() => {
          if (autoPostDua) {
            startDuaNarration();
          } else {
            setIsPlaying(false);
            setProgress(100);
          }
        }}
        onError={() => {
          if (phase === 'adhan' && isOpen) {
            setIsOfflineTone(true);
            setIsPlaying(true);
            playOfflineAdhanTone(voiceId, muted ? 0 : volume, () => {
              if (autoPostDua) startDuaNarration();
              else {
                setIsPlaying(false);
                setProgress(100);
              }
            });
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
                {phase === 'dua' ? 'دعاء ما بعد الأذان' : label}
              </span>
              {isOfflineTone && phase === 'adhan' && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-white/15 text-white/90">
                  <WifiOff className="w-3 h-3" />
                  بدون نت
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-white/75 truncate">
              {phase === 'dua' ? 'بصوت هادئ وخشوع بعد النداء' : selectedVoice.title}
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
          <span>{phase === 'dua' ? 'سنة مهجورة عظيمة الأجر' : 'نداء الحق · حيّ على الصلاة'}</span>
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
              onClick={startDuaNarration}
              className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border ${
                phase === 'dua'
                  ? 'bg-[#14533C] border-[#66C7A3]/50 text-white'
                  : 'bg-white/10 border-transparent hover:bg-white/20 text-white'
              }`}
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>دعاء بعد الأذان</span>
            </button>

            {phase === 'dua' && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(FULL_DUA_TEXT).catch(() => undefined);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                }}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
                title="نسخ الدعاء"
              >
                {copied ? <Check className="w-4 h-4 text-[#66C7A3]" /> : <Copy className="w-4 h-4" />}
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
    </div>
  );
}
