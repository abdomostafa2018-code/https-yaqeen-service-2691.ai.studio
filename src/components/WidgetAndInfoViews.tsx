import { useEffect, useState } from 'react';
import {
  RefreshCw,
  Download,
  Check,
  Smartphone,
  Map,
  ShieldCheck,
  FileText,
  ChevronLeft,
  Clock,
  Sparkles,
  HandHeart,
  BookOpen,
} from 'lucide-react';
import type { AppRoute } from '../types';
import { QURANIC_NAFAHAT } from '../data/adhanVoices';
import { COMPREHENSIVE_DUAS, HADITH_LIST } from '../data/hadithDuasData';
import { ADHKAR_MORNING } from '../data/adhkarData';
import { saveCardAsImage } from '../utils/saveCardImage';
import { isCapacitorNative } from '../lib/androidBridge';

export type WidgetMode = 'adhan' | 'adhkar' | 'dua' | 'hadith' | 'ayah';

interface WidgetShowcaseViewProps {
  floatingWidgetEnabled: boolean;
  onToggleFloatingWidget: () => void;
  widgetMode?: WidgetMode;
  onChangeWidgetMode?: (mode: WidgetMode) => void;
  nextPrayerLabel?: string;
  nextPrayerCountdown?: string;
}

export function WidgetShowcaseView({
  floatingWidgetEnabled,
  onToggleFloatingWidget,
  widgetMode,
  onChangeWidgetMode,
  nextPrayerLabel = 'الصلاة القادمة',
  nextPrayerCountdown = '—',
}: WidgetShowcaseViewProps) {
  const [localTab, setLocalTab] = useState<WidgetMode>(widgetMode ?? 'ayah');
  const [idx, setIdx] = useState(0);
  const [savedImg, setSavedImg] = useState(false);

  const tab = widgetMode ?? localTab;
  const selectTab = (next: WidgetMode) => {
    setLocalTab(next);
    onChangeWidgetMode?.(next);
    setIdx((i) => i + 1);
  };

  // Auto-rotate content every 12 seconds
  useEffect(() => {
    const id = setInterval(() => {
      setIdx((i) => i + 1);
    }, 12000);
    return () => clearInterval(id);
  }, []);

  const activeContent =
    tab === 'adhan'
      ? {
          badge: 'الأذان ومواقيت الصلاة',
          text: `${nextPrayerLabel}`,
          subText: `المتبقي للأذان: ${nextPrayerCountdown}`,
          source: 'يقين / Yaqeen · متابعة مواقيت الصلاة والأذان',
        }
      : tab === 'ayah'
      ? {
          badge: 'آية قرآنية',
          text: QURANIC_NAFAHAT[idx % QURANIC_NAFAHAT.length].text,
          subText: '',
          source: QURANIC_NAFAHAT[idx % QURANIC_NAFAHAT.length].source,
        }
      : tab === 'dua'
      ? {
          badge: 'دعاء مأثور',
          text: COMPREHENSIVE_DUAS[idx % COMPREHENSIVE_DUAS.length].text,
          subText: '',
          source: COMPREHENSIVE_DUAS[idx % COMPREHENSIVE_DUAS.length].source,
        }
      : tab === 'hadith'
      ? {
          badge: 'حديث نبوي',
          text: HADITH_LIST[idx % HADITH_LIST.length].text,
          subText: '',
          source: `${HADITH_LIST[idx % HADITH_LIST.length].collectionLabel} · حديث ${HADITH_LIST[idx % HADITH_LIST.length].number}`,
        }
      : {
          badge: 'ذكر اليوم',
          text: ADHKAR_MORNING[idx % ADHKAR_MORNING.length].text,
          subText: '',
          source: ADHKAR_MORNING[idx % ADHKAR_MORNING.length].source,
        };

  const widgetOptions: { id: WidgetMode; label: string; desc: string; icon: typeof Clock }[] = [
    { id: 'adhan', label: 'ويدجت الأذان والصلاة', desc: 'يعرض الصلاة القادمة والعد التنازلي', icon: Clock },
    { id: 'adhkar', label: 'ويدجت الأذكار', desc: 'أذكار الصباح والمساء متجددة تلقائياً', icon: Sparkles },
    { id: 'dua', label: 'ويدجت الأدعية', desc: 'أدعية قرآنية ونبوية مختارة', icon: HandHeart },
    { id: 'hadith', label: 'ويدجت الأحاديث', desc: 'أحاديث صحيحة من البخاري ومسلم', icon: BookOpen },
    { id: 'ayah', label: 'ويدجت الآيات', desc: 'نفحات وآيات قرآنية يومية', icon: BookOpen },
  ];

  const handleSavePreviewImage = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await saveCardAsImage({
      title: `يقين / Yaqeen · ${activeContent.badge}`,
      text: activeContent.subText ? `${activeContent.text}\n${activeContent.subText}` : activeContent.text,
      source: activeContent.source,
      filename: `yaqeen-widget-${tab}`,
    });
    if (ok) {
      setSavedImg(true);
      setTimeout(() => setSavedImg(false), 1600);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
          <Smartphone className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
          <span>ويدجت يقين للشاشة والخلفية</span>
        </h1>
        <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
          اختر نوع الويدجت (للأذان أو الأذكار أو الأدعية أو الأحاديث أو الآيات). اضغط على بطاقة الويدجت نفسها لتغيير المحتوى فوراً.
        </p>
      </div>

      {/* Home-screen Widget Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {widgetOptions.map((opt) => {
          const Icon = opt.icon;
          const active = tab === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => selectTab(opt.id)}
              className={`text-right rounded-2xl border p-3.5 transition-all space-y-1 ${
                active
                  ? 'bg-[#14533C] text-white border-[#14533C] shadow-md'
                  : 'bg-white dark:bg-[#121A17] border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/45'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#E2C27A]' : 'text-[#14533C] dark:text-[#66C7A3]'}`} />
              <p className="text-xs font-semibold">{opt.label}</p>
              <p className={`text-[10px] leading-snug ${active ? 'text-white/80' : 'text-[#6B6E68] dark:text-[#9CA5A0]'}`}>
                {opt.desc}
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleFloatingWidget}
          className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
            floatingWidgetEnabled
              ? 'bg-[#D4B46E] text-[#111A16] border-[#D4B46E]'
              : 'bg-[#14533C] text-white border-[#14533C]'
          }`}
        >
          {floatingWidgetEnabled ? 'إخفاء الويدجت العائم داخل يقين' : 'تفعيل الويدجت العائم على الشاشة'}
        </button>
        <span className="text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
          اضغط على البطاقة بالأسفل أو على الويدجت العائم لتغيير الآية أو الحديث أو الدعاء مباشرة.
        </span>
      </div>

      {/* Live Interactive Phone Home-screen Style Preview — clicking anywhere advances content! */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0A2018] via-[#123A2B] to-[#0D211B] p-6 sm:p-10 text-white shadow-xl border border-[#E2C27A]/35">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setIdx((i) => i + 1)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIdx((i) => i + 1);
            }
          }}
          className="max-w-lg mx-auto rounded-3xl bg-black/35 hover:bg-black/45 active:scale-[0.99] transition-all cursor-pointer backdrop-blur-md border border-white/20 p-6 space-y-4 select-none"
          title="اضغط لتغيير المحتوى"
        >
          <div className="flex items-center justify-between text-xs text-[#E2C27A]">
            <span className="font-semibold">يقين · {activeContent.badge}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => void handleSavePreviewImage(e)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px]"
                title="حفظ كصورة بشعار يقين"
              >
                {savedImg ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span>{savedImg ? 'تم الحفظ' : 'صورة'}</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIdx((i) => i + 1);
                }}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                title="تحديث المحتوى"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <p className={tab === 'ayah' ? 'font-quran text-2xl leading-[1.9]' : 'font-editorial text-xl sm:text-2xl leading-[1.9]'}>
            {tab === 'ayah'
              ? `﴿ ${activeContent.text} ﴾`
              : tab === 'adhan'
              ? activeContent.text
              : `« ${activeContent.text} »`}
          </p>

          {activeContent.subText && (
            <p className="text-lg font-bold text-[#E2C27A] tabular-nums">{activeContent.subText}</p>
          )}

          <div className="flex items-center justify-between gap-2 text-xs text-white/75 pt-1 border-t border-white/10">
            <span>{activeContent.source}</span>
            <span className="text-[10px] text-[#E2C27A]/90">اضغط هنا للتالي ↻</span>
          </div>
        </div>
      </section>

      {/* Honest Mobile Add-to-Home-Screen Guide (Web/PWA only — hidden inside native app) */}
      {!isCapacitorNative() && (
        <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 sm:p-6 space-y-4">
          <h2 className="text-base sm:text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
            إضافة «يقين» واختصاراته إلى الشاشة الرئيسية على الهاتف
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-4 space-y-1.5">
              <h3 className="font-semibold text-sm text-[#14533C] dark:text-[#66C7A3]">هواتف أندرويد (Chrome / Edge)</h3>
              <p className="text-xs sm:text-sm text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
                افتح قائمة المتصفح (⋮) واختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق». بعدها يظهر يقين كأيقونة على شاشتك مع اختصارات سريعة لـ <strong>الأذان والمواقيت، الأذكار، الأدعية، والأحاديث</strong> عند الضغط المطوّل على الأيقونة.
              </p>
            </div>
            <div className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-4 space-y-1.5">
              <h3 className="font-semibold text-sm text-[#14533C] dark:text-[#66C7A3]">هواتف iPhone (Safari)</h3>
              <p className="text-xs sm:text-sm text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
                اضغط زر المشاركة ثم اختر «إضافة إلى الشاشة الرئيسية» ليُفتح يقين بملء الشاشة مع الويدجت العائم القابل للتبديل بين الأذان والأذكار والأدعية والأحاديث والآيات.
              </p>
            </div>
          </div>
          <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] leading-relaxed">
            ملاحظة صريحة: إضافة ويدجت خارجي مباشر في خلفية نظام أندرويد أو iOS خارج المتصفح يتطلب تطبيقاً أصلياً مثبتاً من المتاجر الرسمية (Google Play / App Store)، ولهذا يتيح لك يقين إضافة اختصاراته للشاشة الرئيسية مع ويدجت عائم متجدد بالضغط عليه.
          </p>
        </section>
      )}
    </div>
  );
}

