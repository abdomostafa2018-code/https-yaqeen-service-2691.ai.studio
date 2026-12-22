import { useState } from 'react';
import { RefreshCw, Copy, Check, Smartphone, Map, ShieldCheck, FileText, ChevronLeft } from 'lucide-react';
import type { AppRoute } from '../types';
import { QURANIC_NAFAHAT } from '../data/adhanVoices';
import { COMPREHENSIVE_DUAS } from '../data/hadithDuasData';
import { ADHKAR_MORNING } from '../data/adhkarData';

interface WidgetShowcaseViewProps {
  floatingWidgetEnabled: boolean;
  onToggleFloatingWidget: () => void;
}

export function WidgetShowcaseView({
  floatingWidgetEnabled,
  onToggleFloatingWidget,
}: WidgetShowcaseViewProps) {
  const [tab, setTab] = useState<'ayah' | 'dua' | 'dhikr'>('ayah');
  const [idx, setIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const activeContent =
    tab === 'ayah'
      ? {
          badge: 'آية قرآنية',
          text: QURANIC_NAFAHAT[idx % QURANIC_NAFAHAT.length].text,
          source: QURANIC_NAFAHAT[idx % QURANIC_NAFAHAT.length].source,
        }
      : tab === 'dua'
      ? {
          badge: 'دعاء مأثور',
          text: COMPREHENSIVE_DUAS[idx % COMPREHENSIVE_DUAS.length].text,
          source: COMPREHENSIVE_DUAS[idx % COMPREHENSIVE_DUAS.length].source,
        }
      : {
          badge: 'ذكر اليوم',
          text: ADHKAR_MORNING[idx % ADHKAR_MORNING.length].text,
          source: ADHKAR_MORNING[idx % ADHKAR_MORNING.length].source,
        };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-[#181A18]/10 dark:border-white/10">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[#D4B46E] text-[#111A16] mb-2">
          NEW جديد
        </span>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9] inline-flex items-center gap-2.5">
          <Smartphone className="w-6 h-6 text-[#14533C] dark:text-[#66C7A3]" />
          <span>ويدجت يقين للشاشة والخلفية</span>
        </h1>
        <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
          بطاقة مصغرة تعرض آيات وأدعية وأذكاراً متجددة على شاشتك، مع إمكانية تفعيل الويدجت العائم داخل يقين أو تثبيت التطبيق على شاشة هاتفك.
        </p>
      </div>

      {/* Category Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {([
          { id: 'ayah', label: 'آيات قرآنية' },
          { id: 'dua', label: 'أدعية مأثورة' },
          { id: 'dhikr', label: 'أذكار اليوم' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setIdx(0);
            }}
            className={`px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium ${
              tab === t.id
                ? 'bg-[#14533C] text-white border-[#14533C]'
                : 'bg-white dark:bg-[#121A17] border-[#181A18]/12 dark:border-white/12'
            }`}
          >
            {t.label}
          </button>
        ))}

        <button
          type="button"
          onClick={onToggleFloatingWidget}
          className={`mr-auto px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
            floatingWidgetEnabled
              ? 'bg-[#D4B46E] text-[#111A16] border-[#D4B46E]'
              : 'bg-white dark:bg-[#121A17] border-[#14533C]/40 text-[#14533C] dark:text-[#66C7A3]'
          }`}
        >
          {floatingWidgetEnabled ? 'إخفاء الويدجت العائم داخل يقين' : 'تثبيت ويدجت مصغّر عائم داخل يقين'}
        </button>
      </div>

      {/* Live Phone Home-screen Style Preview */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0A2018] via-[#123A2B] to-[#0D211B] p-6 sm:p-10 text-white shadow-xl border border-[#E2C27A]/35">
        <div className="max-w-lg mx-auto rounded-3xl bg-black/35 backdrop-blur-md border border-white/20 p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#E2C27A]">
            <span className="font-semibold">يقين · {activeContent.badge}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`${activeContent.text}\n(${activeContent.source})`).catch(() => undefined);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                title="نسخ"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setIdx((i) => i + 1)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                title="تحديث المحتوى"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <p className={tab === 'ayah' ? 'font-quran text-2xl leading-[1.9]' : 'font-editorial text-xl leading-[1.9]'}>
            {tab === 'ayah' ? `﴿ ${activeContent.text} ﴾` : `« ${activeContent.text} »`}
          </p>
          <p className="text-xs text-white/75">{activeContent.source}</p>
        </div>
      </section>

      {/* Honest Mobile Installation Guide */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 space-y-2">
          <h2 className="font-semibold text-[#181A18] dark:text-[#F2EFE9]">تثبيت على شاشة هاتف أندرويد</h2>
          <p className="text-sm text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
            افتح قائمة المتصفح (⋮) واختر «إضافة إلى الشاشة الرئيسية» ليظهر يقين كأيقونة واختصارات سريعة للمصحف والأذكار والمسبحة والراديو.
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5 space-y-2">
          <h2 className="font-semibold text-[#181A18] dark:text-[#F2EFE9]">تثبيت على شاشة iPhone</h2>
          <p className="text-sm text-[#5E625D] dark:text-[#A5AEA8] leading-relaxed">
            اضغط زر المشاركة في Safari ثم اختر «إضافة إلى الشاشة الرئيسية» لفتح يقين مباشرة بملء الشاشة. ملاحظة: الويدجت الحقيقي في خلفية النظام الخارجي يتطلب تطبيقاً أصلياً على المتاجر، ولهذا أتحنا لك أيضاً ويدجت مصغّراً عائماً داخل التطبيق.
          </p>
        </div>
      </section>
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
          <p>يحترم موقع «يقين» خصوصيتك بالكامل. يتم حفظ تفضيلاتك المحلية — مثل المدينة، سجل الصلوات، المسبحة، المحادثات، وبطاقات الصدقة الجارية والصور التي تختارها — على جهازك فقط داخل مساحة التخزين المحلية للمتصفح.</p>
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
        <p>جميع أقسام موقع «يقين» متاحة مجاناً لوجه الله تعالى للعلم والعبادة والتذكير بالخير.</p>
        <p>نحرص على تحرّي الدقة في الآيات القرآنية والأحاديث النبوية ومواقيت الصلاة الفلكية، ومع ذلك في الفتاوى الشخصية الدقيقة أو الحالات الخاصة يُرجى دائماً مراجعة دور الإفتاء المعتمدة وأهل العلم الثقات.</p>
        <p>يُمنع استخدام الموقع أو أدوات التصميم فيه لأي غرض مخالف للشرع أو يسيء للغير.</p>
      </div>
    </div>
  );
}
