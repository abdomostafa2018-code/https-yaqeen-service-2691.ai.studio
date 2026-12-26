import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { isCapacitorNative } from '../lib/androidBridge';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Hide when running inside Capacitor native app or as an already-installed PWA
  if (isCapacitorNative() || isInstalled) return null;

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg border border-[#14533C]/35 dark:border-[#66C7A3]/40 bg-[#14533C]/8 dark:bg-[#14533C]/20 text-[#14533C] dark:text-[#66C7A3] text-xs font-medium hover:bg-[#14533C] hover:text-white transition-colors whitespace-nowrap shrink-0"
        aria-label="تثبيت تطبيق يقين / Yaqeen"
        title="تثبيت يقين / Yaqeen كتطبيق يعمل بدون إنترنت"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden md:inline">تثبيت التطبيق</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/15 p-6 shadow-2xl space-y-4 text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-[#14533C]/12 dark:bg-[#34A87E]/20 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    تثبيت «يقين / Yaqeen» كتطبيق
                  </h3>
                  <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">
                    يشتغل على موبايلك وكمبيوترك حتى بدون نت
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-8 h-8 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-xs leading-relaxed text-[#3F433E] dark:text-[#D4DAD4] space-y-2 list-decimal list-inside bg-[#F8F6F1] dark:bg-[#0D1412] rounded-xl p-3.5">
                <li>اضغط على زر <strong>المشاركة (Share)</strong> أسفل متصفح Safari.</li>
                <li>انزل واختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.</li>
                <li>اضغط <strong>إضافة</strong> وسيظهر «يقين» كأيقونة تطبيق مستقلة!</li>
              </ol>
            ) : (
              <ol className="text-xs leading-relaxed text-[#3F433E] dark:text-[#D4DAD4] space-y-2 list-decimal list-inside bg-[#F8F6F1] dark:bg-[#0D1412] rounded-xl p-3.5">
                <li>من قائمة المتصفح (النقاط الثلاث أعلى الشاشة)، اختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
                <li>افتح المصحف مرة واحدة ليُحفظ كاملاً على جهازك (١١٤ سورة).</li>
                <li>بعدها سيفتح معاك «يقين» والبطاقات والأذكار والمواقيت والمصحف حتى دون إنترنت.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] transition-colors"
            >
              فهمت، شكراً
            </button>
          </div>
        </div>
      )}
    </>
  );
}