interface StaticInfoViewsProps {
  page: 'sitemap' | 'privacy' | 'terms';
  onNavigate: (route: AppRoute) => void;
}

export function StaticInfoViews({ page, onNavigate }: StaticInfoViewsProps) {
  if (page === 'sitemap') {
    const links: { label: string; route: AppRoute }[] = [
      { label: 'الرئيسية ومواقيت الصلاة', route: 'home' },
      { label: 'استمع للقرآن الكريم (مصر والسعودية ومحمد عبادة)', route: 'listen' },
      { label: 'تواشيح وابتهالات (طوبار والنقشبندي بدون نت)', route: 'tawasheeh' },
      { label: 'المناسبات القادمة (عد تنازلي حي)', route: 'occasions' },
      { label: 'كتب السنن النبوية (الأمهات التسع)', route: 'sunnah' },
      { label: 'المصحف الشريف والصوتيات', route: 'mushaf' },
      { label: 'تعلم القرآن الكريم (الخطط والمواضيع)', route: 'learn' },
      { label: 'الأربعين النووية', route: 'nawawi' },
      { label: 'أدوات القرآن الكريم', route: 'tools' },
      { label: 'اختبر معلوماتك في القرآن الكريم', route: 'quran-quiz' },
      { label: 'الأحاديث والأذكار والرقية وأسماء الله', route: 'hadith-adhkar' },
      { label: 'الدعاء للمتوفي والصدقة الجارية', route: 'deceased' },
      { label: 'القصص الدينية الكاملة', route: 'stories' },
      { label: 'التقويم الهجري والأئمة الأربعة', route: 'calendar' },
      { label: 'صانع البطاقات والفيديو الديني', route: 'cards' },
      { label: 'إذاعات القرآن الكريم المباشرة', route: 'radio' },
      { label: 'المسبحة الإلكترونية', route: 'tasbih' },
      { label: 'مسابقة رمضان المتواصلة', route: 'ramadan-quiz' },
      { label: 'تحدي الختمة القرآنية', route: 'khatmah' },
      { label: 'مساجد قريبة منك', route: 'mosques' },
      { label: 'اسأل يقين', route: 'ask-ai' },
      { label: 'تعليم الصلاة والقبلة والأذان', route: 'prayer-guide' },
      { label: 'عاداتي والزكاة ويوم الجمعة', route: 'habits' },
      { label: 'ويدجت يقين للشاشة', route: 'widget' },
      { label: 'الإعدادات والتنبيهات', route: 'settings' },
    ];
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
            <Map className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
            <span>خريطة الموقع</span>
          </h1>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {links.map((l) => (
            <button
              key={l.route}
              type="button"
              onClick={() => onNavigate(l.route)}
              className="text-right rounded-xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 hover:border-[#14533C]/45 px-4 py-3.5 flex items-center justify-between gap-2 transition-colors"
            >
              <span className="text-sm font-medium text-[#181A18] dark:text-[#F2EFE9]">{l.label}</span>
              <ChevronLeft className="w-4 h-4 text-[#8E928C] shrink-0" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'privacy') {
    return (
      <div className="space-y-5 animate-fade-in max-w-3xl">
        <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
            <span>سياسة الخصوصية</span>
          </h1>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-4 text-sm text-[#4F534E] dark:text-[#C5CBC6] leading-8">
          <p>يحترم موقع «يقين / Yaqeen» خصوصيتك بالكامل. يتم حفظ تفضيلاتك المحلية — مثل المدينة، سجل الصلوات، المسبحة، المحادثات، وبطاقات الصدقة الجارية والصور التي تختارها — على جهازك فقط داخل مساحة التخزين المحلية للمتصفح.</p>
          <p>لا نبيع بياناتك ولا نشاركها مع أي طرف ثالث ولا نعرض إعلانات تجارية مدفوعة.</p>
          <p>عند استخدام خدمة الموقع الجغرافي (GPS) لتحديد القبلة أو مواقيت الصلاة أو المساجد القريبة، يُستخدم الموقع مباشرةً فقط لإجراء الحساب ولا يتم تخزينه على خوادم إعلانية.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in max-w-3xl">
      <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
          <FileText className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
          <span>الشروط والأحكام</span>
        </h1>
      </div>
      <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-4 text-sm text-[#4F534E] dark:text-[#C5CBC6] leading-8">
        <p>جميع أقسام موقع «يقين / Yaqeen» متاحة مجاناً لوجه الله تعالى للعلم والعبادة والتذكير بالخير.</p>
        <p>نحرص على تحرّي الدقة في الآيات القرآنية والأحاديث النبوية ومواقيت الصلاة الفلكية، ومع ذلك في الفتاوى الشخصية الدقيقة أو الحالات الخاصة يُرجى دائماً مراجعة دور الإفتاء المعتمدة وأهل العلم الثقات.</p>
        <p>يُمنع استخدام الموقع أو أدوات التصميم فيه لأي غرض مخالف للشرع أو يسيء للغير.</p>
      </div>
    </div>
  );
}
