import { useEffect, useRef, useState } from 'react';
import {
  X,
  Settings,
  Volume2,
  TestTube,
  Play,
  Square,
  Heart,
  SlidersHorizontal,
  Bell,
  Moon,
  Sun,
  RotateCcw,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type { CalculationMethodId, CityInfo, NotificationSettings, PrayerKey } from '../types';
import { CALCULATION_METHODS, CITIES, PRAYER_LABELS } from '../utils/prayerTimes';
import { ADHAN_VOICES } from '../data/adhanVoices';
import { unlockAudioEngine } from '../utils/sound';
import {
  ANDROID_CHANNELS,
  type NativeNotificationDiagnostics,
  getNativeNotificationDiagnostics,
  isAndroidNative,
  isCapacitorNative,
  openAndroidAppNotificationSettings,
  openAndroidBatteryOptimizationSettings,
  openAndroidExactAlarmSettings,
  requestNativeNotificationPermissions,
  sendNativeDiagnosticNotification,
} from '../lib/androidBridge';
import { type ServerPushDiagnosticStatus, fetchServerPushStatus } from '../utils/webPush';

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  settings: NotificationSettings;
  onUpdate: (patch: Partial<NotificationSettings>) => void;
  onResetDefaults: () => void;
  permission: NotificationPermission | 'unsupported';
  onRequestPermission: () => void;
  onTestNotification: () => void;
  onTestSalawat: () => void;
  onTestIstighfar: () => void;
  onTestNafaha: () => void;
  onTestAdhan: (voiceId: NotificationSettings['adhanVoiceId']) => void;
  onCheckUpdate: () => void;
  onOpenWhatsNew: () => void;
  isDark: boolean;
  onToggleDark: () => void;
  selectedCity: CityInfo;
  onSelectCity: (city: CityInfo) => void;
  methodId: CalculationMethodId;
  onSelectMethod: (method: CalculationMethodId) => void;
  hijriOffset: number;
  onChangeHijriOffset: (offset: number) => void;
  pushActive?: boolean;
  pushBusy?: boolean;
  pushFeedback?: { type: 'success' | 'error' | 'warning'; text: string } | null;
  swStatus?: 'checking' | 'ready' | 'missing' | 'unsupported';
  onEnableBackgroundPush?: () => void;
  onTestAdhanNotification?: (voiceId: NotificationSettings['adhanVoiceId']) => void;
  onRescheduleNativePrayers?: () => Promise<number>;
}

