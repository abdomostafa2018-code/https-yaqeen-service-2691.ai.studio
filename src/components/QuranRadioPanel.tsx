import { Radio, Play, Pause, Volume2, VolumeX, RefreshCw, AlertCircle, WifiOff, Loader2 } from 'lucide-react';
import type { RadioStation } from '../types';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const RADIO_STATIONS: RadioStation[] = [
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
    streams: [
      'https://qurango.net/radio/roqiah',
      'https://backup.qurango.net/radio/roqiah',
    ],
    accentBg: 'from-[#13262E] to-[#1D4A59]',
  },
  {
    id: 'tafsir-radio',
    country: 'تدبر',
    name: 'إذاعة التفسير وعلوم القرآن',
    subtitle: 'دروس وتفسير ميسّر لآيات القرآن الكريم على مدار اليوم.',
    streams: [
      'https://qurango.net/radio/tafseer',
      'https://backup.qurango.net/radio/tafseer',
    ],
    accentBg: 'from-[#1F2418] to-[#3B4B28]',
  },
  {
    id: 'adhkar-morning-radio',
    country: 'أذكار الصباح',
    name: 'إذاعة أذكار الصباح',
    subtitle: 'بث مباشر وهادئ لأذكار الصباح الصحيحة والأدعية المأثورة.',
    streams: [
      'https://qurango.net/radio/athkar_sabah',
      'https://backup.qurango.net/radio/athkar_sabah',
    ],
    accentBg: 'from-[#1C1A29] to-[#3B355C]',
  },
  {
    id: 'adhkar-evening-radio',
    country: 'أذكار المساء',
    name: 'إذاعة أذكار المساء',
    subtitle: 'بث مباشر ومطمئن لأذكار المساء الصحيحة والسكينة.',
    streams: [
      'https://qurango.net/radio/athkar_masa',
      'https://backup.qurango.net/radio/athkar_masa',
    ],
    accentBg: 'from-[#121E29] to-[#264259]',
  },
  {
    id: 'eid-takbeerat-radio',
    country: 'تكبيرات',
    name: 'إذاعة تكبيرات العيد والتهليل',
    subtitle: 'بث متواصل لتكبيرات العيد وأجواء الفرح الإيمانية.',
    streams: [
      'https://backup.qurango.net/radio/eid',
      'https://qurango.net/radio/eid',
    ],
    accentBg: 'from-[#232011] to-[#56481D]',
  },
];

interface QuranRadioPanelProps {
  activeStation: RadioStation | null;
  status: 'idle' | 'loading' | 'playing' | 'error';
  errorMsg: string | null;
  volume: number;
  muted: boolean;
  onToggleStation: (station: RadioStation) => void;
  onRetryStation: (station: RadioStation) => void;
  onSetVolume: (v: number) => void;
  onToggleMute: () => void;
}

export function QuranRadioPanel({
  activeStation,
  status,
  errorMsg,
  volume,
  muted,
  onToggleStation,
  onRetryStation,
  onSetVolume,
  onToggleMute,
}: QuranRadioPanelProps) {
  const isOnline = useOnlineStatus();

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
          <Radio className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
          <span>إذاعات القرآن الكريم المباشرة</span>
        </h1>
        <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
          يستمر البث في الخلفية حتى أثناء التمرير لأسفل أو العودة للأقسام الأخرى داخل يقين.
        </p>
      </div>

      {!isOnline && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300/70 dark:border-amber-700/60 px-4 py-3.5 text-sm text-amber-950 dark:text-amber-100 flex items-start gap-3">
          <WifiOff className="w-5 h-5 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" />
          <div className="space-y-0.5">
            <p className="font-semibold">أنت الآن بدون إنترنت</p>
            <p className="text-xs sm:text-sm text-amber-900/85 dark:text-amber-200/90 leading-relaxed">
              البث الإذاعي المباشر فقط هو الذي يحتاج إلى إنترنت — باقي أقسام يقين (المصحف، التفسير، المواقيت، الأذكار، المسبحة، البطاقات والفيديوهات) تعمل معك بدون نت.
            </p>
          </div>
        </div>
      )}

      {/* Live Sticky Controller Card so it follows you while scrolling down to Ruqyah or other stations */}
      {activeStation && (
        <div
          className={`sticky top-[74px] z-20 rounded-2xl bg-gradient-to-l ${activeStation.accentBg} text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg border border-white/10 backdrop-blur-md`}
        >
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-2 text-xs text-[#E2C27A] font-medium">
              {status === 'loading' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E2C27A]" />
              ) : (
                <span
                  className={`w-2 h-2 rounded-full ${
                    status === 'playing' ? 'bg-emerald-300 animate-pulse' : 'bg-[#E2C27A]'
                  }`}
                />
              )}
              <span>
                {status === 'playing'
                  ? 'يبث الآن مباشرة'
                  : status === 'loading'
                  ? 'جاري التحميل والاتصال بالبث...'
                  : status === 'error'
                  ? 'تعذّر الاتصال'
                  : 'متوقف مؤقتاً'}
              </span>
              <span>·</span>
              <span>{activeStation.country}</span>
            </div>
            <h2 className="text-base sm:text-lg font-semibold truncate">{activeStation.name}</h2>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => onToggleStation(activeStation)}
              className="w-11 h-11 rounded-full bg-white text-[#14533C] flex items-center justify-center hover:bg-[#F8F6F1] transition-colors shrink-0"
              aria-label={status === 'playing' || status === 'loading' ? 'إيقاف البث' : 'تشغيل البث'}
            >
              {status === 'loading' ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : status === 'playing' ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onRetryStation(activeStation)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
              <span>إعادة الاتصال</span>
            </button>

            <div className="flex items-center gap-2 bg-white/10 rounded-lg px-2.5 py-1.5">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'إلغاء الكتم' : 'كتم الصوت'}
              >
                {muted || volume <= 0.01 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => onSetVolume(Number(e.target.value))}
                className="w-24 accent-[#E2C27A] cursor-pointer"
                aria-label="مستوى صوت الراديو"
              />
              <span className="text-[11px] tabular-nums w-8 text-left">
                {Math.round((muted ? 0 : volume) * 100)}%
              </span>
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
          const isSelected = activeStation?.id === station.id;
          const isPlaying = isSelected && status === 'playing';
          const isLoading = isSelected && status === 'loading';
          return (
            <button
              key={station.id}
              type="button"
              onClick={() => onToggleStation(station)}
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
                {isLoading && (
                  <p className="text-xs font-medium text-[#14533C] dark:text-[#66C7A3] inline-flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>جاري التحميل...</span>
                  </p>
                )}
              </div>
              <span
                className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  isPlaying || isLoading
                    ? 'bg-[#14533C] text-white'
                    : 'bg-[#14533C]/12 text-[#14533C] dark:bg-[#5DC69F]/15 dark:text-[#66C7A3]'
                }`}
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
        ملاحظة: يظل الراديو يعمل في الخلفية عند الرجوع أو التنقل بين صفحات يقين، ويظهر شريط التحكم أسفل الشاشة للتحكم في الصوت والإيقاف في أي وقت.
      </p>
    </div>
  );
}
