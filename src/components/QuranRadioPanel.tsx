import { useEffect, useRef, useState } from 'react';
import { Radio, Play, Pause, Volume2, VolumeX, RefreshCw, AlertCircle, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

interface RadioStation {
  id: string;
  country: string;
  name: string;
  subtitle: string;
  streams: string[];
  accentBg: string;
}

const RADIO_STATIONS: RadioStation[] = [
  {
    id: 'egypt-cairo',
    country: 'مصر',
    name: 'إذاعة القرآن الكريم من القاهرة',
    subtitle: 'البث المباشر لتلاوات كبار قراء مصر والبرامج الإيمانية على مدار الساعة.',
    streams: [
      'https://stream.radiojar.com/8s5u5tpdtwzuv',
      'https://n0e.radiojar.com/8s5u5tpdtwzuv',
      'https://qurango.net/radio/tarateel',
    ],
    accentBg: 'from-[#0E3B2B] to-[#14533C]',
  },
  {
    id: 'saudi-makkah',
    country: 'السعودية',
    name: 'إذاعة القرآن الكريم من السعودية',
    subtitle: 'البث المباشر من المملكة العربية السعودية بتلاوات الحرمين وأشهر القراء.',
    streams: [
      'https://stream.radiojar.com/4wqre23fytzuv',
      'https://n0a.radiojar.com/4wqre23fytzuv',
      'https://qurango.net/radio/mix',
    ],
    accentBg: 'from-[#182921] to-[#235440]',
  },
  {
    id: 'tarateel-24',
    country: 'عامة',
    name: 'إذاعة تراتيل قصيرة وخاشعة',
    subtitle: 'مختارات متواصلة من التلاوات الهادئة والخاشعة لكبار القرّاء.',
    streams: ['https://qurango.net/radio/tarateel'],
    accentBg: 'from-[#2A2315] to-[#5B4720]',
  },
  {
    id: 'ruqyah-radio',
    country: 'تحصين',
    name: 'إذاعة الرقية الشرعية والأذكار',
    subtitle: 'بث مستمر لآيات الرقية الشرعية والسكينة على مدار اليوم.',
    streams: ['https://qurango.net/radio/roqiah'],
    accentBg: 'from-[#13262E] to-[#1D4A59]',
  },
];

export function QuranRadioPanel() {
  const isOnline = useOnlineStatus();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeStationId, setActiveStationId] = useState<string | null>(null);
  const [streamIdx, setStreamIdx] = useState(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);

  const activeStation = RADIO_STATIONS.find((s) => s.id === activeStationId) ?? null;

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = muted;
      audioRef.current.volume = volume;
    }
  }, [muted, volume]);

  useEffect(() => {
    if (!isOnline && (status === 'playing' || status === 'loading')) {
      audioRef.current?.pause();
      setStatus('idle');
      setErrorMsg('انقطع اتصال الإنترنت. البث الإذاعي المباشر فقط هو الذي يحتاج إلى إنترنت.');
    }
  }, [isOnline, status]);

  const startStation = (station: RadioStation, idx = 0) => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!isOnline) {
      setActiveStationId(station.id);
      setStatus('idle');
      setErrorMsg('البث الإذاعي المباشر يحتاج إلى إنترنت، بينما باقي أقسام يقين تعمل معك بدون نت.');
      return;
    }

    const url = station.streams[idx];
    if (!url) {
      setStatus('error');
      setErrorMsg('تعذّر الاتصال بالبث المباشر الآن. تأكد من اتصال الإنترنت ثم أعد المحاولة.');
      return;
    }

    setActiveStationId(station.id);
    setStreamIdx(idx);
    setStatus('loading');
    setErrorMsg(null);

    audio.pause();
    audio.src = url;
    audio.load();
    audio
      .play()
      .then(() => {
        setStatus('playing');
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        if (idx + 1 < station.streams.length) {
          startStation(station, idx + 1);
        } else {
          setStatus('error');
          setErrorMsg('تعذّر تشغيل هذا البث في الوقت الحالي، قد يكون السيرفر مزدحماً أو الاتصال مقطوعاً.');
        }
      });
  };

  const handleToggleStation = (station: RadioStation) => {
    if (activeStationId === station.id && (status === 'playing' || status === 'loading')) {
      audioRef.current?.pause();
      setStatus('idle');
      return;
    }
    startStation(station, 0);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <audio
        ref={audioRef}
        preload="none"
        onPlaying={() => setStatus('playing')}
        onWaiting={() => setStatus('loading')}
        onError={() => {
          if (activeStation && streamIdx + 1 < activeStation.streams.length) {
            startStation(activeStation, streamIdx + 1);
          } else if (activeStationId) {
            setStatus('error');
            setErrorMsg('انقطع البث المباشر مؤقتاً. يمكنك الضغط على «إعادة الاتصال».');
          }
        }}
      />

      <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
          <Radio className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
          <span>إذاعات القرآن الكريم المباشرة</span>
        </h1>
        <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
          استمع مباشرةً إلى إذاعة القرآن الكريم من القاهرة (مصر) ومن المملكة العربية السعودية على مدار الساعة.
        </p>
      </div>

      {!isOnline && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300/70 dark:border-amber-700/60 px-4 py-3.5 text-sm text-amber-950 dark:text-amber-100 flex items-start gap-3">
          <WifiOff className="w-5 h-5 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" />
          <div className="space-y-0.5">
            <p className="font-semibold">أنت الآن بدون إنترنت</p>
            <p className="text-xs sm:text-sm text-amber-900/85 dark:text-amber-200/90 leading-relaxed">
              البث الإذاعي المباشر فقط هو الذي يحتاج إلى إنترنت — باقي أقسام يقين (المصحف، التفسير، المواقيت، الأذكار، المسبحة، البطاقات والفيديوهات) تعمل معك بدون نت!
            </p>
          </div>
        </div>
      )}

      {/* Live Controller Card */}
      {activeStation && (
        <div
          className={`rounded-2xl bg-gradient-to-l ${activeStation.accentBg} text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md`}
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs text-[#E2C27A] font-medium">
              <span
                className={`w-2 h-2 rounded-full ${
                  status === 'playing' ? 'bg-emerald-300 animate-pulse' : 'bg-[#E2C27A]'
                }`}
              />
              <span>
                {status === 'playing'
                  ? 'يبث الآن مباشرة'
                  : status === 'loading'
                  ? 'جارٍ الاتصال بالبث...'
                  : status === 'error'
                  ? 'تعذّر الاتصال'
                  : 'متوقف مؤقتاً'}
              </span>
              <span>·</span>
              <span>{activeStation.country}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-semibold">{activeStation.name}</h2>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => handleToggleStation(activeStation)}
              className="w-11 h-11 rounded-full bg-white text-[#14533C] flex items-center justify-center hover:bg-[#F8F6F1] transition-colors shrink-0"
              aria-label={status === 'playing' ? 'إيقاف البث' : 'تشغيل البث'}
            >
              {status === 'playing' ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => startStation(activeStation, 0)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
              <span>إعادة الاتصال</span>
            </button>

            <div className="flex items-center gap-2 bg-white/10 rounded-lg px-2.5 py-1.5">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'إلغاء الكتم' : 'كتم الصوت'}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (v > 0) setMuted(false);
                }}
                className="w-20 accent-[#E2C27A]"
                aria-label="مستوى الصوت"
              />
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/60 dark:border-amber-700/60 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Stations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {RADIO_STATIONS.map((station) => {
          const isSelected = activeStationId === station.id;
          const isPlaying = isSelected && status === 'playing';
          return (
            <button
              key={station.id}
              type="button"
              onClick={() => handleToggleStation(station)}
              className={`text-right rounded-2xl p-6 border transition-all flex items-start justify-between gap-4 ${
                isSelected
                  ? 'bg-[#14533C]/8 dark:bg-[#1E5C46]/30 border-[#14533C] dark:border-[#66C7A3]'
                  : 'bg-white dark:bg-[#121A17] border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/45'
              }`}
            >
              <div className="space-y-2">
                <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-[#FBF6EA] dark:bg-[#1A1711] text-[#9A7B3E] dark:text-[#E2C27A] border border-[#C9B382]/35">
                  {station.country}
                </span>
                <h3 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  {station.name}
                </h3>
                <p className="text-xs sm:text-sm text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
                  {station.subtitle}
                </p>
              </div>
              <span
                className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  isPlaying
                    ? 'bg-[#14533C] text-white'
                    : 'bg-[#14533C]/12 text-[#14533C] dark:bg-[#5DC69F]/15 dark:text-[#66C7A3]'
                }`}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
        ملاحظة: البث الإذاعي المباشر هو القسم الوحيد الذي يحتاج إلى اتصال بالإنترنت، بينما تعمل بقية أقسام يقين دون نت. يتم توفير روابط احتياطية تلقائياً لضمان استمرار التشغيل.
      </p>
    </div>
  );
}
