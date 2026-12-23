import { useEffect, useRef, useState } from 'react';
import yaqeenLogoUrl from '../assets/images/yaqeen_logo_mark_1797841386479.jpg';

interface SplashScreenProps {
  onDone: () => void;
}

export function SplashScreen({ onDone }: SplashScreenProps) {
  const [fading, setFading] = useState(false);
  const [closed, setClosed] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 3550);
    const doneTimer = window.setTimeout(() => {
      setClosed(true);
      onDoneRef.current();
    }, 4000);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (closed) return null;

  return (
    <div
      aria-label="مرحباً بك في يقين"
      className={`fixed inset-0 z-[100] pointer-events-none flex flex-col items-center justify-center px-6 text-center transition-opacity duration-[450ms] ease-out ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        backgroundColor: '#0C2B20',
        backgroundImage: 'radial-gradient(circle at 50% 38%, #185A42 0%, #0E3325 48%, #081C15 100%)',
      }}
    >
      <div className="flex flex-col items-center gap-5 max-w-md">
        <div className="p-2.5 rounded-3xl bg-white/10 ring-1 ring-[#E2C27A]/50 shadow-2xl">
          <img
            src={yaqeenLogoUrl}
            alt="شعار يقين"
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover shadow-lg"
          />
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-wide text-[#FBF6EA]">
          يقين
        </h1>

        <div className="w-16 h-px bg-[#E2C27A]/60" />

        <div className="space-y-2">
          <p className="font-quran text-2xl sm:text-3xl leading-[1.9] text-[#FBF8EE]">
            ﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#E2C27A]">
            سورة الرعد · آية ٢٨
          </p>
        </div>

        <div className="mt-4 w-32 h-1 rounded-full bg-white/12 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#E2C27A]/90"
            style={{ animation: 'yaqeenSplashFill 3.7s linear forwards' }}
          />
        </div>
      </div>
      <style>{`@keyframes yaqeenSplashFill { from { width: 0%; } to { width: 100%; } }`}</style>
    </div>
  );
}