const NOTIF_PRAYERS: Exclude<PrayerKey, 'sunrise'>[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
type SettingsTab = 'adhan' | 'dhikr' | 'general';

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
        checked ? 'bg-[#14533C] dark:bg-[#2F8B69]' : 'bg-[#181A18]/20 dark:bg-white/20'
      }`}
    >
      <span
        className={`block w-4.5 h-4.5 rounded-full bg-white shadow transition-transform ${
          checked ? '-translate-x-5.5' : '-translate-x-0.5'
        }`}
      />
    </button>
  );
}

export function NotificationsPanel({
  isOpen,
  onClose,
  settings,
  onUpdate,
  onResetDefaults,
  permission,
  onRequestPermission,
  onTestNotification,
  onTestSalawat,
  onTestIstighfar,
  onTestNafaha,
  onTestAdhan,
  onCheckUpdate,
  onOpenWhatsNew,
  isDark,
  onToggleDark,
  selectedCity,
  onSelectCity,
  methodId,
  onSelectMethod,
  hijriOffset,
  onChangeHijriOffset,
  pushActive = false,
  pushBusy = false,
  pushFeedback = null,
  swStatus = 'checking',
  onEnableBackgroundPush,
  onTestAdhanNotification,
  onRescheduleNativePrayers,
}: NotificationsPanelProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('adhan');
  const [previewVoiceId, setPreviewVoiceId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const nativeMode = isCapacitorNative();
  const androidNative = isAndroidNative();
  const [nativeDiag, setNativeDiag] = useState<NativeNotificationDiagnostics | null>(null);
  const [serverDiag, setServerDiag] = useState<ServerPushDiagnosticStatus | null>(null);
  const [diagBusy, setDiagBusy] = useState(false);
  const [diagNotice, setDiagNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const refreshDiagnostics = async () => {
    setDiagBusy(true);
    try {
      const [nDiag, sDiag] = await Promise.all([
        getNativeNotificationDiagnostics(),
        fetchServerPushStatus(),
      ]);
      setNativeDiag(nDiag);
      setServerDiag(sDiag);
    } finally {
      setDiagBusy(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        setPreviewVoiceId(null);
      }
      return;
    }
    void refreshDiagnostics();
  }, [isOpen]);

  useEffect(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.volume = settings.adhanVolume;
    }
  }, [settings.adhanVolume]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current.src = '';
      }
    };
  }, []);

  if (!isOpen) return null;

  const togglePreviewVoice = (voiceId: NotificationSettings['adhanVoiceId'], url: string) => {
    unlockAudioEngine();
    const audio = previewAudioRef.current;
    if (previewVoiceId === voiceId) {
      audio?.pause();
      setPreviewVoiceId(null);
      return;
    }
    const v = ADHAN_VOICES.find((x) => x.id === voiceId);
    const rawList = [url, ...(v?.fallbackUrls ?? [])].filter(Boolean);
    const chain: string[] = [];
    for (const u of rawList) {
      if (!chain.includes(u)) chain.push(u);
      const proxied = `/api/audio-proxy?url=${encodeURIComponent(u)}`;
      if (!chain.includes(proxied)) chain.push(proxied);
    }
    if (audio) {
      audio.dataset.chain = JSON.stringify(chain);
      audio.dataset.idx = '0';
      setPreviewVoiceId(voiceId);
      audio.src = chain[0];
      audio.volume = settings.adhanVolume;
      audio.load();
      audio.play().catch(() => {
        const nextIdx = Number(audio.dataset.idx || '0') + 1;
        if (nextIdx < chain.length) {
          audio.dataset.idx = String(nextIdx);
          audio.src = chain[nextIdx];
          audio.load();
          audio.play().catch(() => setPreviewVoiceId(null));
        } else {
          setPreviewVoiceId(null);
        }
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-black/50 backdrop-blur-[2px] animate-fade-in">
      <audio
        ref={previewAudioRef}
        preload="none"
        onEnded={() => setPreviewVoiceId(null)}
        onError={() => {
          const audio = previewAudioRef.current;
          if (audio) {
            try {
              const chain = JSON.parse(audio.dataset.chain || '[]') as string[];
              const nextIdx = Number(audio.dataset.idx || '0') + 1;
              if (nextIdx < chain.length) {
                audio.dataset.idx = String(nextIdx);
                audio.src = chain[nextIdx];
                audio.load();
                audio.play().catch(() => setPreviewVoiceId(null));
                return;
              }
            } catch {
              // ignore
            }
          }
          setPreviewVoiceId(null);
        }}
      />
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <aside className="relative w-full max-w-md h-full bg-[#F8F6F1] dark:bg-[#0F1714] border-l border-[#181A18]/12 dark:border-white/12 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 pt-5 pb-3 border-b border-[#181A18]/10 dark:border-white/10 shrink-0 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#14533C]/10 dark:bg-[#5DC69F]/15 text-[#14533C] dark:text-[#66C7A3] flex items-center justify-center">
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[#181A18] dark:text-[#F2EFE9] leading-tight">
                  الإعدادات والتنبيهات
                </h2>
                <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">
                  كل اختياراتك تُحفظ تلقائياً على جهازك
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center"
              aria-label="إغلاق الإعدادات"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 3 Clean Tabs */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#EFECE5] dark:bg-[#141E1A] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('adhan')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'adhan'
                  ? 'bg-white dark:bg-[#1E2E28] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                  : 'text-[#575A55] dark:text-[#B4B9B3]'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>الأذان</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dhikr')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'dhikr'
                  ? 'bg-white dark:bg-[#1E2E28] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                  : 'text-[#575A55] dark:text-[#B4B9B3]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>الأذكار والصلوات</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('general')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'general'
                  ? 'bg-white dark:bg-[#1E2E28] text-[#14533C] dark:text-[#66C7A3] shadow-sm'
                  : 'text-[#575A55] dark:text-[#B4B9B3]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>عامة</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === 'adhan' && (
            <>
              {/* Native Android/iOS Notification Status & Diagnostics Card OR Web/PWA Push Card */}
              {nativeMode ? (
                <section className="rounded-2xl bg-gradient-to-l from-[#0E3B2B] to-[#14533C] text-white border border-[#E2C27A]/40 p-4 space-y-3 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#F6DF9F]">
                        {androidNative ? 'حالة إشعارات أندرويد (تطبيق يقين)' : 'حالة الإشعارات المحلية (تطبيق يقين)'}
                      </h3>
                      <p className="text-[11px] text-white/85 mt-0.5 leading-relaxed">
                        تُجدول مواقيت الأذان وتنبيه «اقتربت الصلاة» محلياً على جهازك بدون الاعتماد على Service Worker أو المتصفح.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={diagBusy}
                      onClick={() => void refreshDiagnostics()}
                      className="shrink-0 p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white disabled:opacity-50"
                      aria-label="تحديث التشخيص"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${diagBusy ? 'animate-spin' : ''}`} />
                    </button>
                  </div>

                  {/* Real status summary rows */}
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-xl bg-black/20 border border-white/10 px-2.5 py-2">
                      <span className="text-white/70 block">إذن الإشعارات (POST_NOTIFICATIONS)</span>
                      <strong className={nativeDiag?.localPermission === 'granted' ? 'text-[#7BE3BC]' : 'text-[#F6DF9F]'}>
                        {nativeDiag?.localPermission === 'granted'
                          ? 'مسموح'
                          : nativeDiag?.localPermission === 'denied'
                          ? 'مرفوض'
                          : 'بانتظار السماح'}
                      </strong>
                    </div>
                    {androidNative && (
                      <div className="rounded-xl bg-black/20 border border-white/10 px-2.5 py-2">
                        <span className="text-white/70 block">قناة {ANDROID_CHANNELS.REMINDERS}</span>
                        <strong className={nativeDiag?.remindersChannelReady ? 'text-[#7BE3BC]' : 'text-[#F6DF9F]'}>
                          {nativeDiag?.remindersChannelReady ? 'جاهزة' : 'ستُنشأ تلقائياً'}
                        </strong>
                      </div>
                    )}
                    {androidNative && (
                      <div className="rounded-xl bg-black/20 border border-white/10 px-2.5 py-2">
                        <span className="text-white/70 block">المنبهات الدقيقة (Exact Alarms)</span>
                        <strong className={nativeDiag?.exactAlarmStatus === 'granted' ? 'text-[#7BE3BC]' : 'text-[#F6DF9F]'}>
                          {nativeDiag?.exactAlarmStatus === 'granted'
                            ? 'مفعّلة'
                            : nativeDiag?.exactAlarmStatus === 'denied'
                            ? 'مقيّدة (بديل آمن)'
                            : 'افتراضية'}
                        </strong>
                      </div>
                    )}
                    <div className="rounded-xl bg-black/20 border border-white/10 px-2.5 py-2">
                      <span className="text-white/70 block">التنبيهات المجدولة فعلياً</span>
                      <strong className="text-white tabular-nums">
                        {nativeDiag?.pendingPrayerCount ?? nativeDiag?.lastScheduledCount ?? 0} تنبيه
                      </strong>
                    </div>
                    <div className="rounded-xl bg-black/20 border border-white/10 px-2.5 py-2">
                      <span className="text-white/70 block">آخر جدولة</span>
                      <strong className="text-white tabular-nums">
                        {nativeDiag?.lastScheduledAt
                          ? new Date(nativeDiag.lastScheduledAt).toLocaleTimeString('ar-EG', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'لم تتم بعد'}
                      </strong>
                    </div>
                    <div className="rounded-xl bg-black/20 border border-white/10 px-2.5 py-2">
                      <span className="text-white/70 block">حالة ربط Firestore / التوكن</span>
                      <strong className={nativeDiag?.pushTokenPresent || serverDiag?.firestoreConnected ? 'text-[#7BE3BC]' : 'text-[#F6DF9F]'}>
                        {nativeDiag?.pushTokenPresent
                          ? 'توكن مسجّل'
                          : serverDiag?.storeMode === 'firestore'
                          ? serverDiag.firestoreConnected
                            ? 'Firestore متصل'
                            : 'تعذّر Firestore'
                          : serverDiag?.storeMode === 'file'
                          ? 'خادم محلي'
                          : 'محلي فقط'}
                      </strong>
                    </div>
                  </div>

                  {nativeDiag?.localPermission !== 'granted' && (
                    <button
                      type="button"
                      disabled={diagBusy}
                      onClick={async () => {
                        setDiagBusy(true);
                        const perms = await requestNativeNotificationPermissions();
                        if (perms.local === 'granted' && onRescheduleNativePrayers) {
                          const count = await onRescheduleNativePrayers();
                          setDiagNotice({ type: 'success', text: `تم منح الإذن وجدولة ${count} تنبيه للصلاة.` });
                        } else if (perms.local === 'denied') {
                          setDiagNotice({
                            type: 'error',
                            text: 'تم رفض إذن الإشعارات — استخدم زر «إعدادات الإشعارات» بالأسفل للسماح بها.',
                          });
                        }
                        await refreshDiagnostics();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-[#E2C27A] text-[#111A16] text-xs font-bold hover:bg-[#f0d89d] disabled:opacity-60 transition-colors"
                    >
                      السماح بالإشعارات وجدولة المواقيت الآن
                    </button>
                  )}

                  {/* Diagnostic test buttons */}
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      disabled={diagBusy}
                      onClick={async () => {
                        setDiagBusy(true);
                        const res = await sendNativeDiagnosticNotification(
                          'adhan',
                          settings.adhanVoiceId,
                          selectedCity.name
                        );
                        setDiagNotice(
                          res.ok
                            ? { type: 'success', text: 'سيصل «اختبار إشعار الأذان الآن» خلال ثانيتين.' }
                            : { type: 'error', text: res.error || 'تعذّر إرسال اختبار الأذان.' }
                        );
                        await refreshDiagnostics();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
                    >
                      اختبار إشعار الأذان الآن
                    </button>
                    <button
                      type="button"
                      disabled={diagBusy}
                      onClick={async () => {
                        setDiagBusy(true);
                        const res = await sendNativeDiagnosticNotification(
                          'pre-prayer',
                          settings.adhanVoiceId,
                          selectedCity.name,
                          'الظهر',
                          settings.prayerLeadMinutes > 0 ? settings.prayerLeadMinutes : 10
                        );
                        setDiagNotice(
                          res.ok
                            ? { type: 'success', text: 'سيصل «اختبار تنبيه قبل الصلاة» خلال ثانيتين.' }
                            : { type: 'error', text: res.error || 'تعذّر إرسال تنبيه قبل الصلاة.' }
                        );
                        await refreshDiagnostics();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
                    >
                      اختبار تنبيه قبل الصلاة
                    </button>
                    <button
                      type="button"
                      disabled={diagBusy}
                      onClick={async () => {
                        setDiagBusy(true);
                        if (onRescheduleNativePrayers) {
                          const count = await onRescheduleNativePrayers();
                          setDiagNotice({
                            type: count > 0 ? 'success' : 'info',
                            text:
                              count > 0
                                ? `تمت إعادة جدولة ${count} تنبيه للأذان وما قبل الصلاة بنجاح.`
                                : 'لم تُجدول تنبيهات — تأكد من تفعيل زر التنبيهات ومنح إذن الإشعارات.',
                          });
                        }
                        await refreshDiagnostics();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-[#E2C27A] text-[#111A16] text-xs font-bold hover:bg-[#f0d89d] disabled:opacity-60 transition-colors"
                    >
                      إعادة جدولة المواقيت الآن
                    </button>
                  </div>

                  {/* Android system settings helpers */}
                  {androidNative && (
                    <div className="grid grid-cols-3 gap-1.5 text-[10.5px]">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await openAndroidAppNotificationSettings();
                          setDiagNotice({ type: res.opened ? 'success' : 'info', text: res.guidance });
                        }}
                        className="py-1.5 px-2 rounded-lg bg-black/25 hover:bg-black/35 border border-white/15 text-white"
                      >
                        إعدادات الإشعارات
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await openAndroidExactAlarmSettings();
                          setDiagNotice({ type: res.opened ? 'success' : 'info', text: res.guidance });
                        }}
                        className="py-1.5 px-2 rounded-lg bg-black/25 hover:bg-black/35 border border-white/15 text-white"
                      >
                        المنبهات الدقيقة
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await openAndroidBatteryOptimizationSettings();
                          setDiagNotice({ type: res.opened ? 'success' : 'info', text: res.guidance });
                        }}
                        className="py-1.5 px-2 rounded-lg bg-black/25 hover:bg-black/35 border border-white/15 text-white"
                      >
                        إعدادات البطارية
                      </button>
                    </div>
                  )}

                  {nativeDiag?.lastScheduleError && (
                    <p className="text-[11px] text-[#FFF4D1] bg-amber-500/20 rounded-xl px-3 py-2 border border-[#E2C27A]/40">
                      ملاحظة الجدولة: {nativeDiag.lastScheduleError}
                    </p>
                  )}
                  {diagNotice && (
                    <p
                      role="alert"
                      className={`text-[11px] rounded-xl px-3 py-2 border leading-relaxed ${
                        diagNotice.type === 'success'
                          ? 'bg-[#66C7A3]/20 text-[#E7FFF5] border-[#66C7A3]/45'
                          : diagNotice.type === 'error'
                          ? 'bg-rose-500/25 text-rose-50 border-rose-300/45'
                          : 'bg-black/25 text-white/90 border-white/20'
                      }`}
                    >
                      {diagNotice.text}
                    </p>
                  )}
                  <p className="text-[10.5px] leading-relaxed text-white/80 bg-black/15 rounded-xl px-3 py-2 border border-white/10">
                    تنويه مهم عن صوت الأذان الكامل: تشغيل مقطع أذان طويل في الخلفية أو والشاشة مقفلة يخضع لقيود النظام والبطارية؛ لذلك يُرسل تنبيه صامت النظام (بدون نغمة متداخلة) في موعد الصلاة، وعند لمس الإشعار يفتح مشغل الأذان الكامل فوراً.
                  </p>
                </section>
              ) : (
                <section className="rounded-2xl bg-gradient-to-l from-[#0E3B2B] to-[#14533C] text-white border border-[#E2C27A]/40 p-4 space-y-2.5 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-semibold text-[#F6DF9F]">
                          إشعارات شريط الموبايل والخلفية
                        </h3>
                        <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#E2C27A] text-[#111A16]">
                          NEW
                        </span>
                      </div>
                      <p className="text-[11px] text-white/85 mt-0.5 leading-relaxed">
                        لتصلك تنبيهات الأذان و«صلِّ على محمد ﷺ» والاستغفار والنفحات على شريط الإشعارات بصوت واهتزاز حتى لو التطبيق مغلق أو الهاتف مقفل.
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        permission === 'granted' && pushActive
                          ? 'bg-[#66C7A3] text-[#092118]'
                          : permission === 'granted'
                          ? 'bg-[#E2C27A] text-[#1A160B]'
                          : 'bg-white/20 text-white'
                      }`}
                    >
                      {permission === 'granted' && pushActive
                        ? 'مفعّل'
                        : permission === 'granted'
                        ? 'جزئي'
                        : permission === 'denied'
                        ? 'مرفوض'
                        : 'غير مفعّل'}
                    </span>
                  </div>
                  {permission !== 'denied' && permission !== 'unsupported' && onEnableBackgroundPush && (
                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={onEnableBackgroundPush}
                      className="w-full py-2 px-3 rounded-xl bg-[#E2C27A] text-[#111A16] text-xs font-bold hover:bg-[#f0d89d] disabled:opacity-60 transition-colors"
                    >
                      {pushBusy
                        ? 'جاري تفعيل إشعارات الخلفية...'
                        : permission === 'granted' && pushActive
                        ? 'تحديث ومزامنة إشعارات شريط الموبايل'
                        : 'تفعيل إشعارات شريط الموبايل بصوت الآن'}
                    </button>
                  )}
                  {permission === 'denied' && (
                    <p className="text-[11px] text-[#F6DF9F] bg-black/20 rounded-xl px-3 py-2 border border-[#E2C27A]/40">
                      الإشعارات محظورة من إعدادات المتصفح. افتح إعدادات الموقع (أيقونة القفل بجانب الرابط) واسمح بالإشعارات ثم حدّث الصفحة.
                    </p>
                  )}
                  {permission === 'unsupported' && (
                    <p className="text-[11px] text-[#F6DF9F] bg-black/20 rounded-xl px-3 py-2 border border-[#E2C27A]/40">
                      هذا المتصفح لا يدعم إشعارات الخلفية حالياً. افتح الموقع في Chrome/Edge/Safari (أو أضِفه للشاشة الرئيسية على آيفون iOS 16.4+).
                    </p>
                  )}
                  {swStatus === 'missing' && permission !== 'unsupported' && (
                    <p className="text-[11px] text-[#F6DF9F] bg-black/20 rounded-xl px-3 py-2 border border-[#E2C27A]/40">
                      عامل الخلفية (Service Worker) غير نشط حالياً — افتح النسخة المنشورة عبر HTTPS وأعد تحميل الصفحة.
                    </p>
                  )}
                  {serverDiag && (
                    <p className="text-[10.5px] text-white/85 bg-black/20 rounded-xl px-3 py-1.5 border border-white/10">
                      حالة ربط الخادم ({serverDiag.storeMode === 'firestore' ? 'Firestore' : 'تخزين الخادم'}):{' '}
                      <strong>
                        {serverDiag.registered
                          ? 'اشتراك جهازك مسجّل ومفعّل'
                          : serverDiag.storeMode === 'firestore' && !serverDiag.firestoreConnected
                          ? 'تعذّر الاتصال بـ Firestore حالياً'
                          : 'اضغط زر التفعيل لإعادة ربط جهازك'}
                      </strong>
                    </p>
                  )}
                  {pushFeedback && (
                    <p
                      role="alert"
                      className={`text-[11px] rounded-xl px-3 py-2 border leading-relaxed ${
                        pushFeedback.type === 'success'
                          ? 'bg-[#66C7A3]/20 text-[#E7FFF5] border-[#66C7A3]/45'
                          : pushFeedback.type === 'error'
                          ? 'bg-rose-500/25 text-rose-50 border-rose-300/45'
                          : 'bg-amber-400/20 text-[#FFF4D1] border-[#E2C27A]/50'
                      }`}
                    >
                      {pushFeedback.text}
                    </p>
                  )}
                  <p className="text-[10.5px] leading-relaxed text-white/80 bg-black/15 rounded-xl px-3 py-2 border border-white/10">
                    مستخدمو آيفون (Safari): لتفعيل إشعارات الخلفية يجب إضافة الموقع إلى الشاشة الرئيسية أولاً (iOS 16.4 فأحدث). كما أن المتصفحات تتطلب لمسة على الإشعار لفتح فيديو الأذان والصوت الكامل عند قفل الشاشة.
                  </p>
                </section>
              )}

              {/* Master Adhan Auto-Play */}
              <section className="rounded-2xl bg-white dark:bg-[#141E1A] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      تفعيل صوت الأذان تلقائياً
                    </h3>
                    <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                      يعمل الأذان بصوت المؤذن عند دخول وقت كل صلاة.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.adhanAutoPlay}
                    onChange={(next) => onUpdate({ adhanAutoPlay: next })}
                    label="تفعيل صوت الأذان تلقائياً"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#181A18]/6 dark:border-white/6">
                  <span className="text-xs text-[#4F534E] dark:text-[#B9BFBA]">
                    تخصيص أذان الفجر («الصلاة خيرٌ من النوم»)
                  </span>
                  <ToggleSwitch
                    checked={settings.adhanUseSpecialFajr}
                    onChange={(next) => onUpdate({ adhanUseSpecialFajr: next })}
                    label="تخصيص أذان الفجر"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#181A18]/6 dark:border-white/6">
                  <span className="text-xs text-[#4F534E] dark:text-[#B9BFBA] inline-flex items-center gap-1.5 flex-wrap">
                    <span>تنبيه «اقتربت الصلاة — متبقي ١٠ دقائق»</span>
                    <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#D4B46E] text-[#111A16]">
                      NEW
                    </span>
                  </span>
                  <ToggleSwitch
                    checked={settings.tenMinReminderEnabled !== false}
                    onChange={(next) => onUpdate({ tenMinReminderEnabled: next })}
                    label="تنبيه قبل الأذان بعشر دقائق"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#181A18]/6 dark:border-white/6">
                  <span className="text-xs text-[#4F534E] dark:text-[#B9BFBA]">
                    عرض دعاء بعد الأذان تلقائياً
                  </span>
                  <ToggleSwitch
                    checked={settings.postAdhanDuaEnabled}
                    onChange={(next) => onUpdate({ postAdhanDuaEnabled: next })}
                    label="عرض دعاء بعد الأذان"
                  />
                </div>

                {/* Volume */}
                <div className="space-y-1.5 pt-2 border-t border-[#181A18]/6 dark:border-white/6">
                  <div className="flex items-center justify-between text-xs text-[#4F534E] dark:text-[#B9BFBA]">
                    <span className="inline-flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5" />
                      مستوى صوت الأذان
                    </span>
                    <span className="tabular-nums font-medium">{Math.round(settings.adhanVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={settings.adhanVolume}
                    onChange={(e) => onUpdate({ adhanVolume: Number(e.target.value) })}
                    className="w-full accent-[#14533C]"
                  />
                </div>

                {/* Muezzin Picker */}
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-medium text-[#4F534E] dark:text-[#B9BFBA]">
                    اختر صوت المؤذن:
                  </p>
                  <div className="space-y-2">
                    {ADHAN_VOICES.map((voice) => {
                      const selected = settings.adhanVoiceId === voice.id;
                      const isPreviewing = previewVoiceId === voice.id;
                      return (
                        <div
                          key={voice.id}
                          className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-colors ${
                            selected
                              ? 'bg-[#14533C]/8 dark:bg-[#1E5C46]/25 border-[#14533C] dark:border-[#66C7A3]'
                              : 'bg-[#F8F6F1] dark:bg-[#0C1311] border-[#181A18]/8 dark:border-white/8'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onUpdate({ adhanVoiceId: voice.id })}
                            className="flex-1 text-right"
                          >
                            <div className="text-xs font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                              {voice.title}
                            </div>
                            <div className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0]">
                              {voice.subtitle}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePreviewVoice(voice.id, voice.url)}
                            className="w-8 h-8 rounded-full bg-white dark:bg-[#182420] border border-[#181A18]/12 dark:border-white/12 flex items-center justify-center text-[#14533C] dark:text-[#66C7A3] shrink-0"
                            aria-label={isPreviewing ? 'إيقاف المعاينة' : 'سماع الأذان'}
                          >
                            {isPreviewing ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => onTestAdhan(settings.adhanVoiceId)}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#14533C] text-white text-xs font-semibold hover:bg-[#0f422f] transition-colors inline-flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>تشغيل فيديو الأذان والدعاء الآن</span>
                  </button>
                  {onTestAdhanNotification && (
                    <button
                      type="button"
                      onClick={() => onTestAdhanNotification(settings.adhanVoiceId)}
                      className="w-full py-2 px-3 rounded-xl border border-[#14533C]/35 text-[#14533C] dark:text-[#66C7A3] bg-[#14533C]/5 text-xs font-semibold hover:bg-[#14533C]/12 transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>تجربة إشعار الأذان على شريط الموبايل</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-[#5E625D] dark:text-[#A5AEA8] bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/8 dark:border-white/8 rounded-xl p-2.5">
                  عند تفعيل إشعارات الخلفية تصل تنبيهات الأذان و«صلِّ على محمد ﷺ» والاستغفار والنفحات إلى شريط إشعارات الموبايل بصوت واهتزاز حتى لو كان التطبيق مغلقاً، وبضغطة على إشعار الأذان يفتح فيديو الأذان والدعاء مباشرة بالمؤذن الذي اخترته. ملاحظة: المتصفحات تمنع فتح فيديو ملء الشاشة تلقائياً بدون لمسة والهاتف مقفل (هذا مسموح فقط لتطبيقات المتجر الأصلية).
                </p>
              </section>

              {/* Individual Prayers & Lead Time */}
              <section className="rounded-2xl bg-white dark:bg-[#141E1A] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                    تنبيهات الصلوات الخمس
                  </h3>
                  <select
                    value={settings.prayerLeadMinutes}
                    onChange={(e) => onUpdate({ prayerLeadMinutes: Number(e.target.value) })}
                    className="text-xs px-2 py-1.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/15 dark:border-white/15"
                  >
                    <option value={0}>عند الأذان</option>
                    <option value={5}>قبل بـ ٥ دقائق</option>
                    <option value={10}>قبل بـ ١٠ دقائق</option>
                    <option value={15}>قبل بـ ١٥ دقيقة</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  {NOTIF_PRAYERS.map((pk) => (
                    <div
                      key={pk}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#F8F6F1] dark:bg-[#0C1311]"
                    >
                      <span className="font-medium">{PRAYER_LABELS[pk]}</span>
                      <ToggleSwitch
                        checked={settings.prayersEnabled[pk]}
                        onChange={(next) =>
                          onUpdate({
                            prayersEnabled: {
                              ...settings.prayersEnabled,
                              [pk]: next,
                            },
                          })
                        }
                        label={`تفعيل تنبيه ${PRAYER_LABELS[pk]}`}
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* City, Method, Hijri Offset */}
              <section className="rounded-2xl bg-white dark:bg-[#141E1A] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3 text-xs">
                <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  المدينة وطريقة الحساب والتاريخ الهجري
                </h3>

                <label className="block space-y-1">
                  <span className="text-[#575A55] dark:text-[#B4B9B3]">المدينة الحالية</span>
                  <select
                    value={selectedCity.id}
                    onChange={(e) => {
                      const next = CITIES.find((c) => c.id === e.target.value);
                      if (next) onSelectCity(next);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/15 dark:border-white/15"
                  >
                    {CITIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — {c.country}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[#575A55] dark:text-[#B4B9B3]">طريقة حساب المواقيت</span>
                  <select
                    value={methodId}
                    onChange={(e) => onSelectMethod(e.target.value as CalculationMethodId)}
                    className="w-full px-3 py-2 rounded-xl bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/15 dark:border-white/15"
                  >
                    {CALCULATION_METHODS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[#575A55] dark:text-[#B4B9B3]">تعديل التاريخ الهجري (أيام)</span>
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeHijriOffset(Math.max(-2, hijriOffset - 1))}
                      className="w-7 h-7 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/15 dark:border-white/15 font-bold"
                    >
                      -
                    </button>
                    <span className="w-7 text-center tabular-nums font-semibold">
                      {hijriOffset > 0 ? `+${hijriOffset}` : hijriOffset}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeHijriOffset(Math.min(2, hijriOffset + 1))}
                      className="w-7 h-7 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/15 dark:border-white/15 font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}

          {activeTab === 'dhikr' && (
            <>
              {/* Salawat 'ala Muhammad */}
              <section className="rounded-2xl bg-[#FBF6EA] dark:bg-[#1A1711] border border-[#C9B382]/45 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1E1A12] dark:text-[#F2EAD8]">
                      تذكير «صلِّ على محمد ﷺ»
                    </h3>
                    <p className="text-xs text-[#6B5D3E] dark:text-[#CFC2A5] mt-0.5">
                      يرسلك تذكير لطيف طوال اليوم للصلاة على النبي ﷺ.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.salawatEnabled}
                    onChange={(next) => onUpdate({ salawatEnabled: next })}
                    label="تفعيل تذكير صلِّ على محمد"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-[#C9B382]/30">
                  <span className="text-[#5E5338] dark:text-[#D5C9AB]">يتكرر كل:</span>
                  <select
                    value={settings.salawatIntervalMinutes}
                    onChange={(e) => onUpdate({ salawatIntervalMinutes: Number(e.target.value) })}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14120D] border border-[#C9B382]/40"
                  >
                    <option value={15}>١٥ دقيقة</option>
                    <option value={30}>٣٠ دقيقة</option>
                    <option value={60}>ساعة</option>
                    <option value={120}>ساعتين</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#5E5338] dark:text-[#D5C9AB]">يبدأ من الساعة</span>
                    <select
                      value={settings.salawatStartHour}
                      onChange={(e) => onUpdate({ salawatStartHour: Number(e.target.value) })}
                      className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-[#14120D] border border-[#C9B382]/40 tabular-nums"
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 5).map((h) => (
                        <option key={h} value={h}>{h}:00 ص</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#5E5338] dark:text-[#D5C9AB]">يتوقف الساعة</span>
                    <select
                      value={settings.salawatEndHour}
                      onChange={(e) => onUpdate({ salawatEndHour: Number(e.target.value) })}
                      className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-[#14120D] border border-[#C9B382]/40 tabular-nums"
                    >
                      {[18, 19, 20, 21, 22, 23].map((h) => (
                        <option key={h} value={h}>{h - 12}:00 م</option>
                      ))}
                    </select>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={onTestSalawat}
                  className="w-full py-2 px-3 rounded-xl bg-[#9A7B3E] text-white text-xs font-medium hover:bg-[#826731] transition-colors"
                >
                  تجربة إشعار «صلِّ على محمد ﷺ»
                </button>
              </section>

              {/* Istighfar & Tasbih Reminder */}
              <section className="rounded-2xl bg-white dark:bg-[#141E1A] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      تذكير الاستغفار والتسبيح
                    </h3>
                    <p className="text-[11px] text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                      أذكار قصيرة تذكّرك بذكر الله أثناء يومك.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.istighfarEnabled}
                    onChange={(next) => onUpdate({ istighfarEnabled: next })}
                    label="تفعيل تذكير الاستغفار"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#181A18]/6 dark:border-white/6">
                  <span className="text-[#575A55] dark:text-[#B4B9B3]">يتكرر كل:</span>
                  <select
                    value={settings.istighfarIntervalMinutes}
                    onChange={(e) => onUpdate({ istighfarIntervalMinutes: Number(e.target.value) })}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/12 dark:border-white/12"
                  >
                    <option value={15}>١٥ دقيقة</option>
                    <option value={30}>٣٠ دقيقة</option>
                    <option value={60}>ساعة</option>
                    <option value={120}>ساعتين</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={onTestIstighfar}
                  className="w-full py-2 px-3 rounded-xl bg-[#14533C]/10 text-[#14533C] dark:text-[#66C7A3] text-xs font-medium hover:bg-[#14533C]/18 transition-colors"
                >
                  تجربة إشعار الاستغفار والتسبيح
                </button>
              </section>

              {/* Quranic Nafahat every 5 hours */}
              <section className="rounded-2xl bg-[#14533C]/6 dark:bg-[#162721] border border-[#14533C]/22 dark:border-[#5DC69F]/25 p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#14533C] dark:text-[#84D4B5]">
                      نفحات قرآنية (كل ٥ ساعات)
                    </h3>
                    <p className="text-[11px] text-[#4F534E] dark:text-[#B4B9B3] mt-0.5">
                      ترسل لك آية قرآنية مباركة وتأمل لطيف كل ٥ ساعات.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.nafahatEnabled}
                    onChange={(next) => onUpdate({ nafahatEnabled: next })}
                    label="تفعيل النفحات القرآنية"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#14533C]/12 dark:border-white/8">
                  <span className="text-[#4F534E] dark:text-[#B4B9B3]">تتكرر كل:</span>
                  <select
                    value={settings.nafahatIntervalHours}
                    onChange={(e) => onUpdate({ nafahatIntervalHours: Number(e.target.value) })}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0C1311] border border-[#14533C]/20 dark:border-white/15"
                  >
                    <option value={3}>٣ ساعات</option>
                    <option value={5}>٥ ساعات (موصى به)</option>
                    <option value={8}>٨ ساعات</option>
                    <option value={12}>١٢ ساعة</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={onTestNafaha}
                  className="w-full py-2 px-3 rounded-xl bg-[#14533C] text-white text-xs font-medium hover:bg-[#0f422f] transition-colors"
                >
                  تجربة نفحة قرآنية الآن
                </button>
              </section>

              {/* Morning / Evening Adhkar & Quran Wird */}
              <section className="rounded-2xl bg-white dark:bg-[#141E1A] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3.5 text-xs">
                <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  مواعيد الأذكار والورد اليومي
                </h3>

                <div className="flex items-center justify-between gap-2">
                  <span>أذكار الصباح</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={settings.morningAdhkarTime}
                      onChange={(e) => onUpdate({ morningAdhkarTime: e.target.value })}
                      className="px-2 py-1 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/12 dark:border-white/12 tabular-nums"
                    />
                    <ToggleSwitch
                      checked={settings.morningAdhkarEnabled}
                      onChange={(next) => onUpdate({ morningAdhkarEnabled: next })}
                      label="تفعيل تذكير أذكار الصباح"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span>
                    أذكار المساء
                    <span className="block text-[11px] opacity-65">لا يُرسل قبل أذان المغرب</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={settings.eveningAdhkarTime}
                      onChange={(e) => onUpdate({ eveningAdhkarTime: e.target.value })}
                      className="px-2 py-1 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/12 dark:border-white/12 tabular-nums"
                    />
                    <ToggleSwitch
                      checked={settings.eveningAdhkarEnabled}
                      onChange={(next) => onUpdate({ eveningAdhkarEnabled: next })}
                      label="تفعيل تذكير أذكار المساء"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span>تذكير الورد القرآني</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={settings.wirdReminderTime}
                      onChange={(e) => onUpdate({ wirdReminderTime: e.target.value })}
                      className="px-2 py-1 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/12 dark:border-white/12 tabular-nums"
                    />
                    <ToggleSwitch
                      checked={settings.wirdReminderEnabled}
                      onChange={(next) => onUpdate({ wirdReminderEnabled: next })}
                      label="تفعيل تذكير الورد القرآني"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#181A18]/6 dark:border-white/6">
                  <span>تذكير قيام الليل / الوتر</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={settings.qiyamTime}
                      onChange={(e) => onUpdate({ qiyamTime: e.target.value })}
                      className="px-2 py-1 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/12 dark:border-white/12 tabular-nums"
                    />
                    <ToggleSwitch
                      checked={settings.qiyamEnabled}
                      onChange={(next) => onUpdate({ qiyamEnabled: next })}
                      label="تفعيل تذكير قيام الليل"
                    />
                  </div>
                </div>
              </section>

              {/* Friday & Fasting */}
              <section className="rounded-2xl bg-white dark:bg-[#141E1A] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3 text-xs">
                <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  يوم الجمعة والصيام المستحب
                </h3>

                <div className="flex items-center justify-between gap-2">
                  <span>تذكيرات الجمعة (سورة الكهف والصلاة على النبي ﷺ)</span>
                  <ToggleSwitch
                    checked={settings.fridayEnabled}
                    onChange={(next) => onUpdate({ fridayEnabled: next })}
                    label="تفعيل تذكيرات الجمعة"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span>تذكير الصيام (الاثنين والخميس والأيام البيض)</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={settings.fastingReminderTime}
                      onChange={(e) => onUpdate({ fastingReminderTime: e.target.value })}
                      className="px-2 py-1 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/12 dark:border-white/12 tabular-nums"
                    />
                    <ToggleSwitch
                      checked={settings.fastingEnabled}
                      onChange={(next) => onUpdate({ fastingEnabled: next })}
                      label="تفعيل تذكير الصيام"
                    />
                  </div>
                </div>
              </section>
            </>
          )}

          {activeTab === 'general' && (
            <>
              {/* Master Switch & Browser Permission */}
              <section className="rounded-2xl bg-white dark:bg-[#141E1A] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                      تفعيل جميع التنبيهات
                    </h3>
                    <p className="text-xs text-[#6B6E68] dark:text-[#9CA5A0] mt-0.5">
                      الزر الرئيسي لكل الإشعارات والتذكيرات.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.masterEnabled}
                    onChange={(next) => onUpdate({ masterEnabled: next })}
                    label="تفعيل جميع التنبيهات"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#181A18]/6 dark:border-white/6">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#4F534E] dark:text-[#B9BFBA]">
                    <Volume2 className="w-4 h-4" />
                    نغمة تنبيه هادئة مع الإشعارات
                  </span>
                  <ToggleSwitch
                    checked={settings.soundEnabled}
                    onChange={(next) => onUpdate({ soundEnabled: next })}
                    label="تفعيل نغمة التنبيه"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {permission !== 'denied' && permission !== 'unsupported' && (
                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={onEnableBackgroundPush ?? onRequestPermission}
                      className="flex-1 text-xs font-medium px-3 py-2 rounded-xl bg-[#14533C] text-white hover:bg-[#0f422f] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {pushBusy
                        ? 'جاري التفعيل...'
                        : permission === 'granted' && pushActive
                        ? 'مزامنة إشعارات الخلفية'
                        : 'تفعيل إشعارات شريط الموبايل'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onTestNotification}
                    className="inline-flex items-center justify-center gap-1.5 text-xs font-medium px-3 py-2 rounded-xl border border-[#181A18]/15 dark:border-white/15 hover:bg-[#F4F1EA] dark:hover:bg-white/5 transition-colors whitespace-nowrap"
                  >
                    <TestTube className="w-3.5 h-3.5" />
                    <span>تجربة إشعار</span>
                  </button>
                </div>

                {permission === 'granted' && (
                  <p className="text-[11px] text-[#14533C] dark:text-[#66C7A3]">
                    {pushActive
                      ? 'إشعارات شريط الموبايل والخلفية مفعّلة بنجاح.'
                      : 'إشعارات الجهاز مفعّلة — اضغط زر التفعيل أعلاه لربط إشعارات الخلفية.'}
                  </p>
                )}
                {permission === 'denied' && !nativeMode && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">
                    تم رفض إشعارات المتصفح من إعدادات الموقع (أيقونة القفل بجانب الرابط). اسمح بالإشعارات ثم حدّث الصفحة.
                  </p>
                )}
                {permission === 'unsupported' && !nativeMode && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">
                    هذا المتصفح لا يدعم إشعارات المتصفح حالياً.
                  </p>
                )}
                {nativeMode && (
                  <p className="text-[11px] text-[#14533C] dark:text-[#66C7A3]">
                    تعمل إشعارات الأذان ومواقيت الصلاة محلياً على جهازك ({nativeDiag?.pendingPrayerCount ?? 0} تنبيه مجدول حالياً).
                  </p>
                )}
                {pushFeedback && (
                  <p
                    role="alert"
                    className={`text-[11px] rounded-xl px-3 py-2 border leading-relaxed ${
                      pushFeedback.type === 'success'
                        ? 'bg-[#14533C]/10 text-[#14533C] dark:text-[#84D4B5] border-[#14533C]/25'
                        : pushFeedback.type === 'error'
                        ? 'bg-rose-500/10 text-rose-700 dark:text-rose-200 border-rose-500/30'
                        : 'bg-amber-500/10 text-amber-800 dark:text-amber-200 border-amber-500/30'
                    }`}
                  >
                    {pushFeedback.text}
                  </p>
                )}
              </section>

              {/* Appearance & Experience */}
              <section className="rounded-2xl bg-white dark:bg-[#141E1A] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3 text-xs">
                <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  المظهر وتجربة الفتح
                </h3>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2">
                    {isDark ? <Moon className="w-4 h-4 text-[#E2C27A]" /> : <Sun className="w-4 h-4 text-[#9A7B3E]" />}
                    <span>{isDark ? 'الوضع الليلي مفعّل' : 'الوضع النهاري مفعّل'}</span>
                  </span>
                  <ToggleSwitch checked={isDark} onChange={onToggleDark} label="تبديل الوضع الليلي" />
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#181A18]/6 dark:border-white/6">
                  <span>إظهار آية ودعاء اليوم عند فتح التطبيق</span>
                  <ToggleSwitch
                    checked={settings.dailyWelcomeEnabled}
                    onChange={(next) => onUpdate({ dailyWelcomeEnabled: next })}
                    label="إظهار آية ودعاء اليوم"
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-[#181A18]/6 dark:border-white/6">
                  <span className="block text-[#4F534E] dark:text-[#B9BFBA]">حجم الخط العام</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'small', label: 'صغير' },
                        { id: 'normal', label: 'عادي' },
                        { id: 'large', label: 'كبير' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdate({ fontScale: opt.id })}
                        className={`py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                          settings.fontScale === opt.id
                            ? 'bg-[#14533C] text-white border-[#14533C]'
                            : 'bg-[#F8F6F1] dark:bg-[#0C1311] border-[#181A18]/12 dark:border-white/12'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Habits, Water, Medications */}
              <section className="rounded-2xl bg-white dark:bg-[#141E1A] border border-[#181A18]/10 dark:border-white/10 p-4 space-y-3.5 text-xs">
                <h3 className="text-sm font-semibold text-[#181A18] dark:text-[#F2EFE9]">
                  عاداتي والصدقة والمياه والأدوية
                </h3>

                <div className="flex items-center justify-between gap-2">
                  <span>تذكير الصدقة اليومي</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={settings.sadaqahTime}
                      onChange={(e) => onUpdate({ sadaqahTime: e.target.value })}
                      className="px-2 py-1 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/12 dark:border-white/12 tabular-nums"
                    />
                    <ToggleSwitch
                      checked={settings.sadaqahEnabled}
                      onChange={(next) => onUpdate({ sadaqahEnabled: next })}
                      label="تفعيل تذكير الصدقة"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span>تذكير شرب الماء</span>
                  <div className="flex items-center gap-2">
                    <select
                      value={settings.waterIntervalHours}
                      onChange={(e) => onUpdate({ waterIntervalHours: Number(e.target.value) })}
                      className="px-2 py-1 rounded-lg bg-[#F8F6F1] dark:bg-[#0C1311] border border-[#181A18]/12 dark:border-white/12"
                    >
                      <option value={1}>كل ساعة</option>
                      <option value={2}>كل ساعتين</option>
                      <option value={3}>كل ٣ ساعات</option>
                    </select>
                    <ToggleSwitch
                      checked={settings.waterEnabled}
                      onChange={(next) => onUpdate({ waterEnabled: next })}
                      label="تفعيل تذكير شرب الماء"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span>تذكير مواعيد الأدوية</span>
                  <ToggleSwitch
                    checked={settings.medicationsEnabled}
                    onChange={(next) => onUpdate({ medicationsEnabled: next })}
                    label="تفعيل تذكير الأدوية"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span>تذكير العادات المخصصة</span>
                  <ToggleSwitch
                    checked={settings.customHabitsEnabled}
                    onChange={(next) => onUpdate({ customHabitsEnabled: next })}
                    label="تفعيل تذكير العادات المخصصة"
                  />
                </div>
              </section>

              <section className="rounded-2xl bg-[#14533C]/6 dark:bg-[#192923] border border-[#14533C]/18 dark:border-[#5DC69F]/20 p-4 space-y-2.5 text-xs">
                <div className="font-semibold text-[#14533C] dark:text-[#66C7A3]">
                  التحديث التلقائي وحفظ البيانات
                </div>
                <p className="text-[11px] text-[#4F534E] dark:text-[#B9BFBA] leading-relaxed">
                  يتم التحقق من التحديثات تلقائياً عند فتح التطبيق بدون فقدان المصحف أو العلامات أو الأذكار المحفوظة.
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={onOpenWhatsNew}
                    className="w-full py-2 px-3 rounded-xl bg-[#FBF6EA] dark:bg-[#1A1711] border border-[#C9B382]/45 text-[#8A6924] dark:text-[#E2C27A] font-semibold hover:bg-[#F5EBD4] dark:hover:bg-[#242016] transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>ما الجديد في هذا التحديث؟</span>
                  </button>
                  <button
                    type="button"
                    onClick={onCheckUpdate}
                    className="w-full py-2 px-3 rounded-xl bg-[#14533C] text-white font-medium hover:bg-[#0f422f] transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>التحقق من وجود تحديث الآن</span>
                  </button>
                </div>
              </section>

              <div className="rounded-xl bg-[#FBF6EA] dark:bg-[#1A1711] border border-[#C9B382]/40 p-3 text-[11px] text-[#5A503C] dark:text-[#DFD5BE] leading-relaxed">
                لأفضل أداء للتنبيهات والأذان: اسمح بإشعارات المتصفح وأبقِ تطبيق يقين / Yaqeen مثبّتاً على جهازك. عند غياب الإنترنت يعمل الأذان عبر نغمة تنبيه روحانية مدمجة داخل التطبيق.
              </div>

              <button
                type="button"
                onClick={onResetDefaults}
                className="w-full py-2.5 px-3 rounded-xl border border-[#181A18]/15 dark:border-white/15 text-xs font-medium text-[#5E625D] dark:text-[#A5AEA8] hover:bg-black/5 dark:hover:bg-white/5 inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>استعادة الإعدادات الافتراضية</span>
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
