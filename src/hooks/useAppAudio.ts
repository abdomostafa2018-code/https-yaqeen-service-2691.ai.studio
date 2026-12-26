١= buildSurahAudioUrl(reciter, surahNumber);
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
