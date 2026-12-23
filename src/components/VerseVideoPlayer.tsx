import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Maximize2,
  X,
  Sparkles,
  Volume2,
  VolumeX,
  Loader2,
} from 'lucide-react';
import type { ReciterInfo } from '../types';
import { buildAyahAudioUrl, FEATURED_VERSES, RECITERS } from '../data/quranData';
import {
  drawAnimatedVerseLines,
  drawAudioWaveBars,
  fetchPerAyahAcousticProfiles,
  fitWrappedVerseToBox,
  mapSingleAyahToGlobalProgress,
  splitVerseIntoAyahTexts,
  type AcousticTimingProfile,
} from '../utils/verseCanvasMotion';
import {
  YA_STOP_AUDIO_EVENT,
  stopAllAppAudio,
  toAudioProxyUrl,
} from '../utils/audioSpeech';

export const SCENE_IMAGES: Record<
  | 'dawn'
  | 'rain'
  | 'emerald'
  | 'desert'
  | 'lantern'
  | 'mosque'
  | 'starry'
  | 'valley'
  | 'ramadanCrescent'
  | 'ramadanFanoos'
  | 'eidFitrFloral'
  | 'eidAdhaCourtyard'
  | 'seaMoonlight'
  | 'oliveCourtyard'
  | 'mountainDawn'
  | 'seaSunset'
  | 'mosqueGrand'
  | 'gardenGreen'
  | 'ramadanStreet'
  | 'eidStreet',
  string
> = {
  dawn: '/src/assets/images/verse_video_dawn_1797793091189.jpg',
  rain: '/src/assets/images/rain_dua_window_1797793092561.jpg',
  emerald: '/src/assets/images/card_bg_emerald_1797793091283.jpg',
  desert: '/src/assets/images/card_bg_desert_1797793092955.jpg',
  lantern: '/src/assets/images/card_bg_lantern_night_1797841386315.jpg',
  mosque: '/src/assets/images/card_bg_mosque_sunset_1797841386747.jpg',
  starry: '/src/assets/images/card_bg_starry_mihrab_1797841387050.jpg',
  valley: '/src/assets/images/card_bg_dawn_valley_1797841388072.jpg',
  ramadanCrescent: '/src/assets/images/card_ramadan_crescent_gold_1797841934024.jpg',
  ramadanFanoos: '/src/assets/images/card_ramadan_fanoos_table_1797841934448.jpg',
  eidFitrFloral: '/src/assets/images/card_eid_fitr_floral_1797841935677.jpg',
  eidAdhaCourtyard: '/src/assets/images/card_eid_adha_kaaba_night_1797841936850.jpg',
  seaMoonlight: '/src/assets/images/card_quran_sea_moonlight_1797841937766.jpg',
  oliveCourtyard: '/src/assets/images/card_quran_olive_courtyard_1797841953455.jpg',
  mountainDawn: '/src/assets/images/bg_mountain_dawn_1797926591660.jpg',
  seaSunset: '/src/assets/images/bg_sea_sunset_1797926592274.jpg',
  mosqueGrand: '/src/assets/images/bg_mosque_grand_1797926591526.jpg',
  gardenGreen: '/src/assets/images/bg_garden_green_1797926593180.jpg',
  ramadanStreet: '/src/assets/images/bg_ramadan_street_1797926593673.jpg',
  eidStreet: '/src/assets/images/bg_eid_street_1797926595751.jpg',
};

const SLIDE_DURATION_MS = 9500;

interface VerseVideoPlayerProps {
  reciters: ReciterInfo[];
  selectedReciter: ReciterInfo;
  onSelectReciter: (reciter: ReciterInfo) => void;
  globalAudioPlaying?: boolean;
  onOpenCardMaker?: (
    verseText: string,
    source: string,
    meta?: { surahNumber: number; ayahNumbers: number[] }
  ) => void;
}

