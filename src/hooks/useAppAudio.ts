import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AudioTrackState,
  NotificationSettings,
  QuranAyah,
  RadioStation,
  ReciterInfo,
} from '../types';
import {
  buildAyahAudioUrl,
  buildSurahAudioUrl,
  RECITERS,
  resolveRealSurahNumber,
} from '../data/quranData';
import { ADHAN_VOICES } from '../data/adhanVoices';
import {
  getCachedAudioObjectUrl,
  stopAllAppAudio,
  toAudioProxyUrl,
  YA_STOP_AUDIO_EVENT,
} from '../utils/audioSpeech';
import {
  TAWASHEEH_TRACKS,
  type TawasheehTrack,
} from '../data/tawasheehData';
import {
  getOfflineTawasheehBlobUrl,
  listOfflineTawasheeh,
  type OfflineTrackMeta,
} from '../utils/tawasheehOffline';

interface UseAppAudioParams {
  notifSettingsRef: { current: NotificationSettings };
  selectedReciterId: string;
  onSelectReciterId: (id: string) => void;
  onPostAdhanDua?: () => void;
}

function revokeObjectUrlSafe(ref: { current: string | null }) {
  if (!ref.current) return;
  try {
    URL.revokeObjectURL(ref.current);
  } catch {
    // ignore
  }
  ref.current = null;
}

function stopAudioElement(el: HTMLAudioElement | null, clearSrc = false) {
  if (!el) return;
  try {
    el.pause();
    if (clearSrc) {
      el.removeAttribute('src');
      el.load();
    }
  } catch {
    // ignore
  }
}

