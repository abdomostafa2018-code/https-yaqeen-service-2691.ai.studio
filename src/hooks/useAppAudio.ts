import { useCallback, useEffect, useRef, useState } from 'react';

export interface ReciterInfo {
  id: string;
  name: string;
  everyAyahFolder?: string;
  everyAyahFallbackFolder?: string;
}

export interface QuranAyah {
  number?: number;
  numberInSurah?: number;
  text?: string;
}

export interface CurrentAudioTrack {
  reciterId: string;
  reciterName: string;
  surahNumber: number;
  realSurahNumber: number;
  surahName: string;
  ayahNumber?: number;
  url: string;
  mode: 'surah' | 'ayah';
}

export interface RadioStation {
  id: string;
  name: string;
  streams: string[];
}

export interface TawasheehTrack {
  id: string;
  title: string;
  artistName: string;
  url: string;
  durationSec?: number;
}

interface AyahQueueState {
  reciter: ReciterInfo;
  surahNumber: number;
  surahName: string;
  ayahs: QuranAyah[];
  currentIndex: number;
  usedFallback: boolean;
  usedProxy: boolean;
}

interface SurahPlaybackState {
  rawUrl: string;
  candidates: string[];
  idx: number;
}

interface TawasheehAttemptState {
  trackId: string;
  candidates: string[];
  idx: number;
}

type AudioSourceKey = 'global-audio' | 'radio' | 'tawasheeh' | 'speech' | 'adhan' | 'quran';

const YA_STOP_AUDIO_EVENT = 'yaqeen:stop-audio';

const RECITERS: ReciterInfo[] = [
  {
    id: 'mishary-rashid',
    name: 'مشاري راشد العفاسي',
    everyAyahFolder: 'Alafasy_128kbps',
  },
  {
    id: 'muhammad-obada',
    name: 'محمد عبادة',
  },
];

const TAWASHEEH_TRACKS: TawasheehTrack[] = [];

function resolveRealSurahNumber(surahNumber: number): number {
  return surahNumber;
}

function buildSurahAudioUrl(reciter: ReciterInfo, surahNumber: number): string {
  const padded = String(resolveRealSurahNumber(surahNumber)).padStart(3, '0');
  if (reciter.id === 'muhammad-obada') {
    return `https://ia601403.us.archive.org/24/items/mohammed-abada/${padded}.mp3`;
  }
  return `https://server8.mp3quran.net/afs/${padded}.mp3`;
}

function buildAyahAudioUrl(
  folder: string,
  surahNumber: number,
  ayahNumber: number,
  useProxy: boolean
): string {
  const s = String(resolveRealSurahNumber(surahNumber)).padStart(3, '0');
  const a = String(ayahNumber).padStart(3, '0');
  const raw = `https://everyayah.com/data/${folder}/${s}${a}.mp3`;
  return useProxy ? toAudioProxyUrl(raw) : raw;
}

function toAudioProxyUrl(url: string): string {
  return url;
}

function stopAudioElement(audio: HTMLAudioElement | null, resetSrc = false): void {
  if (!audio) return;
  try {
    audio.pause();
    if (resetSrc) {
      audio.removeAttribute('src');
      audio.load();
    }
  } catch {
    // ignore
  }
}

function revokeObjectUrlSafe(ref: { current: string | null }): void {
  if (ref.current) {
    try {
      URL.revokeObjectURL(ref.current);
    } catch {
      // ignore
    }
    ref.current = null;
  }
}

function stopAllAppAudio(source: AudioSourceKey): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(YA_STOP_AUDIO_EVENT, { detail: { source } }));
}

async function getCachedAudioObjectUrl(
  _cacheName: string,
  _url: string
): Promise<string | null> {
  return null;
}

async function listOfflineTawasheeh(): Promise<Record<string, boolean>> {
  return {};
}

async function getOfflineTawasheehBlobUrl(_url: string): Promise<string | null> {
  return null;
}

export interface UseAppAudioParams {
  selectedReciterId: string;
  onSelectReciterId: (id: string) => void;
  onPostAdhanDua?: () => void;
}

