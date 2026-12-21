import { useEffect, useRef, useState } from 'react';
import { X, Play, Pause, RotateCcw, Volume2, CloudRain, Wind, Waves } from 'lucide-react';
import {
  playGentleChime,
  setAmbientChannelVolume,
  stopAllAmbientChannels,
  type AmbientChannel,
} from '../utils/sound';
import { toArabicIndic } from '../data/quranData';

interface SerenitySanctuaryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface DhikrCadence {
  id: string;
  label: string;
  inhale: string;
  hold: string;
  exhale: string;
  inhaleSec: number;
  holdSec: number;
  exhaleSec: number;
}

const DHIKR_CADENCES: DhikrCadence[] = [
  {
    id: 'baqiyat',
    label: 'الباقيات الصالحات',
    inhale: 'سُبْحَانَ اللَّهِ',
    hold: 'الْحَمْدُ لِلَّهِ',
    exhale: 'لَا إِلَهَ إِلَّا اللَّهُ',
    inhaleSec: 4,
    holdSec: 4,
    exhaleSec: 6,
  },
  {
    id: 'istighfar',
    label: 'استغفار وسكينة',
    inhale: 'أَسْتَغْفِرُ اللَّهَ',
    hold: 'الْعَظِيمَ',
    exhale: 'وَأَتُوبُ إِلَيْهِ',
    inhaleSec: 4,
    holdSec: 3,
    exhaleSec: 5,
  },
  {
    id: 'hawqala',
    label: 'توكل وتسليم',
    inhale: 'لَا حَوْلَ',
    hold: 'وَلَا قُوَّةَ',
    exhale: 'إِلَّا بِاللَّهِ',
    inhaleSec: 4,
    holdSec: 3,
    exhaleSec: 5,
  },
];

const DURATIONS_MIN = [2, 5, 10];

