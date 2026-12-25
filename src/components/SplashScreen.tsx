import { useEffect, useRef, useState } from 'react';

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
      className={`yaqeen-splash fixed inset-0 z-[100] pointer-events-none flex flex-col items-center justify-center px-6 text-center transition-opacity duration-[450ms] ease-out ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        backgroundColor: '#F7F5EF',
      }}
    >
      <div className="flex flex-col items-center gap-4 max-w-md w-full">
        <div className="relative inline-flex items-center justify-center w-44 h-32 sm:w-52 sm:h-36 overflow-hidden shrink-0">
          <img
            src="/assets/aistudio/1798094135503_624735d2.png"
            alt="شعار يقين"
            className="w-44 h-44 sm:w-52 sm:h-52 object-contain scale-[2.2] translate-y-[4%] pointer-events-none select-none"
          />
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <h1 className="font-editorial text-5xl sm:text-6xl font-bold leading-none text-[#14533C]">
            يقين
          </h1>
          <p
            dir="ltr"
            className="text-sm sm:text-base font-medium tracking-[0.38em] text-[#9A7B3E] pl-[0.38em]"
          >
            YAQEEN
          </p>
          <p className="text-sm sm:text-base font-medium text-[#9A7B3E] mt-1">
            رفيقك اليومي في الصلاة والعادات الصالحة
          </p>
        </div>

        <div className="w-16 h-px bg-[#C9A45B]/60 my-1" />

        <div className="space-y-2">
          <p className="font-quran text-2xl sm:text-3xl leading-[1.9] text-[#14533C]">
            ﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#9A7B3E]">
            سورة الرعد · آية ٢٨
          </p>
        </div>

        <div className="mt-3 w-32 h-1 rounded-full bg-[#14533C]/12 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#C9A45B]"
            style={{ animation: 'yaqeenSplashFill 3.7s linear forwards' }}
          />
        </div>
      </div>
      <style>{`@keyframes yaqeenSplashFill { from { width: 0%; } to { width: 100%; } }`}</style>
    </div>
  );
}
