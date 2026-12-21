import { useEffect, useRef, useState } from 'react';
import { ChevronRight, ChevronLeft, Copy, Check, Play, Pause, Volume2, AlertCircle } from 'lucide-react';
import type { CityInfo, PrayerGuideSubTab } from '../types';
import {
  ADHAN_LINES,
  FIVE_PRAYERS_SCHEDULE,
  FORBIDDEN_EXCEPTIONS,
  FORBIDDEN_TIMES,
  GHUSL_DATA,
  IQAMAH_LINES,
  KHUFF_WIPING_DATA,
  MASJID_ETIQUETTE,
  MISSED_PRAYERS_GUIDE,
  POST_ADHAN_DUA,
  PRAYER_CLASSIFICATIONS,
  PRAYER_STEPS,
  QURAN_SAJDAH_POSITIONS,
  RAWATIB_TABLE,
  SPECIAL_PRAYERS,
  SUJUD_SAHW_SCENARIOS,
  SUJUD_TILAWAH_SHUKR,
  TAYAMMUM_DATA,
  WUDU_NULLIFIERS,
  WUDU_STEPS,
} from '../data/prayerGuideData';
import { PrayerPostureSVG } from './PrayerPostureSVG';
import { QiblaCompass } from './QiblaCompass';
import { UmrahGuidePanel } from './UmrahGuidePanel';

interface PrayerGuideViewProps {
  selectedCity: CityInfo;
  onSelectCity: (city: CityInfo) => void;
  initialTab?: PrayerGuideSubTab;
}

const TABS: { id: PrayerGuideSubTab; label: string }[] = [
  { id: 'steps', label: 'صفة الصلاة خطوة بخطوة' },
  { id: 'schedule', label: 'الصلوات الخمس وأوقات النهي' },
  { id: 'pillars', label: 'الأركان والواجبات' },
  { id: 'purification', label: 'الوضوء والتيمم والغسل والمسح' },
  { id: 'adhan', label: 'الأذان والإقامة' },
  { id: 'sujud', label: 'سجود السهو والتلاوة والشكر' },
  { id: 'special', label: 'الصلوات الخاصة (المسافر والمريض...)' },
  { id: 'umrah', label: 'العمرة والطواف التفاعلي' },
  { id: 'qibla', label: 'اتجاه القبلة' },
  { id: 'missed', label: 'قضاء الفوائت' },
];