export function SerenitySanctuaryModal({ isOpen, onClose }: SerenitySanctuaryModalProps) {
  const [cadenceId, setCadenceId] = useState(DHIKR_CADENCES[0].id);
  const [durationMin, setDurationMin] = useState(5);
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);

  const [volumes, setVolumes] = useState<Record<AmbientChannel, number>>({
    rain: 0,
    breeze: 0,
    waves: 0,
  });

  const lastTickRef = useRef<number>(0);

  const cadence = DHIKR_CADENCES.find((c) => c.id === cadenceId) ?? DHIKR_CADENCES[0];
  const cycleSec = cadence.inhaleSec + cadence.holdSec + cadence.exhaleSec;
  const totalSec = durationMin * 60;

  // Compute current breathing phase smoothly
  const cyclePos = elapsedSec % cycleSec;
  let phaseLabel: 'شهيق هادئ' | 'ثبات وسكون' | 'زفير مطمئن' = 'شهيق هادئ';
  let activeDhikr = cadence.inhale;
  let ringScale = 1;

  if (cyclePos < cadence.inhaleSec) {
    phaseLabel = 'شهيق هادئ';
    activeDhikr = cadence.inhale;
    const p = cyclePos / cadence.inhaleSec;
    ringScale = 0.86 + p * 0.28;
  } else if (cyclePos < cadence.inhaleSec + cadence.holdSec) {
    phaseLabel = 'ثبات وسكون';
    activeDhikr = cadence.hold;
    ringScale = 1.14;
  } else {
    phaseLabel = 'زفير مطمئن';
    activeDhikr = cadence.exhale;
    const p = (cyclePos - cadence.inhaleSec - cadence.holdSec) / cadence.exhaleSec;
    ringScale = 1.14 - p * 0.28;
  }

  const completedCycles = Math.floor(elapsedSec / cycleSec);
  const remainingSec = Math.max(0, Math.ceil(totalSec - elapsedSec));
  const remMin = Math.floor(remainingSec / 60);
  const remSec = remainingSec % 60;

  // Stop ambient sounds when modal closes or unmounts
  useEffect(() => {
    if (!isOpen) {
      setRunning(false);
      stopAllAmbientChannels();
      setVolumes({ rain: 0, breeze: 0, waves: 0 });
    }
    return () => {
      stopAllAmbientChannels();
    };
  }, [isOpen]);

  // Smooth session timer
  useEffect(() => {
    if (!isOpen || !running) return;
    lastTickRef.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;
      setElapsedSec((prev) => {
        const next = prev + dt;
        if (next >= totalSec) {
          setRunning(false);
          setFinished(true);
          playGentleChime();
          return totalSec;
        }
        return next;
      });
    }, 60);
    return () => window.clearInterval(id);
  }, [isOpen, running, totalSec]);

  const handleVolume = (ch: AmbientChannel, val: number) => {
    setVolumes((prev) => ({ ...prev, [ch]: val }));
    setAmbientChannelVolume(ch, val);
  };

  const handleReset = () => {
    setRunning(false);
    setFinished(false);
    setElapsedSec(0);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07120F]/97 text-[#F4F1E9] flex flex-col justify-between overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="غرفة السكينة والذكر"
    >
      {/* Top Bar */}
      <div className="max-w-5xl w-full mx-auto px-5 py-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#E2C27A] font-medium">جلسة خشوع وطمأنينة</p>
          <h2 className="text-xl sm:text-2xl font-semibold">غرفة السكينة والذكر</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
          aria-label="إغلاق غرفة السكينة"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Center Breathing Dhikr Ring */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-6 text-center space-y-8">
        {/* Cadence Selector */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {DHIKR_CADENCES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCadenceId(c.id);
                setElapsedSec(0);
                setFinished(false);
              }}
              className={`text-xs px-3.5 py-1.5 rounded-lg border transition-colors ${
                cadenceId === c.id
                  ? 'bg-[#D4B46E] text-[#111A16] border-[#D4B46E] font-semibold'
                  : 'border-white/15 bg-white/5 text-[#DCE3DF] hover:bg-white/10'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Breathing Geometric Ring */}
        <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
          <div
            className="absolute inset-0 rounded-full border border-[#E2C27A]/25 transition-transform duration-150 ease-linear"
            style={{ transform: `scale(${(ringScale * 1.04).toFixed(3)})` }}
          />
          <div
            className="w-52 h-52 sm:w-64 sm:h-64 rounded-full bg-[#103326] bg-gradient-to-br from-[#14533C]/70 to-[#0C2B20]/90 border border-[#E2C27A]/55 shadow-2xl flex flex-col items-center justify-center p-6 transition-transform duration-150 ease-linear"
            style={{ transform: `scale(${ringScale.toFixed(3)})` }}
          >
            <span className="text-xs text-[#E2C27A] mb-2">
              {finished ? 'اكتملت الجلسة بحمد الله' : running ? phaseLabel : 'اضغط ابدأ للسكينة'}
            </span>
            <p className="font-quran text-2xl sm:text-3xl leading-relaxed text-[#FBF9F4]">
              {finished ? 'تَقَبَّلَ اللَّهُ ذِكْرَكَ' : activeDhikr}
            </p>
          </div>
        </div>

        {/* Timer & Controls */}
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-6 text-sm text-[#CFD8D3] tabular-nums">
            <span className="text-2xl font-semibold text-white">
              {String(remMin).padStart(2, '0')}:{String(remSec).padStart(2, '0')}
            </span>
            <span aria-hidden="true" className="opacity-40">
              ·
            </span>
            <span>دورات الذكر: {toArabicIndic(completedCycles)}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {DURATIONS_MIN.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setDurationMin(m);
                  setElapsedSec(0);
                  setFinished(false);
                }}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                  durationMin === m
                    ? 'border-[#66C7A3] text-[#66C7A3] bg-[#66C7A3]/10'
                    : 'border-white/15 text-white/75 hover:bg-white/5'
                }`}
              >
                {toArabicIndic(m)} دقائق
              </button>
            ))}
          </div>

          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                if (finished) {
                  setElapsedSec(0);
                  setFinished(false);
                }
                setRunning((v) => !v);
              }}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#D4B46E] text-[#111A16] font-semibold text-sm hover:bg-[#e1c584] transition-colors"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{running ? 'إيقاف مؤقت' : finished ? 'جلسة جديدة' : 'ابدأ الجلسة'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="w-11 h-11 rounded-xl border border-white/20 hover:bg-white/10 flex items-center justify-center transition-colors"
              aria-label="إعادة ضبط الجلسة"
              title="إعادة ضبط"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Offline Ambient Sound Mixer */}
      <div className="border-t border-white/10 bg-[#0A1814]/95">
        <div className="max-w-4xl mx-auto px-5 py-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-[#CFD8D3]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#E2C27A]">
              <Volume2 className="w-3.5 h-3.5" />
              <span>أصوات الطبيعة الهادئة (تعمل بدون إنترنت — اخلط كما تحب)</span>
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {([
              { id: 'rain', label: 'مطر هادئ', icon: CloudRain },
              { id: 'breeze', label: 'نسيم الفجر', icon: Wind },
              { id: 'waves', label: 'أمواج ساكنة', icon: Waves },
            ] as { id: AmbientChannel; label: string; icon: typeof CloudRain }[]).map((ch) => {
              const Icon = ch.icon;
              return (
                <div key={ch.id} className="flex items-center gap-2.5 text-xs">
                  <Icon className="w-4 h-4 text-[#66C7A3] shrink-0" />
                  <span className="w-20 shrink-0">{ch.label}</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={volumes[ch.id]}
                    onChange={(e) => handleVolume(ch.id, Number(e.target.value))}
                    className="flex-1 accent-[#D4B46E]"
                    aria-label={`مستوى صوت ${ch.label}`}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