export function useAppAudio({
  selectedReciterId,
  onSelectReciterId,
  onPostAdhanDua,
}: UseAppAudioParams) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const radioAudioRef = useRef<HTMLAudioElement | null>(null);
  const tawasheehAudioRef = useRef<HTMLAudioElement | null>(null);
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechTimeoutRef = useRef<number | null>(null);

  const ayahQueueRef = useRef<AyahQueueState | null>(null);
  const surahPlaybackRef = useRef<SurahPlaybackState | null>(null);
  const activeQuranBlobRef = useRef<string | null>(null);
  const repeatAyahRef = useRef<boolean>(false);

  const radioStreamIdxRef = useRef<number>(0);
  const tawasheehAttemptRef = useRef<TawasheehAttemptState | null>(null);
  const tawasheehBlobUrlRef = useRef<string | null>(null);
  const tawasheehLoopRef = useRef<boolean>(false);
  const adhanQueueRef = useRef<string[]>([]);

  const [currentTrack, setCurrentTrack] = useState<CurrentAudioTrack | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [globalVolume, setGlobalVolume] = useState(1);
  const [repeatAyah, setRepeatAyah] = useState(false);

  const [radioStation, setRadioStation] = useState<RadioStation | null>(null);
  const [radioStatus, setRadioStatus] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const [radioErrorMsg, setRadioErrorMsg] = useState<string | null>(null);
  const [radioVolume, setRadioVolume] = useState(1);
  const [radioMuted, setRadioMuted] = useState(false);

  const [tawasheehTrack, setTawasheehTrack] = useState<TawasheehTrack | null>(null);
  const [tawasheehQueue, setTawasheehQueue] = useState<TawasheehTrack[]>([]);
  const [tawasheehPlaying, setTawasheehPlaying] = useState(false);
  const [tawasheehLoading, setTawasheehLoading] = useState(false);
  const [tawasheehError, setTawasheehError] = useState<string | null>(null);
  const [tawasheehCurrentTime, setTawasheehCurrentTime] = useState(0);
  const [tawasheehDuration, setTawasheehDuration] = useState(0);
  const [tawasheehLoop, setTawasheehLoop] = useState(false);
  const [tawasheehOfflineMap, setTawasheehOfflineMap] = useState<Record<string, boolean>>({});

  const [adhanBannerTitle, setAdhanBannerTitle] = useState<string | null>(null);

  useEffect(() => {
    repeatAyahRef.current = repeatAyah;
  }, [repeatAyah]);

  useEffect(() => {
    tawasheehLoopRef.current = tawasheehLoop;
  }, [tawasheehLoop]);

  const clearSpeechAudio = useCallback(() => {
    if (speechTimeoutRef.current !== null) {
      window.clearTimeout(speechTimeoutRef.current);
      speechTimeoutRef.current = null;
    }
    stopAudioElement(speechAudioRef.current, true);
  }, []);

  const stopAllPlayersExcept = useCallback(
    (keep: AudioSourceKey) => {
      if (keep !== 'quran' && keep !== 'global-audio') {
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
      if (keep !== 'speech') {
        clearSpeechAudio();
      }
      if (keep !== 'adhan') {
        stopAudioElement(adhanAudioRef.current);
      }
    },
    [clearSpeechAudio]
  );

  const stopAdhanAudio = useCallback(() => {
    adhanQueueRef.current = [];
    stopAudioElement(adhanAudioRef.current, true);
    setAdhanBannerTitle(null);
  }, []);

  const tryPlayNextRealAdhanUrl = useCallback(() => {
    const audio = adhanAudioRef.current;
    const nextUrl = adhanQueueRef.current.shift();
    if (!audio || !nextUrl) {
      setAdhanBannerTitle(null);
      onPostAdhanDua?.();
      return;
    }
    audio.src = nextUrl;
    audio.load();
    audio.play().catch(() => {
      tryPlayNextRealAdhanUrl();
    });
  }, [onPostAdhanDua]);

  const playAdhanAudio = useCallback(
    (urls: string[], bannerTitle?: string) => {
      stopAllAppAudio('adhan');
      stopAllPlayersExcept('adhan');
      adhanQueueRef.current = [...urls];
      if (bannerTitle) setAdhanBannerTitle(bannerTitle);
      tryPlayNextRealAdhanUrl();
    },
    [stopAllPlayersExcept, tryPlayNextRealAdhanUrl]
  );

  const playAyahAtIndex = useCallback(
    (index: number, useFallback: boolean, useProxy: boolean) => {
      const queue = ayahQueueRef.current;
      const audio = audioRef.current;
      if (!queue || !audio) return;
      const ayah = queue.ayahs[index];
      if (!ayah) return;

      const ayahNumber = ayah.numberInSurah ?? ayah.number ?? index + 1;
      const folder = useFallback
        ? queue.reciter.everyAyahFallbackFolder || queue.reciter.everyAyahFolder
        : queue.reciter.everyAyahFolder;
      if (!folder) return;

      queue.currentIndex = index;
      queue.usedFallback = useFallback;
      queue.usedProxy = useProxy;

      const url = buildAyahAudioUrl(folder, queue.surahNumber, ayahNumber, useProxy);
      surahPlaybackRef.current = null;
      revokeObjectUrlSafe(activeQuranBlobRef);

      stopAllAppAudio('global-audio');
      stopAllPlayersExcept('quran');

      setAudioError(null);
      setIsAudioLoading(true);
      setCurrentTrack({
        reciterId: queue.reciter.id,
        reciterName: queue.reciter.name,
        surahNumber: queue.surahNumber,
        realSurahNumber: resolveRealSurahNumber(queue.surahNumber),
        surahName: queue.surahName,
        ayahNumber,
        url,
        mode: 'ayah',
      });

      audio.preload = 'auto';
      audio.src = url;
      audio
        .play()
        .then(() => {
          setIsAudioPlaying(true);
          setIsAudioLoading(false);
          setAudioError(null);
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return;
          if (!useProxy) {
            playAyahAtIndex(index, useFallback, true);
          } else if (!useFallback && queue.reciter.everyAyahFallbackFolder) {
            playAyahAtIndex(index, true, false);
          } else {
            setIsAudioPlaying(false);
            setIsAudioLoading(false);
            setAudioError('تعذّر تشغيل الآية الآن.');
          }
        });
    },
    [stopAllPlayersExcept]
  );

  const handlePlayTrack = useCallback(
    (reciter: ReciterInfo, surahNumber: number, surahName: string) => {
      ayahQueueRef.current = null;
      stopAllAppAudio('global-audio');
      stopAllPlayersExcept('quran');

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

  const handleSeekAudio = useCallback((sec: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(sec)) return;
    const nextSec = Math.max(0, sec);
    audio.currentTime = nextSec;
    setAudioCurrentTime(nextSec);
  }, []);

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
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      if (tawasheehTrack) {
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
        return;
      }
      if (currentTrack) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: `${currentTrack.surahName}${currentTrack.ayahNumber ? ` — آية ${currentTrack.ayahNumber}` : ''}`,
          artist: currentTrack.reciterName,
          album: 'يقين — القرآن الكريم',
          artwork: [
            { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          ],
        });
        navigator.mediaSession.playbackState = isAudioPlaying ? 'playing' : 'paused';
        navigator.mediaSession.setActionHandler('play', () => handleToggleAudioPlay());
        navigator.mediaSession.setActionHandler('pause', () => handleToggleAudioPlay());
        navigator.mediaSession.setActionHandler('stop', () => handleCloseAudioTrack());
        return;
      }
      if (radioStation) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: radioStation.name,
          artist: 'بث مباشر',
          album: 'يقين — إذاعة القرآن',
          artwork: [
            { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          ],
        });
        navigator.mediaSession.playbackState = radioStatus === 'playing' ? 'playing' : 'paused';
        navigator.mediaSession.setActionHandler('play', () => handleToggleRadioStation(radioStation));
        navigator.mediaSession.setActionHandler('pause', () => handleToggleRadioStation(radioStation));
        navigator.mediaSession.setActionHandler('stop', () => stopRadioPlayback());
      }
    } catch {
      // ignore
    }
  }, [
    currentTrack,
    handleCloseAudioTrack,
    handleCloseTawasheeh,
    handleStepTawasheeh,
    handleToggleAudioPlay,
    handleToggleRadioStation,
    isAudioPlaying,
    radioStation,
    radioStatus,
    stopRadioPlayback,
    tawasheehPlaying,
    tawasheehTrack,
  ]);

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
    playAdhanAudio,
    tryPlayNextRealAdhanUrl,
    handlePlayTrack,
    handlePlayAyahQueue,
    handleStepAyah,
    handleToggleAudioPlay,
    handleSeekAudio,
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
