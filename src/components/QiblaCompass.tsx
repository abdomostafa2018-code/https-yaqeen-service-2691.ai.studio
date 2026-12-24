import { useEffect, useState } from 'react';
import { Compass, MapPin, Navigation, Smartphone } from 'lucide-react';
import type { CityInfo } from '../types';
import {
  bearingToCardinalAr,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
} from '../utils/qibla';

interface QiblaCompassProps {
  selectedCity: CityInfo;
  onSelectCity?: (city: CityInfo) => void;
}

type OrientationEventWithWebkit = DeviceOrientationEvent & {
  webkitCompassHeading?: number;
};

interface OrientationConstructorWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export function QiblaCompass({ selectedCity, onSelectCity }: QiblaCompassProps) {
  const [heading, setHeading] = useState<number>(0);
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorMsg, setSensorMsg] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'error'>('idle');

  const qiblaBearing = calculateQiblaBearing(selectedCity.lat, selectedCity.lng);
  const distanceKm = calculateDistanceToKaabaKm(selectedCity.lat, selectedCity.lng);
  const cardinal = bearingToCardinalAr(qiblaBearing);

  // Relative angle from device heading to Qibla
  const relativeAngle = ((qiblaBearing - heading) % 360 + 360) % 360;
  const deviation = Math.min(relativeAngle, 360 - relativeAngle);
  const isAligned = deviation <= 6;

  useEffect(() => {
    if (!sensorActive) return;

    const handleOrientation = (e: Event) => {
      const ev = e as OrientationEventWithWebkit;
      let nextHeading: number | null = null;
      if (typeof ev.webkitCompassHeading === 'number') {
        nextHeading = ev.webkitCompassHeading;
      } else if (typeof ev.alpha === 'number') {
        nextHeading = (360 - ev.alpha) % 360;
      }
      if (nextHeading !== null && Number.isFinite(nextHeading)) {
        setHeading(Math.round(nextHeading));
      }
    };

    window.addEventListener('deviceorientationabsolute', handleOrientation, true);
    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientationabsolute', handleOrientation, true);
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [sensorActive]);

  const handleEnableSensor = async () => {
    setSensorMsg(null);
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorMsg('جهازك لا يدعم حساس البوصلة — استخدم شريط التوجيه اليدوي أدناه مع الشمال الجغرافي.');
      return;
    }

    const ctor = window.DeviceOrientationEvent as unknown as OrientationConstructorWithPermission;
    if (typeof ctor.requestPermission === 'function') {
      try {
        const res = await ctor.requestPermission();
        if (res !== 'granted') {
          setSensorMsg('لم يتم السماح بالوصول لحساس البوصلة.');
          return;
        }
      } catch {
        setSensorMsg('تعذّر تفعيل حساس البوصلة على هذا الجهاز.');
        return;
      }
    }

    setSensorActive((prev) => !prev);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation || !onSelectCity) {
      setGpsStatus('error');
      return;
    }
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const deviceTz = (() => {
          try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
          } catch {
            return undefined;
          }
        })();
        onSelectCity({
          id: 'custom-gps',
          name: 'موقعي الحالي',
          country: 'إحداثيات GPS',
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          timezoneOffset: -new Date().getTimezoneOffset() / 60,
          timezone: deviceTz,
          method: selectedCity.method,
        });
        setGpsStatus('idle');
      },
      () => setGpsStatus('error'),
      { timeout: 8000 }
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Compass Dial Card */}
      <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8 flex flex-col items-center text-center">
        <div className="w-full flex items-center justify-between gap-2 pb-4 border-b border-[#181A18]/8 dark:border-white/8 text-xs">
          <div className="inline-flex items-center gap-1.5 text-[#181A18] dark:text-[#F2EFE9] font-medium">
            <MapPin className="w-4 h-4 text-[#14533C] dark:text-[#66C7A3]" />
            <span>{selectedCity.name} — {selectedCity.country}</span>
          </div>
          {onSelectCity && (
            <button
              type="button"
              onClick={handleUseGps}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#181A18]/12 dark:border-white/12 hover:bg-[#F4F1EA] dark:hover:bg-white/5 transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{gpsStatus === 'loading' ? 'جارٍ التحديد...' : 'تحديث موقعي (GPS)'}</span>
            </button>
          )}
        </div>

        {/* Geometric SVG Compass */}
        <div className="relative my-6 w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
          {/* Top stationary device pointer */}
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-r-[8px] border-b-[12px] border-l-transparent border-r-transparent border-b-[#9A7B3E]" />

          <svg
            viewBox="0 0 300 300"
            className="w-full h-full transition-transform duration-150"
            style={{ transform: `rotate(${-heading}deg)` }}
            role="img"
            aria-label={`بوصلة القبلة نحو مكة المكرمة بزاوية ${Math.round(qiblaBearing)} درجة`}
          >
            {/* Outer Ring */}
            <circle
              cx="150"
              cy="150"
              r="140"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.16"
              strokeWidth="2"
              className="text-[#181A18] dark:text-[#EFECE6]"
            />
            <circle
              cx="150"
              cy="150"
              r="118"
              fill="none"
              stroke={isAligned ? '#14533C' : '#9A7B3E'}
              strokeOpacity={isAligned ? '0.65' : '0.35'}
              strokeWidth={isAligned ? '3' : '1.5'}
              strokeDasharray="4 6"
            />

            {/* Tick marks every 15 degrees */}
            {Array.from({ length: 24 }).map((_, i) => {
              const deg = i * 15;
              const isMajor = deg % 90 === 0;
              return (
                <line
                  key={deg}
                  x1="150"
                  y1={isMajor ? '12' : '18'}
                  x2="150"
                  y2={isMajor ? '28' : '25'}
                  stroke="currentColor"
                  strokeOpacity={isMajor ? '0.65' : '0.28'}
                  strokeWidth={isMajor ? '2.5' : '1.2'}
                  transform={`rotate(${deg} 150 150)`}
                  className="text-[#181A18] dark:text-[#EFECE6]"
                />
              );
            })}

            {/* Cardinal letters */}
            <text x="150" y="47" textAnchor="middle" fill="#B91C1C" fontSize="14" fontWeight="700">ش</text>
            <text x="256" y="155" textAnchor="middle" fill="currentColor" fillOpacity="0.65" fontSize="13" fontWeight="600" className="text-[#181A18] dark:text-[#EFECE6]">ق</text>
            <text x="150" y="264" textAnchor="middle" fill="currentColor" fillOpacity="0.65" fontSize="13" fontWeight="600" className="text-[#181A18] dark:text-[#EFECE6]">ج</text>
            <text x="44" y="155" textAnchor="middle" fill="currentColor" fillOpacity="0.65" fontSize="13" fontWeight="600" className="text-[#181A18] dark:text-[#EFECE6]">غ</text>

            {/* Qibla Pointer Needle */}
            <g transform={`rotate(${qiblaBearing} 150 150)`}>
              <line
                x1="150"
                y1="150"
                x2="150"
                y2="46"
                stroke="#14533C"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <polygon points="150,30 140,56 160,56" fill="#14533C" />
              {/* Stylized Kaaba Square Marker */}
              <rect
                x="141"
                y="62"
                width="18"
                height="18"
                rx="3"
                fill="#181A18"
                stroke="#D4B46E"
                strokeWidth="2"
              />
              <line x1="141" y1="68" x2="159" y2="68" stroke="#D4B46E" strokeWidth="1.8" />
            </g>

            {/* Center Dot */}
            <circle cx="150" cy="150" r="8" fill="#14533C" stroke="#D4B46E" strokeWidth="2.5" />
          </svg>
        </div>

        <div
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            isAligned
              ? 'bg-[#14533C] text-white'
              : 'bg-[#F8F6F1] dark:bg-[#0D1412] text-[#181A18] dark:text-[#EFECE6]'
          }`}
        >
          {isAligned
            ? 'أنت الآن مواجه للقبلة بمشيئة الله ✓'
            : `أدِر الهاتف ${Math.round(deviation)}° نحو اتجاه الكعبة`}
        </div>

        {/* Manual rotation slider (great for desktop or verifying bearing against True North) */}
        <div className="mt-5 w-full max-w-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
            <span>توجيه البوصلة يدوياً (اتجاهك الحالي)</span>
            <span className="tabular-nums font-semibold">{Math.round(heading)}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={359}
            value={heading}
            onChange={(e) => {
              setSensorActive(false);
              setHeading(Number(e.target.value));
            }}
            className="w-full accent-[#14533C]"
            aria-label="تدوير البوصلة يدوياً"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => void handleEnableSensor()}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors ${
              sensorActive
                ? 'bg-[#14533C] text-white border-[#14533C]'
                : 'border-[#181A18]/15 dark:border-white/15 hover:bg-[#F4F1EA] dark:hover:bg-white/5'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>{sensorActive ? 'إيقاف حساس البوصلة' : 'تشغيل بوصلة الهاتف التلقائية'}</span>
          </button>
        </div>

        {sensorMsg && (
          <p className="mt-2.5 text-xs text-amber-700 dark:text-amber-300">{sensorMsg}</p>
        )}
        {gpsStatus === 'error' && (
          <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
            تعذّر قراءة إحداثيات الجهاز — يمكنك اختيار مدينتك من الصفحة الرئيسية.
          </p>
        )}
      </div>

      {/* Exact Qibla Measurements & Notes */}
      <aside className="lg:col-span-5 space-y-4">
        <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#8C6C2F] dark:text-[#E2C27A]">
            <Compass className="w-4 h-4" />
            <span>حساب فلكي دقيق بدون إنترنت</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/80 dark:bg-[#12100B] p-4 border border-[#C9B382]/30">
              <div className="text-xs text-[#6B6E68] dark:text-[#A5AEA8]">زاوية القبلة من الشمال</div>
              <div className="mt-1 text-2xl font-semibold text-[#14533C] dark:text-[#66C7A3] tabular-nums">
                {qiblaBearing.toFixed(1)}°
              </div>
              <div className="text-xs text-[#8C6C2F] dark:text-[#E2C27A] mt-0.5">{cardinal}</div>
            </div>
            <div className="rounded-xl bg-white/80 dark:bg-[#12100B] p-4 border border-[#C9B382]/30">
              <div className="text-xs text-[#6B6E68] dark:text-[#A5AEA8]">المسافة إلى مكة</div>
              <div className="mt-1 text-2xl font-semibold text-[#181A18] dark:text-[#F2EFE9] tabular-nums">
                {distanceKm.toLocaleString('ar-EG')}
              </div>
              <div className="text-xs text-[#6B6E68] dark:text-[#A5AEA8] mt-0.5">كيلومتر تقريباً</div>
            </div>
          </div>

          <p className="text-xs text-[#4F4736] dark:text-[#DFD5BE] leading-relaxed">
            تُحسب الزاوية هندسياً وفق خط الطول والعرض المباشر نحو الكعبة المشرفة (21.42° شمالاً، 39.83° شرقاً).
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-2.5 text-sm text-[#4F534E] dark:text-[#B9BFBA]">
          <h3 className="font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            نصائح لدقة البوصلة
          </h3>
          <ul className="space-y-2 text-xs leading-relaxed">
            <li>• ضع الهاتف بشكل مسطّح بعيداً عن المعادن أو المغناطيس عند استخدام حساس البوصلة.</li>
            <li>• عند استخدام الحاسوب، وجّه حرف (ش) نحو الشمال الجغرافي ثم صلِّ باتجاه سهم الكعبة.</li>
            <li>• يمكنك الضغط على «تحديث موقعي (GPS)» للحصول على أدق زاوية لمكانك الحالي.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