export function useAppAudio({
  notifSettingsRef,
  selectedReciterId,
  onSelectReciterId,
  onPostAdhanDua,
}: UseAppAudioParams) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const radioAudioRef = useRef<HTMLAudioElement | null>(null);
  const radioStreamIdxRef = useRef(0);

  const tawasheehAudioRef = useRef<HTMLAudioElement | null>(null);
  const tawasheehBlobUrlRef = useRef<string | null>(null);
  const tawasheehAttemptRef = useRef<{ trackId: string; candidates: string[]; idx: number } | null>(null);

  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const adhanAttemptRef = useRef<{
    voiceId: NotificationSettings['adhanVoiceId'];
    label: string;
    idx: number;
  } | null>(null);
  const adhanBlobRef = useRef<string | null>(null);

  const activeQuranBlobRef = useRef<string | null>(null);
  const surahPlaybackRef = useRef<{ rawUrl: string; candidates: string[]; idx: number } | null>(null);
  const speechAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechTimeoutRef = useRef<number | null>(null);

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

  const [radioStation, setRadioStation] = useState<RadioStation | null>(null);
  const [radioStatus, setRadioStatus] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const [radioErrorMsg, setRadioErrorMsg] = useState<string | null>(null);
  const [radioVolume, setRadioVolume] = useState<number>(0.85);
  const [radioMuted, setRadioMuted] = useState(false);

  const [tawasheehTrack, setTawasheehTrack] = useState<TawasheehTrack | null>(null);
  const [tawasheehQueue, setTawasheehQueue] = useState<TawasheehTrack[]>(TAWASHEEH_TRACKS);
  const [tawasheehPlaying, setTawasheehPlaying] = useState(false);
  const [tawasheehLoading, setTawasheehLoading] = useState(false);
  const [tawasheehError, setTawasheehError] = useState<string | null>(null);
  const [tawasheehCurrentTime, setTawasheehCurrentTime] = useState(0);
  const [tawasheehDuration, setTawasheehDuration] = useState(0);
  const [tawasheehLoop, setTawasheehLoop] = useState(false);
  const [tawasheehOfflineMap, setTawasheehOfflineMap] = useState<Record<string, OfflineTrackMeta>>({});
  const tawasheehLoopRef = useRef(false);
  tawasheehLoopRef.current = tawasheehLoop;

  const [adhanBannerTitle, setAdhanBannerTitle] = useState<string | null>(null);

  const ayahQueueRef = useRef<{
    reciter: ReciterInfo;
    surahNumber: number;
    surahName: string;
    ayahs: QuranAyah[];
    currentIndex: number;
    usedFallback: boolean;
    usedProxy: boolean;
  } | null>(null);

  const clearSpeechAudio = useCallback(() => {
    if (speechTimeoutRef.current !== null) {
      window.clearTimeout(speechTimeoutRef.current);
      speechTimeoutRef.current = null;
    }
    const el = speechAudioRef.current;
    if (el) {
      el.onended = null;
      el.onerror = null;
      stopAudioElement(el, true);
      speechAudioRef.current = null;
    }
  }, []);

  const stopAllPlayersExcept = useCallback(
    (keep: 'quran' | 'radio' | 'tawasheeh' | 'adhan' | 'none') => {
      if (keep !== 'quran') {
        stopAudioElement(audioRef.current);
        setIsAudioPlaying(false);
      }
      if (keep !== 'radio') {
        stopAudioElement(radioAudioRef.current);
        setRadioStatus('idle');
      }
      if (keep !== 'tawasheeh') {
        stopAudioElement(tawasheehAudioRef.current);
        setTawasheehPlaying(false);
      }
      if (keep !== 'adhan') {
        stopAudioElement(adhanAudioRef.current);
        adhanAttemptRef.current = null;
        setAdhanBannerTitle(null);
      }
      clearSpeechAudio();
    },
    [clearSpeechAudio]
  );

  const stopAdhanAudio = useCallback(() => {
    stopAudioElement(adhanAudioRef.current);
    adhanAttemptRef.current = null;
    setAdhanBannerTitle(null);
  }, []);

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

  const tryPlayNextRealAdhanUrl = useCallback(() => {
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
    audio.volume = notifSettingsRef.current.adhanVolume;
    audio.load();
    audio.play().catch(() => {
      tryPlayNextRealAdhanUrl();
    });
    return true;
  }, [notifSettingsRef]);

  const playAyahAtIndex = useCallback(
    (index: number, useFallback = false, useProxy = false) => {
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
    },
    []
  );

  const handlePlayTrack = useCallback(
    (reciter: ReciterInfo, surahNumber: number, surahName: string) => {
      stopAllAppAudio('global-audio');
      stopAllPlayersExcept('quran');
      ayahQueueRef.current = null;
      const rawUrl = buildSurahAudioUrl(reciter, surahNumber);
      const paddedSurah = String(resolveRealSurahNumber(surahNumber)).padStart(3, '0');
      const isObada = reciter.id === 'muhammad-obada' || rawUrl.includes('mohammed-abada');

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

      revokeObjectUrlSafe(activeQuranBlobRef);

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
            playbackState.idx = playbackState.candidates.length;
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

      tryCandidate(0);
    },
    [stopAllPlayersExcept]
  );

  const handlePlayAyahQueue = useCallback(
    (
      reciter: ReciterInfo,
      surahNumber: number,
      surahName: string,
      ayahs: QuranAyah[],
      startIndex: number
    ) => {
      const playableReciter = reciter.everyAyahFolder ? reciter : RECITERS[0];
      if (!reciter.everyAyahFolder && playableReciter.id !== selectedReciterId) {
        onSelectReciterId(playableReciter.id);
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
    },
    [onSelectReciterId, playAyahAtIndex, selectedReciterId]
  );

  const handleStepAyah = useCallback(
    (delta: number) => {
      const queue = ayahQueueRef.current;
      if (!queue) return;
      const nextIdx = queue.currentIndex + delta;
      if (nextIdx >= 0 && nextIdx < queue.ayahs.length) {
        playAyahAtIndex(nextIdx, false, false);
      }
    },
    [playAyahAtIndex]
  );

  const handleToggleAudioPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (isAudioPlaying) {
      stopAudioElement(audio);
      setIsAudioPlaying(false);
    } else {
      stopAllAppAudio('global-audio');
      stopAllPlayersExcept('quran');
      audio
        .play()
        .then(() => {
          setIsAudioPlaying(true);
          setAudioError(null);
        })
        .catch(() => setAudioError('تعذّر تشغيل البث الصوتي الآن.'));
    }
  }, [currentTrack, isAudioPlaying, stopAllPlayersExcept]);

  const handleCloseAudioTrack = useCallback(() => {
    ayahQueueRef.current = null;
    stopAudioElement(audioRef.current, true);
    revokeObjectUrlSafe(activeQuranBlobRef);
    setIsAudioPlaying(false);
    setCurrentTrack(null);
    setAudioError(null);
  }, []);

  const stopRadioPlayback = useCallback(() => {
    stopAudioElement(radioAudioRef.current, true);
    setRadioStation(null);
    setRadioStatus('idle');
    setRadioErrorMsg(null);
  }, []);

  const startRadioStream = useCallback(
    (station: RadioStation, streamIdx = 0) => {
      const audio = radioAudioRef.current;
      if (!audio) return;
      stopAllAppAudio('radio');
      stopAllPlayersExcept('radio');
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
    },
    [radioMuted, radioVolume, stopAllPlayersExcept]
  );

  const handleToggleRadioStation = useCallback(
    (station: RadioStation) => {
      if (radioStation?.id === station.id) {
        if (radioStatus === 'playing' || radioStatus === 'loading') {
          stopAudioElement(radioAudioRef.current);
          setRadioStatus('idle');
        } else {
          startRadioStream(station, radioStreamIdxRef.current);
        }
        return;
      }
      startRadioStream(station, 0);
    },
    [radioStation?.id, radioStatus, startRadioStream]
  );

  const handleRetryRadioStation = useCallback(
    (station: RadioStation) => {
      startRadioStream(station, 0);
    },
    [startRadioStream]
  );

  const refreshTawasheehOffline = useCallback(async () => {
    const map = await listOfflineTawasheeh();
    setTawasheehOfflineMap(map);
  }, []);

  const handlePlayTawasheeh = useCallback(
    (track: TawasheehTrack, playlist?: TawasheehTrack[]) => {
      const audio = tawasheehAudioRef.current;
      if (!audio) return;
      stopAllAppAudio('tawasheeh');
      stopAllPlayersExcept('tawasheeh');
      if (playlist && playlist.length > 0) setTawasheehQueue(playlist);
      setTawasheehTrack(track);
      setTawasheehError(null);
      setTawasheehLoading(true);
      setTawasheehCurrentTime(0);
      setTawasheehDuration(track.durationSec || 0);
      revokeObjectUrlSafe(tawasheehBlobUrlRef);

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
    },
    [stopAllPlayersExcept, tawasheehOfflineMap]
  );

  const handleToggleTawasheehPlay = useCallback(() => {
    const audio = tawasheehAudioRef.current;
    if (!audio || !tawasheehTrack) return;
    if (tawasheehPlaying) {
      stopAudioElement(audio);
      setTawasheehPlaying(false);
    } else {
      stopAllAppAudio('tawasheeh');
      stopAllPlayersExcept('tawasheeh');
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
  }, [stopAllPlayersExcept, tawasheehPlaying, tawasheehTrack]);

  const handleStepTawasheeh = useCallback(
    (delta: number) => {
      const list = tawasheehQueue.length > 0 ? tawasheehQueue : TAWASHEEH_TRACKS;
      if (!tawasheehTrack || list.length === 0) return;
      const idx = list.findIndex((t) => t.id === tawasheehTrack.id);
      const nextIdx = (idx + delta + list.length) % list.length;
      handlePlayTawasheeh(list[nextIdx], list);
    },
    [handlePlayTawasheeh, tawasheehQueue, tawasheehTrack]
  );

  const handleSeekTawasheeh = useCallback((sec: number) => {
    const audio = tawasheehAudioRef.current;
    if (!audio || !Number.isFinite(sec)) return;
    const nextSec = Math.max(0, sec);
    audio.currentTime = nextSec;
    setTawasheehCurrentTime(nextSec);
  }, []);

  const handleCloseTawasheeh = useCallback(() => {
    tawasheehAttemptRef.current = null;
    stopAudioElement(tawasheehAudioRef.current, true);
    revokeObjectUrlSafe(tawasheehBlobUrlRef);
    setTawasheehPlaying(false);
    setTawasheehLoading(false);
    setTawasheehError(null);
    setTawasheehTrack(null);
  }, []);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = globalVolume;
  }, [globalVolume]);

  useEffect(() => {
    if (radioAudioRef.current) {
      radioAudioRef.current.volume = radioMuted ? 0 : radioVolume;
    }
  }, [radioVolume, radioMuted]);

  useEffect(() => {
    void refreshTawasheehOffline();
  }, [refreshTawasheehOffline]);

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
    const onCanPlay = () => {
      setIsAudioLoading(false);
      setAudioError(null);
    };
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
  }, [playAyahAtIndex]);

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
      // ignore
    }
  }, [handleCloseTawasheeh, handleStepTawasheeh, tawasheehPlaying, tawasheehTrack]);

  useEffect(() => {
    const onStopOtherAudio = (e: Event) => {
      const source = (e as CustomEvent<{ source?: string }>).detail?.source;
      if (source !== 'global-audio') {
        stopAudioElement(audioRef.current);
        setIsAudioPlaying(false);
      }
      if (source !== 'radio') {
        stopAudioElement(radioAudioRef.current);
        setRadioStatus('idle');
      }
      if (source !== 'tawasheeh') {
        stopAudioElement(tawasheehAudioRef.current);
        setTawasheehPlaying(false);
      }
      if (source !== 'speech') {
        clearSpeechAudio();
      }
    };
    window.addEventListener(YA_STOP_AUDIO_EVENT, onStopOtherAudio);
    return () => window.removeEventListener(YA_STOP_AUDIO_EVENT, onStopOtherAudio);
  }, [clearSpeechAudio]);

  useEffect(() => {
    return () => {
      revokeObjectUrlSafe(tawasheehBlobUrlRef);
      revokeObjectUrlSafe(activeQuranBlobRef);
      revokeObjectUrlSafe(adhanBlobRef);
      stopAudioElement(audioRef.current, true);
      stopAudioElement(radioAudioRef.current, true);
      stopAudioElement(tawasheehAudioRef.current, true);
      stopAudioElement(adhanAudioRef.current, true);
      clearSpeechAudio();
    };
  }, [clearSpeechAudio]);

  const hasAnyActivePlayer = Boolean(currentTrack || radioStation || tawasheehTrack);

  return {
    audioRef,
    radioAudioRef,
    tawasheehAudioRef,
    adhanAudioRef,
    speechAudioRef,
    speechTimeoutRef,
    currentTrack,
    isAudioPlaying,
    isAudioLoading,
    audioCurrentTime,
    setAudioCurrentTime,
    audioDuration,
    audioError,
    globalVolume,
    setGlobalVolume,
    repeatAyah,
    setRepeatAyah,
    radioStation,
    radioStatus,
    setRadioStatus,
    radioErrorMsg,
    setRadioErrorMsg,
    radioVolume,
    setRadioVolume,
    radioMuted,
    setRadioMuted,
    tawasheehTrack,
    tawasheehPlaying,
    setTawasheehPlaying,
    tawasheehLoading,
    setTawasheehLoading,
    tawasheehError,
    setTawasheehError,
    tawasheehCurrentTime,
    tawasheehDuration,
    tawasheehLoop,
    setTawasheehLoop,
    tawasheehLoopRef,
    tawasheehAttemptRef,
    tawasheehOfflineMap,
    adhanBannerTitle,
    setAdhanBannerTitle,
    hasAnyActivePlayer,
    clearSpeechAudio,
    stopAllPlayersExcept,
    stopAdhanAudio,
    tryPlayNextRealAdhanUrl,
    handlePlayTrack,
    handlePlayAyahQueue,
    handleStepAyah,
    handleToggleAudioPlay,
    handleCloseAudioTrack,
    startRadioStream,
    handleToggleRadioStation,
    handleRetryRadioStation,
    stopRadioPlayback,
    refreshTawasheehOffline,
    handlePlayTawasheeh,
    handleToggleTawasheehPlay,
    handleStepTawasheeh,
    handleSeekTawasheeh,
    handleCloseTawasheeh,
    onPostAdhanDua,
  };
}