export function VerseVideoPlayer({
  reciters,
  selectedReciter,
  onSelectReciter,
  globalAudioPlaying = false,
  onOpenCardMaker,
}: VerseVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userManuallyMutedRef = useRef(false);
  const userHasInteractedRef = useRef(false);

  const [verseIdx, setVerseIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const ayahSubIdxRef = useRef(0);
  const usedFallbackRef = useRef(false);
  const usedProxyRef = useRef(false);
  const gestureStartedUrlRef = useRef<string | null>(null);
  const perAyahProfilesRef = useRef<(AcousticTimingProfile | null)[]>([]);
  const audioEnabledRef = useRef(audioEnabled);
  audioEnabledRef.current = audioEnabled;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const [, setFontsReadyTick] = useState(0);

  // Trigger clean redraw after Amiri Quran web font loads so text metrics are exact
  useEffect(() => {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready
        .then(() => setFontsReadyTick((t) => t + 1))
        .catch(() => undefined);
    }
  }, []);

  const ayahReciters = useMemo(
    () => reciters.filter((r) => Boolean(r.everyAyahFolder)),
    [reciters]
  );

  const activeReciter = useMemo(() => {
    if (selectedReciter.everyAyahFolder) return selectedReciter;
    return ayahReciters[0] ?? RECITERS[0];
  }, [selectedReciter, ayahReciters]);

  // If the global bottom player starts playing or another audio source fires, pause cleanly
  useEffect(() => {
    if (globalAudioPlaying && audioEnabled) {
      setAudioEnabled(false);
      audioRef.current?.pause();
    }
  }, [globalAudioPlaying, audioEnabled]);

  useEffect(() => {
    const onStopOther = (ev: Event) => {
      const detail = (ev as CustomEvent<{ source?: string }>).detail;
      if (detail?.source === 'verse-video') return;
      setAudioEnabled(false);
      audioRef.current?.pause();
    };
    const markInteracted = () => {
      userHasInteractedRef.current = true;
    };
    window.addEventListener(YA_STOP_AUDIO_EVENT, onStopOther);
    window.addEventListener('pointerdown', markInteracted, { passive: true, once: true });
    window.addEventListener('keydown', markInteracted, { passive: true, once: true });
    return () => {
      window.removeEventListener(YA_STOP_AUDIO_EVENT, onStopOther);
    };
  }, []);

  // Auto-play audio+animation when scrolled into view, pause immediately when scrolled away
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
          setIsPlaying(true);
          if (!userManuallyMutedRef.current && !globalAudioPlaying && userHasInteractedRef.current) {
            stopAllAppAudio('verse-video');
            setAudioEnabled(true);
            setAudioError(null);
          }
        } else if (!entry.isIntersecting || entry.intersectionRatio < 0.2) {
          if (!isFullscreen) {
            audioRef.current?.pause();
            setAudioEnabled(false);
            setIsPlaying(false);
          }
        }
      },
      { threshold: [0, 0.2, 0.45, 0.7] }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [globalAudioPlaying, isFullscreen]);

  // Preload generated images safely
  useEffect(() => {
    Object.entries(SCENE_IMAGES).forEach(([key, src]) => {
      const img = new Image();
      img.src = src;
      img.onload = () => {
        imagesRef.current[key] = img;
      };
    });
  }, []);

  const playCurrentVerseAudio = (
    targetVerseIdx: number,
    subIdx: number,
    reciter: ReciterInfo,
    useFallback = false,
    useProxy = false
  ) => {
    const audio = audioRef.current;
    if (!audio) return;
    const verse = FEATURED_VERSES[targetVerseIdx];
    const ayahNum = verse.ayahNumbers[subIdx];
    if (!ayahNum) return;

    const rawUrl = buildAyahAudioUrl(reciter, verse.surahNumber, ayahNum, useFallback);
    if (!rawUrl) return;
    const url = useProxy ? toAudioProxyUrl(rawUrl) : rawUrl;

    ayahSubIdxRef.current = subIdx;
    usedFallbackRef.current = useFallback;
    usedProxyRef.current = useProxy;
    setAudioError(null);
    setAudioLoading(true);

    audio.volume = volume;
    audio.muted = volume <= 0.001;
    if (audio.src !== url) {
      audio.src = url;
      audio.load();
    }
    try {
      audio.currentTime = 0;
    } catch {
      // metadata may not be ready yet
    }
    gestureStartedUrlRef.current = url;
    audio
      .play()
      .then(() => {
        setAudioLoading(false);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setAudioLoading(false);
        if (!useProxy) {
          playCurrentVerseAudio(targetVerseIdx, subIdx, reciter, useFallback, true);
          return;
        }
        if (!useFallback && reciter.everyAyahFallbackFolder) {
          playCurrentVerseAudio(targetVerseIdx, subIdx, reciter, true, false);
          return;
        }
        setAudioError('اضغط زر الصوت مرة أخرى لتشغيل تلاوة المقرئ (يتطلب إنترنت).');
      });
  };

  // Sync volume slider directly with the HTMLAudioElement
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.muted = volume <= 0.001;
  }, [volume]);

  // Keep audio in sync whenever verse, reciter, audioEnabled, or isPlaying changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audioEnabled || !isPlaying) {
      gestureStartedUrlRef.current = null;
      setAudioLoading(false);
      audio.pause();
      return;
    }

    const verse = FEATURED_VERSES[verseIdx];
    const ayahNum = verse.ayahNumbers[ayahSubIdxRef.current] ?? verse.ayahNumbers[0];
    const targetUrl = buildAyahAudioUrl(activeReciter, verse.surahNumber, ayahNum, false);
    if (gestureStartedUrlRef.current && targetUrl && gestureStartedUrlRef.current === targetUrl) {
      // Already triggered cleanly inside the user's click handler — avoid aborting first play
      gestureStartedUrlRef.current = null;
      return;
    }

    playCurrentVerseAudio(verseIdx, 0, activeReciter, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verseIdx, activeReciter.id, audioEnabled, isPlaying]);

  // Analyze each ayah's real MP3 speech onset/pauses independently so multi-ayah slides stay locked word-for-word
  useEffect(() => {
    let cancelled = false;
    perAyahProfilesRef.current = [];
    if (!audioEnabled) return;

    const verse = FEATURED_VERSES[verseIdx];
    const urls = verse.ayahNumbers
      .map((n) => buildAyahAudioUrl(activeReciter, verse.surahNumber, n, false))
      .filter((u): u is string => Boolean(u));
    if (urls.length === 0) return;

    fetchPerAyahAcousticProfiles(urls).then((profiles) => {
      if (!cancelled) perAyahProfilesRef.current = profiles;
    });

    return () => {
      cancelled = true;
    };
  }, [verseIdx, activeReciter, audioEnabled]);

  // Handle audio end (advance multi-ayah slides or advance to next featured verse)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onEnded = () => {
      if (!audioEnabledRef.current || !isPlayingRef.current) return;
      const verse = FEATURED_VERSES[verseIdx];
      const nextSub = ayahSubIdxRef.current + 1;
      if (nextSub < verse.ayahNumbers.length) {
        playCurrentVerseAudio(verseIdx, nextSub, activeReciter, false, false);
      } else {
        elapsedRef.current = 0;
        setProgress(0);
        setVerseIdx((prev) => (prev + 1) % FEATURED_VERSES.length);
      }
    };

    const onError = () => {
      if (!audioEnabledRef.current) return;
      if (!usedProxyRef.current) {
        playCurrentVerseAudio(verseIdx, ayahSubIdxRef.current, activeReciter, usedFallbackRef.current, true);
        return;
      }
      if (!usedFallbackRef.current && activeReciter.everyAyahFallbackFolder) {
        playCurrentVerseAudio(verseIdx, ayahSubIdxRef.current, activeReciter, true, false);
        return;
      }
      setAudioError('تعذّر تحميل صوت الآية لهذا القارئ الآن.');
    };

    const onTimeUpdate = () => {
      if (!audioEnabledRef.current) return;
      const verse = FEATURED_VERSES[verseIdx];
      const dur = audio.duration;
      if (Number.isFinite(dur) && dur > 0) {
        const subProgress = audio.currentTime / dur;
        const total = (ayahSubIdxRef.current + subProgress) / Math.max(1, verse.ayahNumbers.length);
        setProgress(Math.min(1, Math.max(0, total)));
      }
    };

    const onLoadStart = () => {
      if (audioEnabledRef.current) setAudioLoading(true);
    };
    const onWaiting = () => {
      if (audioEnabledRef.current) setAudioLoading(true);
    };
    const onCanPlay = () => setAudioLoading(false);
    const onPlaying = () => setAudioLoading(false);
    const onPause = () => setAudioLoading(false);

    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadstart', onLoadStart);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    return () => {
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadstart', onLoadStart);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verseIdx, activeReciter]);

  // Cleanup audio on unmount
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      audio?.pause();
    };
  }, []);

  // Main render loop for both inline and fullscreen canvas
  useEffect(() => {
    let rafId = 0;

    const particles = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 37) % 100) / 100,
      y: ((i * 53) % 100) / 100,
      r: 1.2 + (i % 4) * 0.75,
      speedY: 0.008 + (i % 5) * 0.003,
      speedX: ((i % 3) - 1) * 0.004,
      phase: i * 1.3,
    }));

    const drawCanvas = (
      canvas: HTMLCanvasElement,
      tNorm: number,
      globalTimeSec: number,
      verseProgressNorm: number,
      voiceEnergy: number
    ) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      const verse = FEATURED_VERSES[verseIdx];
      const img = imagesRef.current[verse.bgType];

      // Background fallback gradient
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, '#0C241C');
      bgGrad.addColorStop(1, '#081411');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Cinematic Ken Burns zoom & gentle pan
      if (img && img.complete && img.naturalWidth > 0) {
        const zoom = 1.04 + (audioEnabledRef.current ? (Math.sin(globalTimeSec * 0.18) + 1) * 0.04 : tNorm * 0.08);
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const canvasAspect = w / h;
        let drawW = w;
        let drawH = h;
        if (imgAspect > canvasAspect) {
          drawH = h * zoom;
          drawW = drawH * imgAspect;
        } else {
          drawW = w * zoom;
          drawH = drawW / imgAspect;
        }
        const panX = Math.sin(globalTimeSec * 0.35) * 14;
        const dx = (w - drawW) / 2 + panX;
        const dy = (h - drawH) / 2;
        ctx.save();
        ctx.globalAlpha = 0.92;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();
      }

      // Measured dark cinematic scrim for crisp Quranic legibility
      const scrim = ctx.createLinearGradient(0, 0, 0, h);
      scrim.addColorStop(0, 'rgba(6, 14, 12, 0.58)');
      scrim.addColorStop(0.5, 'rgba(6, 14, 12, 0.44)');
      scrim.addColorStop(1, 'rgba(6, 14, 12, 0.80)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);

      // Subtle floating golden light dust particles
      particles.forEach((p) => {
        const px = ((p.x + globalTimeSec * p.speedX) % 1 + 1) % 1;
        const py = ((p.y - globalTimeSec * p.speedY) % 1 + 1) % 1;
        const twinkle = 0.25 + 0.35 * Math.sin(globalTimeSec * 1.4 + p.phase);
        ctx.beginPath();
        ctx.arc(px * w, py * h, p.r * (w / 760), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(229, 200, 126, ${twinkle.toFixed(3)})`;
        ctx.fill();
      });

      // Delicate geometric inner hairline frame
      const pad = Math.round(w * 0.045);
      ctx.strokeStyle = 'rgba(218, 189, 122, 0.36)';
      ctx.lineWidth = Math.max(1, w / 900);
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

      // Fade envelope (stays fully visible while reciter audio is playing!)
      let textAlpha = 1;
      if (!audioEnabledRef.current) {
        if (tNorm < 0.12) textAlpha = tNorm / 0.12;
        else if (tNorm > 0.88) textAlpha = (1 - tNorm) / 0.12;
      }
      textAlpha = Math.max(0, Math.min(1, textAlpha));
      const slideOffset = (1 - textAlpha) * 10;

      ctx.save();
      ctx.globalAlpha = textAlpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = 'rtl';

      // Strict safe inner frame boundaries so text NEVER touches or overflows the border
      const framePad = Math.round(w * 0.048);
      const innerPadX = Math.round(w * 0.055);
      const boxWidth = w - (framePad + innerPadX) * 2;
      const topLabelY = h * 0.21 + slideOffset * 0.4;
      const srcSize = Math.max(13, Math.round(w * 0.019));
      const footerReserve = audioEnabledRef.current ? h * 0.265 : h * 0.21;
      const safeTopY = topLabelY + Math.round(h * 0.058);
      const safeBottomY = h - footerReserve;
      const boxHeight = Math.max(96, safeBottomY - safeTopY);
      const boxCenterY = (safeTopY + safeBottomY) / 2 + slideOffset * 0.45;

      // Top ornament label
      const metaSize = Math.max(13, Math.round(w * 0.02));
      ctx.font = `500 ${metaSize}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.fillStyle = 'rgba(229, 200, 126, 0.92)';
      ctx.fillText(`﴿ ${verse.theme} ﴾`, w / 2, topLabelY);

      // Auto-fit Quranic verse strictly inside the safe box and animate word-by-word
      const fitted = fitWrappedVerseToBox({
        ctx,
        text: verse.text,
        fontFamily: 'Amiri Quran", "Amiri',
        isBold: false,
        maxFontSize: Math.max(24, Math.round(w * 0.048)),
        minFontSize: Math.max(18, Math.round(w * 0.026)),
        boxWidth,
        boxHeight,
        lineHeightRatio: 1.82,
        style: 'karaoke',
      });
      ctx.font = `400 ${fitted.fontSize}px "Amiri Quran", "Amiri", serif`;

      drawAnimatedVerseLines({
        ctx,
        lines: fitted.lines,
        spaceWidth: fitted.spaceWidth,
        centerX: w / 2,
        centerY: boxCenterY,
        lineHeight: fitted.lineHeight,
        progressNorm: verseProgressNorm,
        timeSec: globalTimeSec,
        voiceEnergy,
        style: 'karaoke',
        textColor: '#FBF9F4',
        accentColor: '#E5C87E',
        isLight: false,
        isMotionActive: isPlayingRef.current || audioEnabledRef.current,
      });

      // Bottom decorative rule + source reference positioned safely below text
      const ruleY = Math.min(h - (audioEnabledRef.current ? h * 0.195 : h * 0.155), safeBottomY + Math.round(h * 0.028));
      ctx.strokeStyle = 'rgba(218, 189, 122, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 48, ruleY);
      ctx.lineTo(w / 2 + 48, ruleY);
      ctx.stroke();

      ctx.font = `400 ${srcSize}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.fillStyle = 'rgba(241, 236, 224, 0.88)';
      ctx.fillText(
        audioEnabledRef.current ? `${verse.source} · بصوت ${activeReciter.name}` : verse.source,
        w / 2,
        ruleY + srcSize * 1.75
      );

      // Subtle voice-reactive wave strip when reciter audio is active
      if (audioEnabledRef.current) {
        drawAudioWaveBars(
          ctx,
          w / 2,
          Math.min(h - framePad - Math.round(h * 0.042), ruleY + srcSize * 3.55),
          Math.min(w * 0.34, 240),
          Math.max(14, h * 0.036),
          '#E5C87E',
          globalTimeSec,
          voiceEnergy,
          23
        );
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const delta = Math.min(100, now - lastFrameRef.current);
      lastFrameRef.current = now;

      // When audio is enabled, the <audio> element drives slide advancement & progress!
      if (isPlaying && !audioEnabledRef.current) {
        elapsedRef.current += delta;
        if (elapsedRef.current >= SLIDE_DURATION_MS) {
          elapsedRef.current = 0;
          setVerseIdx((prev) => (prev + 1) % FEATURED_VERSES.length);
        }
        setProgress(elapsedRef.current / SLIDE_DURATION_MS);
      }

      const tNorm = elapsedRef.current / SLIDE_DURATION_MS;
      const globalTimeSec = now / 1000;
      const activeVerse = FEATURED_VERSES[verseIdx];
      const audio = audioRef.current;

      // Compute 60fps speech-synced progress directly from real acoustic energy CDF
      let verseProgressNorm = Math.min(1, Math.max(0, (tNorm - 0.08) / 0.82));
      let envelopeEnergy: number | null = null;
      if (audioEnabledRef.current && audio && Number.isFinite(audio.duration) && audio.duration > 0) {
        if (audio.paused || audio.currentTime <= 0.01) {
          verseProgressNorm = 0;
        } else {
          const ayahTexts = splitVerseIntoAyahTexts(activeVerse.text, activeVerse.ayahNumbers.length);
          const mapped = mapSingleAyahToGlobalProgress({
            ayahIndex: ayahSubIdxRef.current,
            ayahCurrentTime: audio.currentTime,
            ayahDuration: audio.duration,
            ayahTexts,
            ayahProfile: perAyahProfilesRef.current[ayahSubIdxRef.current] ?? null,
          });
          verseProgressNorm = mapped.speechProgress;
          envelopeEnergy = mapped.envelopeEnergy;
        }
      }

      const isAudioActivelyPlaying =
        audioEnabledRef.current && isPlayingRef.current && audio ? !audio.paused : false;
      const voiceEnergy =
        isAudioActivelyPlaying && envelopeEnergy !== null
          ? envelopeEnergy
          : isAudioActivelyPlaying
          ? Math.min(
              1,
              Math.max(
                0.15,
                0.45 +
                  0.25 * Math.sin(globalTimeSec * 6.5) +
                  0.16 * Math.sin(globalTimeSec * 11.4 + 1.1)
              )
            )
          : isPlayingRef.current
          ? 0.14 + 0.06 * Math.sin(globalTimeSec * 3.1)
          : 0;

      if (canvasRef.current) {
        drawCanvas(canvasRef.current, tNorm, globalTimeSec, verseProgressNorm, voiceEnergy);
      }
      if (isFullscreen && fullCanvasRef.current) {
        drawCanvas(fullCanvasRef.current, tNorm, globalTimeSec, verseProgressNorm, voiceEnergy);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [isPlaying, verseIdx, isFullscreen, activeReciter.name]);

  const currentVerse = FEATURED_VERSES[verseIdx];

  const handleNext = () => {
    const nextIdx = (verseIdx + 1) % FEATURED_VERSES.length;
    elapsedRef.current = 0;
    ayahSubIdxRef.current = 0;
    setProgress(0);
    setVerseIdx(nextIdx);
    if (audioEnabledRef.current && isPlayingRef.current) {
      playCurrentVerseAudio(nextIdx, 0, activeReciter, false);
    }
  };

  const handlePrev = () => {
    const prevIdx = (verseIdx - 1 + FEATURED_VERSES.length) % FEATURED_VERSES.length;
    elapsedRef.current = 0;
    ayahSubIdxRef.current = 0;
    setProgress(0);
    setVerseIdx(prevIdx);
    if (audioEnabledRef.current && isPlayingRef.current) {
      playCurrentVerseAudio(prevIdx, 0, activeReciter, false);
    }
  };

  const handleToggleAudio = () => {
    userHasInteractedRef.current = true;
    const next = !audioEnabled;
    userManuallyMutedRef.current = !next;
    audioEnabledRef.current = next;
    setAudioEnabled(next);
    if (next) {
      stopAllAppAudio('verse-video');
      isPlayingRef.current = true;
      setIsPlaying(true);
      setAudioError(null);
      if (volume <= 0.01) setVolume(0.85);
      // Invoke play directly inside the user click gesture so browsers play immediately on the first tap
      playCurrentVerseAudio(verseIdx, ayahSubIdxRef.current, activeReciter, false);
    } else {
      gestureStartedUrlRef.current = null;
      setAudioLoading(false);
      audioRef.current?.pause();
    }
  };

  return (
    <>
      {/* Dedicated audio element for the Home Verse Video Player */}
      <audio ref={audioRef} preload="auto" />

      <div
        ref={containerRef}
        className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-[#0B1B16] border border-[#14533C]/15 dark:border-white/10 h-full min-h-[380px]"
      >
        {/* Interactive HTML5 Animated Video Canvas */}
        <canvas
          ref={canvasRef}
          width={960}
          height={640}
          className="w-full h-full object-cover block flex-1 min-h-[290px]"
          aria-label={`فيديو آية قرآنية: ${currentVerse.text}`}
        />

        {/* Quiet top bar with sound toggle and fullscreen */}
        <div className="absolute top-4 right-4 left-4 flex items-center justify-between gap-2 pointer-events-none">
          <button
            type="button"
            onClick={handleToggleAudio}
            className={`pointer-events-auto inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg backdrop-blur-sm border transition-colors ${
              audioEnabled
                ? 'bg-[#D4B46E] text-[#111A16] border-[#D4B46E]'
                : 'bg-black/50 hover:bg-black/70 text-[#F5EFE0] border-white/20'
            }`}
            title={audioEnabled ? 'كتم صوت المقرئ' : 'تشغيل تلاوة الآية بصوت المقرئ'}
          >
            {audioLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : audioEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>
              {audioLoading
                ? 'جارٍ التحميل...'
                : audioEnabled
                ? 'صوت المقرئ يعمل'
                : 'تشغيل صوت المقرئ'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="pointer-events-auto inline-flex items-center justify-center w-9 h-9 rounded-md bg-black/45 hover:bg-black/65 text-[#F5EFE0] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D4B46E]"
            title="ملء الشاشة"
            aria-label="عرض الفيديو بملء الشاشة"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Bottom sleek video controls + reciter selector */}
        <div className="relative bg-[#0B1814] border-t border-white/10 px-4 py-3 text-[#F5EFE0] space-y-2.5">
          {/* Timeline scrubber */}
          <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#D4B46E] transition-all duration-100"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors"
                aria-label="الآية السابقة"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="w-8 h-8 rounded-lg bg-[#D4B46E] text-[#111A16] hover:bg-[#e1c687] flex items-center justify-center transition-colors"
                aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors"
                aria-label="الآية التالية"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <span className="text-xs text-white/70 mr-1.5 tabular-nums">
                {verseIdx + 1} / {FEATURED_VERSES.length}
              </span>
            </div>

            {/* Reciter Voice Dropdown */}
            <div className="flex items-center gap-2 min-w-0 flex-1 max-w-[260px]">
              <select
                value={activeReciter.id}
                onChange={(e) => {
                  const found = ayahReciters.find((r) => r.id === e.target.value);
                  if (found) {
                    onSelectReciter(found);
                    if (!audioEnabled) {
                      setAudioEnabled(true);
                      setIsPlaying(true);
                    }
                  }
                }}
                aria-label="اختر صوت القارئ"
                className="w-full min-w-0 bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-[#F5EFE0] focus:outline-none focus:border-[#D4B46E]"
              >
                {ayahReciters.map((r) => (
                  <option key={r.id} value={r.id} className="bg-[#0B1814] text-[#F5EFE0]">
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

              <div className="flex items-center gap-2 bg-white/10 rounded-lg px-2.5 py-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setVolume((v) => (v > 0.01 ? 0 : 0.85))}
                  aria-label={volume <= 0.01 ? 'إلغاء الكتم' : 'كتم الصوت'}
                  className="text-[#E5C87E]"
                >
                  {volume <= 0.01 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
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
                  className="w-16 sm:w-20 accent-[#D4B46E] cursor-pointer"
                  aria-label="مستوى صوت الفيديو"
                />
              </div>

            {onOpenCardMaker && (
              <button
                type="button"
                onClick={() =>
                  onOpenCardMaker(currentVerse.text, currentVerse.source, {
                    surahNumber: currentVerse.surahNumber,
                    ayahNumbers: currentVerse.ayahNumbers,
                  })
                }
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E5C87E] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>تصميم بطاقة</span>
              </button>
            )}
          </div>

          {audioError && (
            <p className="text-[11px] text-amber-300 text-center">{audioError}</p>
          )}
        </div>
      </div>

      {/* Fullscreen Video Modal */}
      {isFullscreen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4 sm:p-8"
          >
          <div className="w-full max-w-5xl flex items-center justify-between mb-4 text-[#F5EFE0] gap-3">
            <span className="text-sm font-medium truncate">
              {currentVerse.source} — {activeReciter.name}
            </span>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
              aria-label="إغلاق ملء الشاشة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <canvas
            ref={fullCanvasRef}
            width={1280}
            height={720}
            className="w-full max-w-5xl rounded-xl border border-white/10 shadow-2xl"
          />
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handlePrev}
              className="px-4 py-2 rounded-lg bg-white/10 text-white text-sm hover:bg-white/20 transition-colors"
            >
              السابقة
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="px-6 py-2 rounded-lg bg-[#D4B46E] text-[#111A16] font-medium text-sm hover:bg-[#e1c687] transition-colors"
            >
              {isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="px-4 py-2 rounded-lg bg-white/10 text-white text-sm hover:bg-white/20 transition-colors"
            >
              التالية
            </button>
            <button
              type="button"
              onClick={handleToggleAudio}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                audioEnabled
                  ? 'bg-[#14533C] text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {audioLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : audioEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
              <span>
                {audioLoading
                  ? 'جارٍ التحميل...'
                  : audioEnabled
                  ? 'كتم الصوت'
                  : 'تشغيل صوت المقرئ'}
              </span>
            </button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