export function PrayerGuideView({
  selectedCity,
  onSelectCity,
  initialTab,
}: PrayerGuideViewProps) {
  const [activeTab, setActiveTab] = useState<PrayerGuideSubTab>(initialTab ?? 'steps');
  const [stepIdx, setStepIdx] = useState(0);
  const [purificationTab, setPurificationTab] = useState<'wudu' | 'tayammum' | 'ghusl' | 'khuff'>('wudu');
  const [specialId, setSpecialId] = useState<string>(SPECIAL_PRAYERS[0].id);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeAdhanId, setActiveAdhanId] = useState<string | null>(null);
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [adhanError, setAdhanError] = useState<string | null>(null);
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);

  const ADHAN_TRACKS = [
    {
      id: 'makkah',
      title: 'أذان الحرم المكي الشريف',
      subtitle: 'الشيخ علي أحمد ملا — نداء خاشع من مكة المكرمة',
      url: 'https://www.islamcan.com/audio/adhan/azan1.mp3',
    },
    {
      id: 'madinah',
      title: 'أذان المسجد النبوي الشريف',
      subtitle: 'نداء مهيب من المدينة المنورة',
      url: 'https://www.islamcan.com/audio/adhan/azan2.mp3',
    },
    {
      id: 'egypt',
      title: 'أذان القاهرة العريق',
      subtitle: 'التلاوة المصرية الأصيلة للأذان',
      url: 'https://www.islamcan.com/audio/adhan/azan5.mp3',
    },
    {
      id: 'fajr-alafasy',
      title: 'أذان الفجر — الشيخ مشاري العفاسي',
      subtitle: 'يتضمن «الصلاة خيرٌ من النوم»',
      url: 'https://www.islamcan.com/audio/adhan/azan19.mp3',
    },
  ];

  const handleToggleAdhan = (id: string, url: string) => {
    const audio = adhanAudioRef.current;
    if (!audio) return;
    if (activeAdhanId === id && adhanPlaying) {
      audio.pause();
      setAdhanPlaying(false);
      return;
    }
    setAdhanError(null);
    setActiveAdhanId(id);
    audio.pause();
    audio.src = url;
    audio.load();
    audio
      .play()
      .then(() => setAdhanPlaying(true))
      .catch(() => {
        setAdhanPlaying(false);
        setAdhanError('تعذّر تشغيل صوت الأذان الآن — تأكد من الاتصال بالإنترنت ثم أعد المحاولة.');
      });
  };

  useEffect(() => {
    return () => {
      if (adhanAudioRef.current) {
        adhanAudioRef.current.pause();
        adhanAudioRef.current.src = '';
      }
    };
  }, []);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const currentStep = PRAYER_STEPS[stepIdx];
  const currentSpecial = SPECIAL_PRAYERS.find((p) => p.id === specialId) ?? SPECIAL_PRAYERS[0];

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Title */}
      <div className="pb-5 border-b border-[#181A18]/10 dark:border-white/10">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
          تعليم الصلاة والطهارة الشامل
        </h1>
        <p className="mt-1.5 text-sm text-[#5E625D] dark:text-[#A5AEA8]">
          دليل مصوّر متكامل يشمل الوضوء، التيمم، الغسل، المسح على الخفين، صفة الصلاة، الصلوات الخمس وأوقات النهي، المسافر والمريض، واتجاه القبلة.
        </p>

        {/* Clean Scrollable Sub-nav */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[#14533C] text-white border-[#14533C] dark:bg-[#1E5C46] dark:border-[#5DC69F]/40'
                  : 'bg-white dark:bg-[#121A17] border-[#181A18]/10 dark:border-white/10 text-[#4F534E] dark:text-[#B9BFBA] hover:bg-[#F1EEE7] dark:hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Interactive 12-Step Prayer Walkthrough */}
      {activeTab === 'steps' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Step List */}
          <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4">
            <h2 className="text-sm font-semibold px-2 pb-3 border-b border-[#181A18]/8 dark:border-white/8 text-[#181A18] dark:text-[#F2EFE9]">
              خطوات الصلاة ({PRAYER_STEPS.length} خطوة)
            </h2>
            <div className="mt-2 max-h-[540px] overflow-y-auto space-y-1">
              {PRAYER_STEPS.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  className={`w-full text-right flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl transition-colors ${
                    idx === stepIdx
                      ? 'bg-[#14533C] text-white dark:bg-[#1E5C46]'
                      : 'hover:bg-[#F4F1EA] dark:hover:bg-white/5 text-[#181A18] dark:text-[#E7E4DE]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-md text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums ${
                        idx === stepIdx
                          ? 'bg-white/20 text-white'
                          : 'bg-[#14533C]/10 text-[#14533C] dark:bg-[#5DC69F]/15 dark:text-[#66C7A3]'
                      }`}
                    >
                      {st.id}
                    </span>
                    <span className="text-xs sm:text-sm font-medium truncate">{st.title}</span>
                  </div>
                </button>
              ))}
            </div>
          </aside>

          {/* Active Step Card */}
          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              {/* Illustration Container */}
              <div className="w-52 h-52 sm:w-56 sm:h-56 rounded-2xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 flex flex-col items-center justify-center shrink-0 p-4">
                <PrayerPostureSVG posture={currentStep.posture} className="w-40 h-40" />
                <span className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] mt-1">
                  اتجاه القبلة ←
                </span>
              </div>

              {/* Description & Dhikr */}
              <div className="flex-1 text-right w-full">
                <div className="flex items-center justify-between gap-2 text-xs text-[#9A7B3E] dark:text-[#E2C27A] font-medium">
                  <span className="tabular-nums">
                    الخطوة {currentStep.id} من {PRAYER_STEPS.length}
                  </span>
                  <span>الحكم: {currentStep.ruling}</span>
                </div>

                <h2 className="mt-2 text-xl sm:text-2xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  {currentStep.title}
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                  {currentStep.description}
                </p>
              </div>
            </div>

            {/* Vocalized Dhikr Box */}
            <div className="mt-7 rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 dark:border-[#9A7B3E]/35 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-[#8C6C2F] dark:text-[#E2C27A]">
                  الذكر المشروع في هذه الخطوة
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(currentStep.dhikr, `step-${currentStep.id}`)}
                  className="inline-flex items-center gap-1 text-xs text-[#5E625D] dark:text-[#B4B9B3] hover:text-[#14533C] dark:hover:text-[#66C7A3]"
                >
                  {copiedKey === `step-${currentStep.id}` ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ</span>
                    </>
                  )}
                </button>
              </div>
              <p className="font-editorial text-xl sm:text-2xl leading-loose text-[#1E1A12] dark:text-[#F2EAD8]">
                {currentStep.dhikr}
              </p>
              <p className="mt-2 text-xs text-[#6B6E68] dark:text-[#A5AEA8]">
                {currentStep.dhikrNote}
              </p>
            </div>

            {/* Step Navigation */}
            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#181A18]/12 dark:border-white/12 text-sm font-medium disabled:opacity-40 hover:bg-[#F4F1EA] dark:hover:bg-white/5 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
                <span>الخطوة السابقة</span>
              </button>
              <button
                type="button"
                disabled={stepIdx === PRAYER_STEPS.length - 1}
                onClick={() => setStepIdx((i) => Math.min(PRAYER_STEPS.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#14533C] text-white text-sm font-medium disabled:opacity-40 hover:bg-[#0f422f] transition-colors"
              >
                <span>الخطوة التالية</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1.5 Five Obligatory Prayers Schedule, Forbidden Times & Masjid Etiquette */}
      {activeTab === 'schedule' && (
        <div className="space-y-6">
          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 overflow-x-auto">
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9] mb-1">
              ملخص الصلوات الخمس المفروضة
            </h2>
            <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mb-4">
              عدد الركعات، الجهر والسر، دخول الوقت وخروجه، السنن الرواتب، وما يُستحب قراءته.
            </p>
            <table className="w-full text-sm border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#181A18]/12 dark:border-white/12 text-[#6B6E68] dark:text-[#9CA5A0] text-xs">
                  <th className="py-2.5 text-right font-medium">الصلاة</th>
                  <th className="py-2.5 text-right font-medium">الركعات</th>
                  <th className="py-2.5 text-right font-medium">القراءة</th>
                  <th className="py-2.5 text-right font-medium">الوقت الشرعي</th>
                  <th className="py-2.5 text-right font-medium">السنة الراتبة</th>
                  <th className="py-2.5 text-right font-medium">المستحب قراءته</th>
                </tr>
              </thead>
              <tbody>
                {FIVE_PRAYERS_SCHEDULE.map((row) => (
                  <tr
                    key={row.name}
                    className="border-b last:border-b-0 border-[#181A18]/6 dark:border-white/6"
                  >
                    <td className="py-3.5 font-semibold text-[#14533C] dark:text-[#66C7A3]">
                      {row.name}
                    </td>
                    <td className="py-3.5 text-[#181A18] dark:text-[#EFECE6] whitespace-nowrap">
                      {row.rakahs}
                    </td>
                    <td className="py-3.5 text-[#9A7B3E] dark:text-[#E2C27A] whitespace-nowrap">
                      {row.vocalization}
                    </td>
                    <td className="py-3.5 text-xs text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                      {row.timeRange}
                    </td>
                    <td className="py-3.5 text-xs text-[#4F534E] dark:text-[#B9BFBA]">
                      {row.sunnah}
                    </td>
                    <td className="py-3.5 text-xs text-[#6B6E68] dark:text-[#9CA5A0] leading-relaxed">
                      {row.recommended}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121A17] border border-amber-700/25 dark:border-amber-400/25 p-6">
              <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                أوقات النهي عن الصلاة (٥ أوقات)
              </h2>
              <p className="mt-1 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                يُنهى فيها عن صلاة النافلة المطلقة التي لا سبب لها.
              </p>
              <div className="mt-4 space-y-2.5">
                {FORBIDDEN_TIMES.map((ft, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl p-3.5 bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8"
                  >
                    <div className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      {idx + 1}. {ft.time}
                    </div>
                    <p className="mt-1 text-xs text-[#5E625D] dark:text-[#A5AEA8]">{ft.note}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-5 rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-6 h-fit">
              <h2 className="text-lg font-semibold text-[#1E1A12] dark:text-[#F2EAD8]">
                ما يُستثنى من أوقات النهي
              </h2>
              <p className="mt-1 text-xs text-[#8C6C2F] dark:text-[#E2C27A]">
                تُصلّى حتى في أوقات النهي عند الحاجة أو السبب:
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-[#3F3A2E] dark:text-[#E0D6BF]">
                {FORBIDDEN_EXCEPTIONS.map((ex, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#14533C] dark:bg-[#66C7A3] shrink-0" />
                    <span>{ex}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                آداب المسجد وأدعية الدخول والخروج
              </h2>
              <p className="mt-1 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">
                من تعظيم شعائر الله تعالى التحلي بآداب بيوته.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { key: 'masjid-in', title: 'دعاء دخول المسجد', text: MASJID_ETIQUETTE.enteringDua },
                { key: 'masjid-out', title: 'دعاء الخروج من المسجد', text: MASJID_ETIQUETTE.leavingDua },
              ].map((d) => (
                <div
                  key={d.key}
                  className="rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8 p-4"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">
                      {d.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(d.text, d.key)}
                      className="inline-flex items-center gap-1 text-xs text-[#5E625D] dark:text-[#B4B9B3] hover:text-[#14533C]"
                    >
                      {copiedKey === d.key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === d.key ? 'نُسخ' : 'نسخ'}</span>
                    </button>
                  </div>
                  <p className="font-editorial text-lg leading-loose text-[#14533C] dark:text-[#84D4B5]">
                    {d.text}
                  </p>
                </div>
              ))}
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm text-[#4F534E] dark:text-[#C5CBC6]">
              {MASJID_ETIQUETTE.manners.map((m, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 rounded-xl p-3.5 bg-[#F8F6F1]/70 dark:bg-[#0D1412]/70 border border-[#181A18]/6 dark:border-white/6"
                >
                  <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#14533C] dark:bg-[#66C7A3] shrink-0" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* 2. Pillars, Obligations, Conditions, Sunnahs, Nullifiers */}
      {activeTab === 'pillars' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              title: 'شروط صحة الصلاة (قبل الدخول فيها)',
              items: PRAYER_CLASSIFICATIONS.conditions,
              note: 'لا تصح الصلاة إذا تخلّف شرط منها مع القدرة.',
            },
            {
              title: 'أركان الصلاة (لا تسقط عمداً ولا سهواً)',
              items: PRAYER_CLASSIFICATIONS.pillars,
              note: 'من ترك ركناً سهواً وجب الإتيان بالركعة ثم سجود السهو.',
            },
            {
              title: 'واجبات الصلاة (تجبر بسجود السهو)',
              items: PRAYER_CLASSIFICATIONS.obligations,
              note: 'من ترك واجباً سهواً أتم صلاته وسجد للسهو قبل السلام.',
            },
            {
              title: 'سنن الصلاة (يزداد بها الأجر والخشوع)',
              items: PRAYER_CLASSIFICATIONS.sunnahs,
              note: 'لا تبطل الصلاة بتركها ولا يجب لها سجود سهو.',
            },
          ].map((group) => (
            <section
              key={group.title}
              className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6"
            >
              <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                {group.title}
              </h2>
              <p className="mt-1 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">{group.note}</p>
              <ol className="mt-4 space-y-2 text-sm text-[#3F433E] dark:text-[#C5CBC6]">
                {group.items.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 pb-2 border-b last:border-b-0 border-[#181A18]/6 dark:border-white/6">
                    <span className="text-xs font-semibold text-[#14533C] dark:text-[#66C7A3] tabular-nums w-5 shrink-0 pt-0.5">
                      {idx + 1}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}

          <section className="md:col-span-2 rounded-2xl bg-white dark:bg-[#121A17] border border-amber-700/25 dark:border-amber-400/25 p-6">
            <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
              مبطلات الصلاة (ما يجب اجتنابه)
            </h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm text-[#4F534E] dark:text-[#C5CBC6]">
              {PRAYER_CLASSIFICATIONS.nullifiers.map((n, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8"
                >
                  {n}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 3. Purification: Wudu, Tayammum, Ghusl */}
      {activeTab === 'purification' && (
        <div className="space-y-6">
          <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#EDE9E0] dark:bg-white/10 gap-0.5">
            {([
              { id: 'wudu', label: 'الوضوء' },
              { id: 'tayammum', label: 'التيمم' },
              { id: 'ghusl', label: 'الغسل' },
              { id: 'khuff', label: 'المسح على الخفين والجبيرة' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPurificationTab(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  purificationTab === t.id
                    ? 'bg-white dark:bg-[#192420] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                    : 'text-[#575A55] dark:text-[#B4B9B3]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {purificationTab === 'wudu' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6">
                <div className="flex items-center gap-4 pb-4 border-b border-[#181A18]/8 dark:border-white/8">
                  <PrayerPostureSVG posture="wudu" className="w-20 h-20 shrink-0" />
                  <div>
                    <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      صفة الوضوء الكامل خطوة بخطوة
                    </h2>
                    <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-1">
                      الطهارة شرط لصحة الصلاة، ولا تنسَ الترتيب والموالاة.
                    </p>
                  </div>
                </div>
                <div className="mt-4 space-y-3">
                  {WUDU_STEPS.map((st) => (
                    <div
                      key={st.step}
                      className="flex items-start gap-3.5 pb-3 border-b last:border-b-0 border-[#181A18]/6 dark:border-white/6"
                    >
                      <span className="w-7 h-7 rounded-lg bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                        {st.step}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                            {st.title}
                          </h3>
                          <span className="text-xs text-[#9A7B3E] dark:text-[#E2C27A]">
                            · {st.ruling}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                          {st.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 h-fit">
                <h3 className="text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  نواقض الوضوء
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-[#4F534E] dark:text-[#B9BFBA]">
                  {WUDU_NULLIFIERS.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#9A7B3E] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {purificationTab === 'tayammum' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6">
                <div className="flex items-center gap-4 pb-4 border-b border-[#181A18]/8 dark:border-white/8">
                  <PrayerPostureSVG posture="tayammum" className="w-24 h-24 shrink-0" />
                  <div>
                    <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      التيمم: صفته وأسبابه
                    </h2>
                    <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-1">
                      بديل ميسّر للطهارة المائية عند العذر الشرعي.
                    </p>
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {TAYAMMUM_DATA.steps.map((s) => (
                    <div
                      key={s.step}
                      className="rounded-xl p-4 bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/8 dark:border-white/8"
                    >
                      <span className="text-xs font-semibold text-[#14533C] dark:text-[#66C7A3]">
                        الخطوة {s.step}
                      </span>
                      <h3 className="mt-1 text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                        {s.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                        {s.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5">
                  <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    أسباب إباحة التيمم
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-[#4F534E] dark:text-[#B9BFBA]">
                    {TAYAMMUM_DATA.reasons.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#14533C] dark:bg-[#66C7A3] shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5">
                  <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    مبطلات التيمم
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-[#4F534E] dark:text-[#B9BFBA]">
                    {TAYAMMUM_DATA.nullifiers.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#9A7B3E] shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {purificationTab === 'ghusl' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6">
                <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  صفة الغسل الكامل المسنون
                </h2>
                <ol className="mt-4 space-y-2.5 text-sm text-[#4F534E] dark:text-[#B9BFBA]">
                  {GHUSL_DATA.completeSteps.map((st, i) => (
                    <li key={i} className="flex items-start gap-3 pb-2.5 border-b last:border-b-0 border-[#181A18]/6 dark:border-white/6">
                      <span className="w-6 h-6 rounded-md bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                        {i + 1}
                      </span>
                      <span>{st}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-5">
                  <h3 className="text-sm font-semibold text-[#8C6C2F] dark:text-[#E2C27A]">
                    الصفة المجزئة للغسل
                  </h3>
                  <p className="mt-2 text-sm text-[#3F3A2E] dark:text-[#E9DFC9] leading-relaxed">
                    {GHUSL_DATA.minimal}
                  </p>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5">
                  <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    موجبات الغسل
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-[#4F534E] dark:text-[#B9BFBA]">
                    {GHUSL_DATA.obligations.map((o, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#14533C] dark:bg-[#66C7A3] shrink-0" />
                        <span>{o}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {purificationTab === 'khuff' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6">
                  <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    شروط المسح على الخفين والجوربين
                  </h2>
                  <ol className="mt-4 space-y-2.5 text-sm text-[#4F534E] dark:text-[#B9BFBA]">
                    {KHUFF_WIPING_DATA.conditions.map((st, i) => (
                      <li key={i} className="flex items-start gap-3 pb-2.5 border-b last:border-b-0 border-[#181A18]/6 dark:border-white/6">
                        <span className="w-6 h-6 rounded-md bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                          {i + 1}
                        </span>
                        <span>{st}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6">
                  <h3 className="text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    صفة المسح الصحيحة
                  </h3>
                  <p className="mt-2.5 text-sm text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                    {KHUFF_WIPING_DATA.method}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-5">
                  <h3 className="text-sm font-semibold text-[#8C6C2F] dark:text-[#E2C27A]">
                    مدة المسح الشرعية
                  </h3>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    {KHUFF_WIPING_DATA.duration.map((d) => (
                      <div
                        key={d.label}
                        className="rounded-xl bg-white/80 dark:bg-[#12100B] border border-[#C9B382]/30 p-3.5"
                      >
                        <div className="text-xs text-[#6B6E68] dark:text-[#A5AEA8]">{d.label}</div>
                        <div className="mt-1 text-sm font-semibold text-[#14533C] dark:text-[#66C7A3]">
                          {d.time}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-[#4F4736] dark:text-[#E0D6BF] leading-relaxed">
                    {KHUFF_WIPING_DATA.durationNote}
                  </p>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-5">
                  <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    مبطلات المسح
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-[#4F534E] dark:text-[#B9BFBA]">
                    {KHUFF_WIPING_DATA.nullifiers.map((n, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#9A7B3E] shrink-0" />
                        <span>{n}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#14533C]/25 dark:border-[#5DC69F]/25 p-5">
                  <h3 className="text-sm font-semibold text-[#14533C] dark:text-[#66C7A3]">
                    حكم المسح على الجبيرة والضمادة
                  </h3>
                  <p className="mt-2 text-sm text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                    {KHUFF_WIPING_DATA.castNote}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Adhan, Audio Adhan, Post-Adhan Dua & Iqamah */}
      {activeTab === 'adhan' && (
        <div className="space-y-6">
          <audio
            ref={adhanAudioRef}
            preload="none"
            onEnded={() => setAdhanPlaying(false)}
            onError={() => {
              setAdhanPlaying(false);
              setAdhanError('تعذّر تحميل ملف الأذان الصوتي حالياً.');
            }}
          />

          {/* Audio Adhan Player Strip */}
          <section className="rounded-2xl bg-gradient-to-l from-[#0E3B2B] to-[#14533C] text-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg sm:text-xl font-semibold inline-flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-[#E2C27A]" />
                  <span>الاستماع إلى الأذان بصوت أشهر المؤذنين</span>
                </h2>
                <p className="text-xs text-white/80 mt-0.5">
                  اختر أي أذان للاستماع إليه وترديد ألفاظه بهدوء مع المؤذن.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ADHAN_TRACKS.map((track) => {
                const isActive = activeAdhanId === track.id && adhanPlaying;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handleToggleAdhan(track.id, track.url)}
                    className={`text-right rounded-xl p-4 border transition-all flex items-start justify-between gap-2.5 ${
                      isActive
                        ? 'bg-white text-[#14533C] border-white shadow-md'
                        : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold leading-snug">{track.title}</div>
                      <div className={`text-[11px] mt-1 ${isActive ? 'text-[#575A55]' : 'text-white/75'}`}>
                        {track.subtitle}
                      </div>
                    </div>
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        isActive ? 'bg-[#14533C] text-white' : 'bg-white/20 text-white'
                      }`}
                    >
                      {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {adhanError && (
              <div className="rounded-xl bg-amber-500/20 border border-amber-300/40 px-3.5 py-2 text-xs text-amber-100 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{adhanError}</span>
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 overflow-x-auto">
              <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                ألفاظ الأذان وما يقوله السامع
              </h2>
              <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-1 mb-4">
                يُسنّ لمن سمع المؤذن أن يقول مثل ما يقول إلا في الحيعلتين فيقول: «لا حول ولا قوة إلا بالله». وفي أذان الفجر بعد «حي على الفلاح» يُقال: «الصلاة خيرٌ من النوم» (مرتين) ويردّ السامع بمثلها.
              </p>
              <table className="w-full text-sm border-collapse min-w-[440px]">
                <thead>
                  <tr className="border-b border-[#181A18]/12 dark:border-white/12 text-[#6B6E68] dark:text-[#9CA5A0] text-xs">
                    <th className="py-2.5 text-right font-medium">لفظ المؤذن</th>
                    <th className="py-2.5 text-right font-medium">ما يقوله السامع</th>
                  </tr>
                </thead>
                <tbody>
                  {ADHAN_LINES.map((row, idx) => (
                    <tr
                      key={idx}
                      className="border-b last:border-b-0 border-[#181A18]/6 dark:border-white/6"
                    >
                      <td className="py-3 font-editorial text-lg text-[#181A18] dark:text-[#F2EFE9]">
                        {row.text}
                      </td>
                      <td className="py-3 font-editorial text-lg text-[#14533C] dark:text-[#66C7A3]">
                        {row.listener}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-6 rounded-xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#8C6C2F] dark:text-[#E2C27A]">
                    الدعاء المشروع بعد الأذان (بعد الصلاة على النبي ﷺ)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(POST_ADHAN_DUA, 'post-adhan')}
                    className="inline-flex items-center gap-1 text-xs hover:text-[#14533C]"
                  >
                    {copiedKey === 'post-adhan' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'post-adhan' ? 'نُسخ' : 'نسخ'}</span>
                  </button>
                </div>
                <p className="font-editorial text-xl leading-relaxed text-[#1E1A12] dark:text-[#F2EAD8]">
                  {POST_ADHAN_DUA}
                </p>
                <div className="pt-3 border-t border-[#C9B382]/30 text-xs text-[#5E5338] dark:text-[#D5C9AB] leading-relaxed">
                  <strong>ويُسنّ أيضاً بعد الشهادتين:</strong> «أَشْهَدُ أَنَّ مُحَمَّداً رَسُولُ اللهِ، رَضِيتُ بِاللهِ رَبّاً، وَبِمُحَمَّدٍ رَسُولاً، وَبِالإِسْلَامِ دِيناً» — غُفر له ذنبه. والدعاء بين الأذان والإقامة لا يُردّ!
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 h-fit space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  ألفاظ الإقامة
                </h2>
                <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-1">
                  الإقامة إعلام بالقيام إلى الصلاة، وهي أقصر من الأذان وتُزاد فيها «قد قامت الصلاة».
                </p>
              </div>
              <div className="space-y-2.5">
                {IQAMAH_LINES.map((line, i) => (
                  <div
                    key={i}
                    className="py-2.5 px-3.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0D1412] font-editorial text-lg text-[#181A18] dark:text-[#EFECE6]"
                  >
                    {line}
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-[#14533C]/8 dark:bg-[#192923] border border-[#14533C]/20 p-3.5 text-xs text-[#14533C] dark:text-[#84D4B5] leading-relaxed">
                <strong>فائدة:</strong> يُستحب لمن سمع الإقامة أن يُجيب بمثلها، وعند «قد قامت الصلاة» يقول: «أقامها الله وأدامها» أو مثل ما يقول المقيم.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Sujud al-Sahw, Tilawah, Shukr */}
      {activeTab === 'sujud' && (
        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9] mb-4">
              أحكام سجود السهو وموضعه
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SUJUD_SAHW_SCENARIOS.map((sc) => (
                <div
                  key={sc.id}
                  className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#9A7B3E] dark:text-[#E2C27A]">
                      سجود السهو
                    </span>
                    <span className="font-semibold text-[#14533C] dark:text-[#66C7A3]">
                      موضعه: {sc.timing}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    {sc.type}
                  </h3>
                  <p className="mt-2 text-sm text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                    {sc.explanation}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[SUJUD_TILAWAH_SHUKR.tilawah, SUJUD_TILAWAH_SHUKR.shukr].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl bg-[#FBF6EA] dark:bg-[#181611] border border-[#C9B382]/45 p-6"
              >
                <h3 className="text-lg font-semibold text-[#1E1A12] dark:text-[#F2EAD8]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-[#8C6C2F] dark:text-[#E2C27A]">{item.ruling}</p>
                <p className="mt-3 text-sm text-[#3F3A2E] dark:text-[#E0D6BF] leading-relaxed">
                  {item.howTo}
                </p>
                <p className="mt-4 pt-3 border-t border-[#C9B382]/35 font-editorial text-lg text-[#14533C] dark:text-[#84D4B5]">
                  « {item.dua} »
                </p>
              </div>
            ))}
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6">
            <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9] mb-4">
              مواضع سجود التلاوة في القرآن الكريم (١٥ موضعاً)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-sm">
              {QURAN_SAJDAH_POSITIONS.map((pos) => (
                <div
                  key={pos.num}
                  className="rounded-xl p-3 bg-[#F8F6F1] dark:bg-[#0D1412] border border-[#181A18]/6 dark:border-white/6"
                >
                  <div className="text-xs text-[#9A7B3E] dark:text-[#E2C27A] tabular-nums">
                    {pos.num} · آية {pos.ayah}
                  </div>
                  <div className="font-semibold text-[#181A18] dark:text-[#F2EFE9] mt-0.5">
                    سورة {pos.surah}
                  </div>
                  <div className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                    {pos.note}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 6. Special Prayers & Rawatib */}
      {activeTab === 'special' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-1">
              {SPECIAL_PRAYERS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setSpecialId(sp.id)}
                  className={`w-full text-right px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                    specialId === sp.id
                      ? 'bg-[#14533C] text-white dark:bg-[#1E5C46]'
                      : 'hover:bg-[#F4F1EA] dark:hover:bg-white/5 text-[#181A18] dark:text-[#E7E4DE]'
                  }`}
                >
                  {sp.title}
                </button>
              ))}
            </aside>

            <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  {currentSpecial.title}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                  {currentSpecial.summary}
                </p>
              </div>

              {currentSpecial.sections.map((sec) => (
                <div
                  key={sec.heading}
                  className="pt-5 border-t border-[#181A18]/8 dark:border-white/8"
                >
                  <h3 className="text-base font-semibold text-[#14533C] dark:text-[#66C7A3] mb-3">
                    {sec.heading}
                  </h3>
                  <ul className="space-y-2.5 text-sm sm:text-base text-[#3F433E] dark:text-[#CBCFC9] leading-relaxed">
                    {sec.items.map((line, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#9A7B3E] shrink-0" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Rawatib 12 Rak'ahs Table */}
          <section className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6 overflow-x-auto">
            <h2 className="text-xl font-semibold text-[#181A18] dark:text-[#F2EFE9] mb-1">
              جدول السنن الرواتب المؤكدة (١٢ ركعة)
            </h2>
            <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mb-4">
              من حافظ على اثنتي عشرة ركعة في اليوم والليلة بنى الله له بيتاً في الجنة.
            </p>
            <table className="w-full text-sm border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-[#181A18]/12 dark:border-white/12 text-[#6B6E68] dark:text-[#9CA5A0] text-xs">
                  <th className="py-2.5 text-right font-medium">الصلاة</th>
                  <th className="py-2.5 text-right font-medium">قبلها</th>
                  <th className="py-2.5 text-right font-medium">بعدها</th>
                  <th className="py-2.5 text-right font-medium">المجموع</th>
                  <th className="py-2.5 text-right font-medium">فائدة</th>
                </tr>
              </thead>
              <tbody>
                {RAWATIB_TABLE.map((row) => (
                  <tr
                    key={row.prayer}
                    className="border-b last:border-b-0 border-[#181A18]/6 dark:border-white/6"
                  >
                    <td className="py-3 font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      {row.prayer}
                    </td>
                    <td className="py-3 text-[#4F534E] dark:text-[#B9BFBA]">{row.before}</td>
                    <td className="py-3 text-[#4F534E] dark:text-[#B9BFBA]">{row.after}</td>
                    <td className="py-3 font-semibold text-[#14533C] dark:text-[#66C7A3]">
                      {row.total}
                    </td>
                    <td className="py-3 text-xs text-[#6B6E68] dark:text-[#9CA5A0]">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* 6.4 Interactive Umrah Guide + Tawaf & Sa'i Counter */}
      {activeTab === 'umrah' && <UmrahGuidePanel />}

      {/* 6.5 Qibla Compass */}
      {activeTab === 'qibla' && (
        <QiblaCompass selectedCity={selectedCity} onSelectCity={onSelectCity} />
      )}

      {/* 7. Missed Prayers (قضاء الفوائت) */}
      {activeTab === 'missed' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MISSED_PRAYERS_GUIDE.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl bg-white dark:bg-[#121A17] border border-[#181A18]/10 dark:border-white/10 p-6"
            >
              <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                {item.title}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                {item.text}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
